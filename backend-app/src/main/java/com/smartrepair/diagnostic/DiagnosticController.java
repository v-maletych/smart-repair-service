package com.smartrepair.diagnostic;

import com.smartrepair.diagnostic.DiagnosticDtos.*;
import com.smartrepair.operation.OperationDtos.*;
import com.smartrepair.operation.OperationService;
import com.smartrepair.security.CurrentUser;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/requests/{requestId}")
@RequiredArgsConstructor
@PreAuthorize("hasRole('TECHNICIAN')")
@Tag(name = "Diagnostics & operations")
public class DiagnosticController {
    private final DiagnosticService diagnosticService;
    private final OperationService operationService;
    private final CurrentUser currentUser;

    @PutMapping("/diagnostic")
    public DiagnosticDto saveDiagnostic(@PathVariable Long requestId, @Valid @RequestBody SaveDiagnosticRequest req) {
        return diagnosticService.save(currentUser.get(), requestId, req);
    }

    @PostMapping("/operations")
    @ResponseStatus(HttpStatus.CREATED)
    public OperationDto addOperation(@PathVariable Long requestId, @Valid @RequestBody CreateOperationRequest req) {
        return operationService.add(currentUser.get(), requestId, req);
    }

    @DeleteMapping("/operations/{operationId}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void deleteOperation(@PathVariable Long requestId, @PathVariable Long operationId) {
        operationService.delete(currentUser.get(), requestId, operationId);
    }

    @PostMapping("/operations/{operationId}/done")
    public OperationDto markDone(@PathVariable Long requestId, @PathVariable Long operationId) {
        return operationService.markDone(currentUser.get(), requestId, operationId);
    }
}
