package com.smartrepair.request;

import com.smartrepair.device.DeviceType;
import jakarta.persistence.criteria.JoinType;
import org.springframework.data.jpa.domain.Specification;

import java.time.Instant;

final class RequestSpecifications {
    private RequestSpecifications() {}

    static Specification<RepairRequest> clientIs(Long clientId) {
        return (root, q, cb) -> cb.equal(root.get("client").get("id"), clientId);
    }

    static Specification<RepairRequest> technicianIs(Long technicianId) {
        return (root, q, cb) -> cb.equal(root.get("technician").get("id"), technicianId);
    }

    /** Technician sees the queue of unassigned new requests plus own assigned ones. */
    static Specification<RepairRequest> queueOrAssignedTo(Long technicianId) {
        return (root, q, cb) -> cb.or(
                cb.equal(root.get("status"), RequestStatus.SUBMITTED),
                cb.equal(root.get("technician").get("id"), technicianId));
    }

    static Specification<RepairRequest> statusIs(RequestStatus status) {
        return status == null ? null : (root, q, cb) -> cb.equal(root.get("status"), status);
    }

    static Specification<RepairRequest> deviceTypeIs(DeviceType type) {
        return type == null ? null : (root, q, cb) -> cb.equal(root.get("device").get("deviceType"), type);
    }

    static Specification<RepairRequest> createdBetween(Instant from, Instant to) {
        return (root, q, cb) -> {
            if (from == null && to == null) return null;
            if (from == null) return cb.lessThan(root.get("createdAt"), to);
            if (to == null) return cb.greaterThanOrEqualTo(root.get("createdAt"), from);
            return cb.between(root.get("createdAt"), from, to);
        };
    }

    static Specification<RepairRequest> search(String text) {
        if (text == null || text.isBlank()) return null;
        String like = "%" + text.trim().toLowerCase() + "%";
        return (root, q, cb) -> {
            var device = root.join("device", JoinType.INNER);
            var client = root.join("client", JoinType.INNER);
            return cb.or(
                    cb.like(cb.lower(root.get("number")), like),
                    cb.like(cb.lower(root.get("problemDescription")), like),
                    cb.like(cb.lower(device.get("brand")), like),
                    cb.like(cb.lower(device.get("model")), like),
                    cb.like(cb.lower(client.get("fullName")), like),
                    cb.like(cb.lower(client.get("email")), like));
        };
    }
}
