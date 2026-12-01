package com.smartrepair.estimate;

import com.smartrepair.common.BusinessRuleException;
import com.smartrepair.common.ConflictException;
import com.smartrepair.common.ForbiddenException;
import com.smartrepair.common.NotFoundException;
import com.smartrepair.diagnostic.DiagnosticRepository;
import com.smartrepair.estimate.EstimateDtos.*;
import com.smartrepair.notification.NotificationType;
import com.smartrepair.operation.RepairOperationRepository;
import com.smartrepair.part.Part;
import com.smartrepair.part.PartService;
import com.smartrepair.request.RepairRequest;
import com.smartrepair.request.RepairWorkflowService;
import com.smartrepair.request.RequestAccessService;
import com.smartrepair.request.RequestStatus;
import com.smartrepair.security.AppPrincipal;
import com.smartrepair.user.Role;
import com.smartrepair.user.User;
import com.smartrepair.user.UserService;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.EnumSet;
import java.util.List;

/** Approval workflow: DRAFT → SENT → APPROVED / REJECTED (→ new version) ; older versions become SUPERSEDED. */
@Service
@RequiredArgsConstructor
public class EstimateService {
    private static final EnumSet<RequestStatus> ESTIMATE_EDITABLE =
            EnumSet.of(RequestStatus.DIAGNOSING, RequestStatus.REJECTED);

    private final RequestAccessService access;
    private final RepairWorkflowService workflow;
    private final EstimateRepository estimates;
    private final ApprovalRepository approvals;
    private final RepairOperationRepository operations;
    private final DiagnosticRepository diagnostics;
    private final PartService partService;
    private final UserService userService;

    /** Creates (or replaces) the draft estimate from current operations + selected parts. Totals computed here. */
    @Transactional
    public EstimateDto createDraft(AppPrincipal actor, Long requestId, CreateEstimateRequest req) {
        RepairRequest r = access.loadForAssignedTechnician(actor, requestId);
        if (!ESTIMATE_EDITABLE.contains(r.getStatus())) {
            throw new ConflictException("Estimate can be prepared only in status DIAGNOSING or REJECTED");
        }
        var latest = estimates.findFirstByRequestIdOrderByVersionNoDesc(r.getId());
        int versionNo = latest.map(e -> e.getVersionNo() + 1).orElse(1);
        if (latest.isPresent() && latest.get().getStatus() == EstimateStatus.DRAFT) {
            versionNo = latest.get().getVersionNo();
            estimates.delete(latest.get());
            estimates.flush();
        }

        Estimate e = new Estimate();
        e.setRequest(r);
        e.setVersionNo(versionNo);
        e.setEstimatedDays(req.estimatedDays());
        e.setCreatedBy(userService.find(actor.id()));
        var requestOps = operations.findByRequestIdOrderByIdAsc(r.getId());
        if (req.operationIds() == null) {
            requestOps.forEach(op -> e.addItem(EstimateItem.labor(op)));
        } else {
            var wanted = new java.util.HashSet<>(req.operationIds());
            var known = requestOps.stream().map(op -> op.getId()).collect(java.util.stream.Collectors.toSet());
            if (!known.containsAll(wanted)) {
                throw new NotFoundException("Operation not found in this request");
            }
            requestOps.stream().filter(op -> wanted.contains(op.getId())).forEach(op -> e.addItem(EstimateItem.labor(op)));
        }
        if (req.parts() != null) {
            for (PartLine line : req.parts()) {
                Part part = partService.find(line.partId());
                if (!part.isActive()) {
                    throw new BusinessRuleException("Part " + part.getSku() + " is not active");
                }
                e.addItem(EstimateItem.part(part, line.quantity()));
            }
        }
        if (e.getItems().isEmpty()) {
            throw new BusinessRuleException("Estimate must contain at least one operation or part");
        }
        e.recalculate();
        return EstimateDto.from(estimates.save(e), null);
    }

    @Transactional(readOnly = true)
    public List<EstimateDto> list(AppPrincipal actor, Long requestId) {
        RepairRequest r = access.loadForRead(actor, requestId);
        return estimates.findByRequestIdOrderByVersionNoDesc(r.getId()).stream()
                .filter(e -> !(actor.is(Role.CLIENT) && e.getStatus() == EstimateStatus.DRAFT))
                .map(e -> EstimateDto.from(e, approvals.findByEstimateId(e.getId()).orElse(null)))
                .toList();
    }

