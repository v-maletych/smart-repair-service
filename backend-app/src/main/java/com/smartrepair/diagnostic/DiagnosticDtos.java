package com.smartrepair.diagnostic;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.time.Instant;

public final class DiagnosticDtos {
    private DiagnosticDtos() {}

    public record SaveDiagnosticRequest(
            @NotNull FaultCategory faultCategory,
            @NotBlank @Size(min = 5, max = 4000) String findings,
            @Size(max = 4000) String recommendations) {}

    public record DiagnosticDto(Long id, FaultCategory faultCategory, String findings, String recommendations,
                                String technicianName, Instant createdAt, Instant updatedAt) {
        public static DiagnosticDto from(Diagnostic d) {
            return new DiagnosticDto(d.getId(), d.getFaultCategory(), d.getFindings(), d.getRecommendations(),
                    d.getTechnician().getFullName(), d.getCreatedAt(), d.getUpdatedAt());
        }
    }
}
