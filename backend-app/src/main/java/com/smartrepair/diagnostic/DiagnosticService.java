package com.smartrepair.diagnostic;

import com.smartrepair.common.ConflictException;
import com.smartrepair.diagnostic.DiagnosticDtos.*;
import com.smartrepair.request.RepairRequest;
import com.smartrepair.request.RequestAccessService;
import com.smartrepair.request.RequestStatus;
import com.smartrepair.security.AppPrincipal;
import com.smartrepair.user.UserService;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.EnumSet;

@Service
@RequiredArgsConstructor
public class DiagnosticService {
    /** Diagnostic can be edited only before the estimate is sent (or after rejection, for a revised estimate). */
    static final EnumSet<RequestStatus> EDITABLE = EnumSet.of(RequestStatus.DIAGNOSING, RequestStatus.REJECTED);

    private final RequestAccessService access;
    private final DiagnosticRepository diagnostics;
    private final UserService userService;

    @Transactional
    public DiagnosticDto save(AppPrincipal actor, Long requestId, SaveDiagnosticRequest req) {
        RepairRequest r = access.loadForAssignedTechnician(actor, requestId);
        if (!EDITABLE.contains(r.getStatus())) {
            throw new ConflictException("Diagnostic can be edited only in status DIAGNOSING or REJECTED");
        }
        Diagnostic d = diagnostics.findByRequestId(r.getId()).orElseGet(() -> {
            Diagnostic nd = new Diagnostic();
            nd.setRequest(r);
            return nd;
        });
        d.setTechnician(userService.find(actor.id()));
        d.setFaultCategory(req.faultCategory());
        d.setFindings(req.findings().trim());
        d.setRecommendations(req.recommendations());
        d.setUpdatedAt(Instant.now());
        return DiagnosticDto.from(diagnostics.save(d));
    }
}
