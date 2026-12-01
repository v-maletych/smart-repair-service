package com.smartrepair.request;

import com.smartrepair.common.PageResponse;
import com.smartrepair.device.DeviceType;
import com.smartrepair.request.RequestDtos.*;
import com.smartrepair.security.AppPrincipal;
import com.smartrepair.security.CurrentUser;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.time.Instant;
import java.util.List;
import java.util.function.BiFunction;

@RestController
@RequestMapping("/api/requests")
@RequiredArgsConstructor
@Tag(name = "Repair requests")
public class RequestController {
    private final RepairRequestService requestService;
    private final RepairWorkflowService workflow;
    private final CurrentUser currentUser;

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    @PreAuthorize("hasRole('CLIENT')")
    @Operation(summary = "Create a repair request (status SUBMITTED)")
    public RequestDetailDto create(@Valid @RequestBody CreateRequest req) {
        return requestService.create(currentUser.get(), req);
    }

    @GetMapping
    @Operation(summary = "Search requests visible to the current user",
            description = "CLIENT: own requests. TECHNICIAN: scope=queue (new), mine (assigned), default both. ADMIN: all.")
    public PageResponse<RequestSummaryDto> search(
            @RequestParam(required = false) RequestStatus status,
            @RequestParam(required = false) String search,
            @RequestParam(required = false) DeviceType deviceType,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE_TIME) Instant from,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE_TIME) Instant to,
            @RequestParam(required = false) String scope,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size,
            @RequestParam(defaultValue = "createdAt,desc") String sort) {
        return requestService.search(currentUser.get(), status, search, deviceType, from, to, scope, page, size, sort);
    }

    @GetMapping("/{id}")
    public RequestDetailDto get(@PathVariable Long id) {
        return requestService.get(currentUser.get(), id);
    }

    @GetMapping("/{id}/history")
    public List<StatusHistoryDto> history(@PathVariable Long id) {
        return requestService.history(currentUser.get(), id);
    }

    @PostMapping("/{id}/accept")
    @PreAuthorize("hasRole('TECHNICIAN')")
    public RequestDetailDto accept(@PathVariable Long id) {
        return run(id, workflow::accept);
    }

    @PostMapping("/{id}/start-diagnostics")
    @PreAuthorize("hasRole('TECHNICIAN')")
    public RequestDetailDto startDiagnostics(@PathVariable Long id) {
        return run(id, workflow::startDiagnostics);
    }

    @PostMapping("/{id}/start-repair")
    @PreAuthorize("hasRole('TECHNICIAN')")
    public RequestDetailDto startRepair(@PathVariable Long id) {
        return run(id, workflow::startRepair);
    }

    @PostMapping("/{id}/ready")
    @PreAuthorize("hasRole('TECHNICIAN')")
    public RequestDetailDto ready(@PathVariable Long id) {
        return run(id, workflow::markReady);
    }

    @PostMapping("/{id}/complete")
    @PreAuthorize("hasRole('TECHNICIAN')")
    public RequestDetailDto complete(@PathVariable Long id) {
        return run(id, workflow::complete);
    }

    @PostMapping("/{id}/close-unrepaired")
    @PreAuthorize("hasRole('TECHNICIAN')")
    public RequestDetailDto closeUnrepaired(@PathVariable Long id, @Valid @RequestBody RequiredCommentRequest body) {
        return run(id, (actor, rid) -> workflow.closeUnrepaired(actor, rid, body.comment()));
    }

    @PostMapping("/{id}/cancel")
    @PreAuthorize("hasRole('CLIENT')")
    public RequestDetailDto cancel(@PathVariable Long id, @Valid @RequestBody(required = false) CommentRequest body) {
        String reason = body == null ? null : body.comment();
        return run(id, (actor, rid) -> workflow.cancel(actor, rid, reason));
    }

    /** Executes the transition (own transaction), then re-reads the fresh detail view. */
    private RequestDetailDto run(Long id, BiFunction<AppPrincipal, Long, RepairRequest> action) {
        AppPrincipal actor = currentUser.get();
        action.apply(actor, id);
        return requestService.get(actor, id);
    }
}
