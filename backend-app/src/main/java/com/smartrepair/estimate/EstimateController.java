package com.smartrepair.estimate;

import com.smartrepair.estimate.EstimateDtos.*;
import com.smartrepair.security.CurrentUser;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api")
@RequiredArgsConstructor
@Tag(name = "Estimates & approval")
public class EstimateController {
    private final EstimateService estimateService;
    private final CurrentUser currentUser;

    @PostMapping("/requests/{requestId}/estimates")
    @ResponseStatus(HttpStatus.CREATED)
    @PreAuthorize("hasRole('TECHNICIAN')")
    @Operation(summary = "Create or replace the draft estimate (labor from operations + selected parts)")
    public EstimateDto create(@PathVariable Long requestId, @Valid @RequestBody CreateEstimateRequest req) {
        return estimateService.createDraft(currentUser.get(), requestId, req);
    }

    @GetMapping("/requests/{requestId}/estimates")
    public List<EstimateDto> list(@PathVariable Long requestId) {
        return estimateService.list(currentUser.get(), requestId);
    }

    @PostMapping("/estimates/{id}/send")
    @PreAuthorize("hasRole('TECHNICIAN')")
    @Operation(summary = "Send draft estimate to client (request → AWAITING_APPROVAL)")
    public EstimateDto send(@PathVariable Long id) {
        return estimateService.send(currentUser.get(), id);
    }

    @PostMapping("/estimates/{id}/approve")
    @PreAuthorize("hasRole('CLIENT')")
    @Operation(summary = "Client approves estimate (parts reserved, request → APPROVED)")
    public EstimateDto approve(@PathVariable Long id) {
        return estimateService.approve(currentUser.get(), id);
    }

    @PostMapping("/estimates/{id}/reject")
    @PreAuthorize("hasRole('CLIENT')")
    @Operation(summary = "Client rejects estimate with a comment (request → REJECTED)")
    public EstimateDto reject(@PathVariable Long id, @Valid @RequestBody RejectRequest req) {
        return estimateService.reject(currentUser.get(), id, req.comment());
    }
}