    @Transactional
    public EstimateDto send(AppPrincipal actor, Long estimateId) {
        Estimate e = find(estimateId);
        RepairRequest r = access.loadForAssignedTechnician(actor, e.getRequest().getId());
        if (e.getStatus() != EstimateStatus.DRAFT) {
            throw new ConflictException("Only a draft estimate can be sent");
        }
        if (diagnostics.findByRequestId(r.getId()).isEmpty()) {
            throw new BusinessRuleException("Complete the diagnostic before sending the estimate");
        }
        if (e.getItems().isEmpty()) {
            throw new BusinessRuleException("Estimate must contain at least one item");
        }
        if (!ESTIMATE_EDITABLE.contains(r.getStatus())) {
            throw new ConflictException("Estimate can be sent only in status DIAGNOSING or REJECTED");
        }
        e.getItems().stream().filter(i -> i.getItemType() == ItemType.PART && !i.getPart().isActive()).findAny()
                .ifPresent(i -> {
                    throw new BusinessRuleException("Part " + i.getPart().getSku() + " is not active");
                });
        // older rejected versions stay REJECTED (history); nothing else may be SENT at the same time
        e.setStatus(EstimateStatus.SENT);
        e.setSentAt(Instant.now());
        User tech = userService.find(actor.id());
        workflow.transition(r, RequestStatus.AWAITING_APPROVAL, tech,
                "Кошторис v" + e.getVersionNo() + ": " + e.getTotalAmount() + " грн",
                NotificationType.ESTIMATE_SENT);
        return EstimateDto.from(e, null);
    }

    @Transactional
    public EstimateDto approve(AppPrincipal actor, Long estimateId) {
        Estimate e = findForClientDecision(actor, estimateId);
        workflow.reserveParts(e);
        Approval a = saveApproval(e, actor, Decision.APPROVED, null);
        e.setStatus(EstimateStatus.APPROVED);
        workflow.transition(e.getRequest(), RequestStatus.APPROVED, a.getClient(), null,
                NotificationType.ESTIMATE_APPROVED);
        return EstimateDto.from(e, a);
    }

    @Transactional
    public EstimateDto reject(AppPrincipal actor, Long estimateId, String comment) {
        Estimate e = findForClientDecision(actor, estimateId);
        Approval a = saveApproval(e, actor, Decision.REJECTED, comment.trim());
        e.setStatus(EstimateStatus.REJECTED);
        workflow.transition(e.getRequest(), RequestStatus.REJECTED, a.getClient(), comment.trim(),
                NotificationType.ESTIMATE_REJECTED);
        return EstimateDto.from(e, a);
    }

    private Estimate findForClientDecision(AppPrincipal actor, Long estimateId) {
        if (!actor.is(Role.CLIENT)) throw new ForbiddenException("Only the client can decide on an estimate");
        Estimate e = find(estimateId);
        RepairRequest r = access.loadForOwner(actor, e.getRequest().getId());
        if (e.getStatus() == EstimateStatus.DRAFT) throw new NotFoundException("Estimate not found");
        if (approvals.existsByEstimateId(e.getId()) || e.getStatus() != EstimateStatus.SENT) {
            throw new ConflictException("A decision on this estimate has already been made");
        }
        int latestVersion = estimates.findFirstByRequestIdOrderByVersionNoDesc(r.getId())
                .map(Estimate::getVersionNo).orElse(0);
        if (e.getVersionNo() != latestVersion) {
            throw new ConflictException("This estimate is outdated, a newer version exists");
        }
        if (r.getStatus() != RequestStatus.AWAITING_APPROVAL) {
            throw new ConflictException("Request is not awaiting approval");
        }
        return e;
    }

    private Approval saveApproval(Estimate e, AppPrincipal actor, Decision decision, String comment) {
        Approval a = new Approval();
        a.setEstimate(e);
        a.setClient(userService.find(actor.id()));
        a.setDecision(decision);
        a.setComment(comment);
        a.setApprovedAmount(decision == Decision.APPROVED ? e.getTotalAmount() : null);
        return approvals.save(a);
    }

    private Estimate find(Long id) {
        return estimates.findById(id).orElseThrow(() -> new NotFoundException("Estimate not found"));
    }
}
