package com.smartrepair.request;

import com.smartrepair.common.BusinessRuleException;
import com.smartrepair.common.ConflictException;
import com.smartrepair.common.ForbiddenException;
import com.smartrepair.diagnostic.DiagnosticRepository;
import com.smartrepair.estimate.*;
import com.smartrepair.notification.NotificationService;
import com.smartrepair.notification.NotificationType;
import com.smartrepair.operation.OperationStatus;
import com.smartrepair.operation.RepairOperationRepository;
import com.smartrepair.part.Part;
import com.smartrepair.security.AppPrincipal;
import com.smartrepair.user.Role;
import com.smartrepair.user.User;
import com.smartrepair.user.UserRepository;
import com.smartrepair.user.UserService;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.EnumSet;
import java.util.LinkedHashMap;
import java.util.Map;
import java.util.Set;

/**
 * Single entry point for every status change of a repair request.
 * Checks: who may perform the transition, whether the transition is allowed by the state machine,
 * and business preconditions. Each transition writes status history and notifies the other party
 * in the same transaction.
 */
@Service
@RequiredArgsConstructor
public class RepairWorkflowService {
    private final RequestAccessService access;
    private final StatusHistoryRepository history;
    private final NotificationService notifications;
    private final UserService userService;
    private final UserRepository userRepository;
    private final RepairOperationRepository operations;
    private final DiagnosticRepository diagnostics;
    private final EstimateRepository estimates;
    private final EstimateItemRepository estimateItems;

    // ---------------------------------------------------------------- technician actions

    @Transactional
    public RepairRequest accept(AppPrincipal actor, Long requestId) {
        if (!actor.is(Role.TECHNICIAN)) throw new ForbiddenException("Only technicians can accept requests");
        RepairRequest r = access.loadForRead(actor, requestId);
        if (r.getStatus() != RequestStatus.SUBMITTED || r.getTechnician() != null) {
            throw new ConflictException("Request has already been accepted");
        }
        User tech = userService.find(actor.id());
        r.setTechnician(tech);
        return transition(r, RequestStatus.ACCEPTED, tech, null, NotificationType.STATUS_CHANGED);
    }

    @Transactional
    public RepairRequest startDiagnostics(AppPrincipal actor, Long requestId) {
        RepairRequest r = access.loadForAssignedTechnician(actor, requestId);
        return transition(r, RequestStatus.DIAGNOSING, userService.find(actor.id()), null,
                NotificationType.STATUS_CHANGED);
    }

    @Transactional
    public RepairRequest startRepair(AppPrincipal actor, Long requestId) {
        RepairRequest r = access.loadForAssignedTechnician(actor, requestId);
        if (r.getStatus() != RequestStatus.APPROVED) {
            throw new ConflictException("Cannot start repair before client approval");
        }
        estimates.findFirstByRequestIdAndStatusOrderByVersionNoDesc(r.getId(), EstimateStatus.APPROVED)
                .orElseThrow(() -> new ConflictException("Cannot start repair before client approval"));
        return transition(r, RequestStatus.IN_REPAIR, userService.find(actor.id()), null,
                NotificationType.STATUS_CHANGED);
    }

    @Transactional
    public RepairRequest markReady(AppPrincipal actor, Long requestId) {
        RepairRequest r = access.loadForAssignedTechnician(actor, requestId);
        requireStatus(r, RequestStatus.IN_REPAIR);
        Estimate approved = estimates.findFirstByRequestIdAndStatusOrderByVersionNoDesc(r.getId(), EstimateStatus.APPROVED)
                .orElseThrow(() -> new ConflictException("Request has no approved estimate"));
        var approvedOpIds = estimateItems.findOperationIds(approved.getId());
        boolean allDone = operations.findByRequestIdOrderByIdAsc(r.getId()).stream()
                .filter(o -> approvedOpIds.contains(o.getId()))
                .allMatch(o -> o.getStatus() == OperationStatus.DONE);
        if (!allDone) {
            throw new BusinessRuleException("All operations of the approved estimate must be completed first");
        }
        return transition(r, RequestStatus.READY, userService.find(actor.id()), null, NotificationType.STATUS_CHANGED);
    }

