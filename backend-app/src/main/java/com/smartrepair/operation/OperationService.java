package com.smartrepair.operation;

import com.smartrepair.common.BusinessRuleException;
import com.smartrepair.common.ConflictException;
import com.smartrepair.estimate.EstimateRepository;
import com.smartrepair.estimate.EstimateStatus;
import com.smartrepair.common.NotFoundException;
import com.smartrepair.estimate.EstimateItemRepository;
import com.smartrepair.operation.OperationDtos.*;
import com.smartrepair.request.RepairRequest;
import com.smartrepair.request.RequestAccessService;
import com.smartrepair.request.RequestStatus;
import com.smartrepair.security.AppPrincipal;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.EnumSet;

@Service
@RequiredArgsConstructor
public class OperationService {
    private static final EnumSet<RequestStatus> EDITABLE = EnumSet.of(RequestStatus.DIAGNOSING, RequestStatus.REJECTED);

    private final RequestAccessService access;
    private final RepairOperationRepository operations;
    private final EstimateItemRepository estimateItems;
    private final EstimateRepository estimates;

    @Transactional
    public OperationDto add(AppPrincipal actor, Long requestId, CreateOperationRequest req) {
        RepairRequest r = access.loadForAssignedTechnician(actor, requestId);
        requireEditable(r);
        RepairOperation op = new RepairOperation();
        op.setRequest(r);
        op.setName(req.name().trim());
        op.setLaborCost(req.laborCost());
        op.setDurationMinutes(req.durationMinutes());
        return OperationDto.from(operations.save(op));
    }

    @Transactional
    public void delete(AppPrincipal actor, Long requestId, Long operationId) {
        RepairRequest r = access.loadForAssignedTechnician(actor, requestId);
        requireEditable(r);
        RepairOperation op = find(r, operationId);
        if (estimateItems.existsByOperationIdAndEstimateStatusNot(op.getId(),
                com.smartrepair.estimate.EstimateStatus.DRAFT)) {
            throw new ConflictException("Operation is part of a sent estimate and cannot be deleted");
        }
        estimateItems.deleteByOperationIdAndEstimateStatus(op.getId(), com.smartrepair.estimate.EstimateStatus.DRAFT);
        operations.delete(op);
    }

    @Transactional
    public OperationDto markDone(AppPrincipal actor, Long requestId, Long operationId) {
        RepairRequest r = access.loadForAssignedTechnician(actor, requestId);
        if (r.getStatus() != RequestStatus.IN_REPAIR) {
            throw new ConflictException("Operations can be completed only during repair (status IN_REPAIR)");
        }
        RepairOperation op = find(r, operationId);
        if (!approvedOperationIds(r).contains(op.getId())) {
            throw new BusinessRuleException("Operation is not part of the approved estimate");
        }
        op.setStatus(OperationStatus.DONE);
        op.setDoneAt(Instant.now());
        return OperationDto.from(op);
    }

    private java.util.List<Long> approvedOperationIds(RepairRequest r) {
        return estimates.findFirstByRequestIdAndStatusOrderByVersionNoDesc(r.getId(), EstimateStatus.APPROVED)
                .map(e -> estimateItems.findOperationIds(e.getId())).orElse(java.util.List.of());
    }

    private RepairOperation find(RepairRequest r, Long operationId) {
        return operations.findById(operationId)
                .filter(o -> o.getRequest().getId().equals(r.getId()))
                .orElseThrow(() -> new NotFoundException("Operation not found"));
    }

    private static void requireEditable(RepairRequest r) {
        if (!EDITABLE.contains(r.getStatus())) {
            throw new ConflictException("Operations can be changed only in status DIAGNOSING or REJECTED");
        }
    }
}
