package com.smartrepair.request;

import com.smartrepair.common.ForbiddenException;
import com.smartrepair.common.NotFoundException;
import com.smartrepair.security.AppPrincipal;
import com.smartrepair.user.Role;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

/**
 * Data-level access control for repair requests (in addition to role checks with @PreAuthorize).
 * Requests that the user may not see are reported as 404 so their existence is not leaked.
 */
@Service
@RequiredArgsConstructor
public class RequestAccessService {
    private final RepairRequestRepository requests;

    public boolean canRead(AppPrincipal actor, RepairRequest r) {
        return switch (actor.role()) {
            case ADMIN -> true;
            case CLIENT -> r.isOwnedBy(actor.id());
            case TECHNICIAN -> r.isAssignedTo(actor.id()) || r.getStatus() == RequestStatus.SUBMITTED;
        };
    }

    public RepairRequest loadForRead(AppPrincipal actor, Long id) {
        RepairRequest r = load(id);
        if (!canRead(actor, r)) throw notFound();
        return r;
    }

    /** Client who owns the request. */
    public RepairRequest loadForOwner(AppPrincipal actor, Long id) {
        RepairRequest r = load(id);
        if (!actor.is(Role.CLIENT) || !r.isOwnedBy(actor.id())) {
            if (canRead(actor, r)) throw new ForbiddenException("Only the client who owns the request can do this");
            throw notFound();
        }
        return r;
    }

    /** Technician assigned to the request. */
    public RepairRequest loadForAssignedTechnician(AppPrincipal actor, Long id) {
        RepairRequest r = load(id);
        if (!actor.is(Role.TECHNICIAN) || !r.isAssignedTo(actor.id())) {
            if (canRead(actor, r)) throw new ForbiddenException("Only the assigned technician can do this");
            throw notFound();
        }
        return r;
    }

    public RepairRequest load(Long id) {
        return requests.findById(id).orElseThrow(RequestAccessService::notFound);
    }

    private static NotFoundException notFound() {
        return new NotFoundException("Repair request not found");
    }
}