    /** Device handed over to client: reserved parts are written off from stock. */
    @Transactional
    public RepairRequest complete(AppPrincipal actor, Long requestId) {
        RepairRequest r = access.loadForAssignedTechnician(actor, requestId);
        requireStatus(r, RequestStatus.READY);
        Estimate approved = estimates.findFirstByRequestIdAndStatusOrderByVersionNoDesc(r.getId(), EstimateStatus.APPROVED)
                .orElseThrow(() -> new ConflictException("Request has no approved estimate"));
        partQuantities(approved).forEach((part, qty) -> {
            part.setStockQuantity(part.getStockQuantity() - qty);
            part.setReservedQuantity(part.getReservedQuantity() - qty);
        });
        r.setCompletedAt(Instant.now());
        return transition(r, RequestStatus.COMPLETED, userService.find(actor.id()), null,
                NotificationType.STATUS_CHANGED);
    }

    @Transactional
    public RepairRequest closeUnrepaired(AppPrincipal actor, Long requestId, String comment) {
        RepairRequest r = access.loadForAssignedTechnician(actor, requestId);
        requireStatus(r, RequestStatus.REJECTED);
        r.setCompletedAt(Instant.now());
        return transition(r, RequestStatus.CLOSED_UNREPAIRED, userService.find(actor.id()), comment,
                NotificationType.STATUS_CHANGED);
    }

    // ---------------------------------------------------------------- client actions

    @Transactional
    public RepairRequest cancel(AppPrincipal actor, Long requestId, String reason) {
        RepairRequest r = access.loadForOwner(actor, requestId);
        if (!r.getStatus().canTransitionTo(RequestStatus.CANCELLED)) {
            throw new ConflictException("Request cannot be cancelled in status " + r.getStatus());
        }
        estimates.findByRequestIdOrderByVersionNoDesc(r.getId()).stream()
                .filter(e -> e.getStatus() == EstimateStatus.SENT || e.getStatus() == EstimateStatus.DRAFT)
                .forEach(e -> e.setStatus(EstimateStatus.SUPERSEDED));
        return transition(r, RequestStatus.CANCELLED, userService.find(actor.id()), reason,
                NotificationType.REQUEST_CANCELLED);
    }

    // ---------------------------------------------------------------- used by EstimateService

    /** Reserve parts of the estimate; throws 422 if stock is insufficient. */
    public void reserveParts(Estimate estimate) {
        partQuantities(estimate).forEach((part, qty) -> {
            if (!part.isActive()) {
                throw new BusinessRuleException("Part " + part.getSku() + " is no longer available");
            }
            if (part.available() < qty) {
                throw new BusinessRuleException("Not enough parts in stock: " + part.getName()
                        + " (needed " + qty + ", available " + part.available() + ")");
            }
            part.setReservedQuantity(part.getReservedQuantity() + qty);
        });
    }

    private static Map<Part, Integer> partQuantities(Estimate estimate) {
        Map<Part, Integer> result = new LinkedHashMap<>();
        estimate.getItems().stream().filter(i -> i.getItemType() == ItemType.PART)
                .forEach(i -> result.merge(i.getPart(), i.getQuantity(), Integer::sum));
        return result;
    }

    // ---------------------------------------------------------------- core

    /** Records the creation of a request in history and notifies technicians about a new request. */
    public void recordCreated(RepairRequest r, User client) {
        saveHistory(r, null, RequestStatus.SUBMITTED, client, null);
        for (User tech : userRepository.findByRoleAndActiveTrue(Role.TECHNICIAN)) {
            notifications.notify(tech, r, NotificationType.NEW_REQUEST, "Нова заявка " + r.getNumber(),
                    r.getDevice().displayName() + ": " + abbreviate(r.getProblemDescription()));
        }
    }

    public RepairRequest transition(RepairRequest r, RequestStatus target, User actor, String comment,
                                    NotificationType type) {
        RequestStatus from = r.getStatus();
        if (!from.canTransitionTo(target)) {
            throw new ConflictException("Transition " + from + " -> " + target + " is not allowed");
        }
        r.setStatus(target);
        r.setUpdatedAt(Instant.now());
        saveHistory(r, from, target, actor, comment);

        User recipient = actor.getId().equals(r.getClient().getId()) ? r.getTechnician() : r.getClient();
        if (recipient != null) {
            String title = switch (type) {
                case ESTIMATE_SENT -> "Кошторис на погодження: " + r.getNumber();
                case ESTIMATE_APPROVED -> "Кошторис погоджено: " + r.getNumber();
                case ESTIMATE_REJECTED -> "Кошторис відхилено: " + r.getNumber();
                case REQUEST_CANCELLED -> "Заявку скасовано: " + r.getNumber();
                default -> "Заявка " + r.getNumber() + ": " + target.label();
            };
            String message = "Статус змінено: " + from.label() + " → " + target.label()
                    + (comment == null || comment.isBlank() ? "" : ". Коментар: " + comment);
            notifications.notify(recipient, r, type, title, message);
        }
        return r;
    }

    private void saveHistory(RepairRequest r, RequestStatus from, RequestStatus to, User actor, String comment) {
        StatusHistory h = new StatusHistory();
        h.setRequest(r);
        h.setFromStatus(from);
        h.setToStatus(to);
        h.setChangedBy(actor);
        h.setComment(comment);
        history.save(h);
    }

    private static void requireStatus(RepairRequest r, RequestStatus expected) {
        if (r.getStatus() != expected) {
            throw new ConflictException("Operation requires status " + expected + ", current status is " + r.getStatus());
        }
    }

    private static String abbreviate(String s) {
        return s.length() <= 120 ? s : s.substring(0, 117) + "...";
    }

    // ---------------------------------------------------------------- allowed actions for UI

    public Set<RequestAction> allowedActions(AppPrincipal actor, RepairRequest r) {
        Set<RequestAction> a = EnumSet.noneOf(RequestAction.class);
        RequestStatus s = r.getStatus();
        if (actor.is(Role.CLIENT) && r.isOwnedBy(actor.id())) {
            if (s.canTransitionTo(RequestStatus.CANCELLED)) a.add(RequestAction.CANCEL);
            if (s == RequestStatus.AWAITING_APPROVAL) {
                a.add(RequestAction.APPROVE);
                a.add(RequestAction.REJECT);
            }
            if (!s.isFinal()) a.add(RequestAction.UPLOAD_PHOTO);
        }
        if (actor.is(Role.TECHNICIAN)) {
            if (s == RequestStatus.SUBMITTED) a.add(RequestAction.ACCEPT);
            if (r.isAssignedTo(actor.id())) {
                boolean hasDiagnostic = diagnostics.findByRequestId(r.getId()).isPresent();
                switch (s) {
                    case ACCEPTED -> a.add(RequestAction.START_DIAGNOSTICS);
                    case DIAGNOSING, REJECTED -> {
                        a.add(RequestAction.EDIT_DIAGNOSTIC);
                        a.add(RequestAction.EDIT_OPERATIONS);
                        a.add(RequestAction.CREATE_ESTIMATE);
                        if (hasDiagnostic) a.add(RequestAction.SEND_ESTIMATE);
                        if (s == RequestStatus.REJECTED) a.add(RequestAction.CLOSE_UNREPAIRED);
                    }
                    case APPROVED -> a.add(RequestAction.START_REPAIR);
                    case IN_REPAIR -> {
                        a.add(RequestAction.MARK_OPERATION_DONE);
                        a.add(RequestAction.READY);
                    }
                    case READY -> a.add(RequestAction.COMPLETE);
                    default -> { }
                }
                if (!s.isFinal()) a.add(RequestAction.UPLOAD_PHOTO);
            }
        }
        return a;
    }
}
