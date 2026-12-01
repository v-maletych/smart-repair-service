package com.smartrepair.operation;

import jakarta.validation.constraints.*;

import java.math.BigDecimal;
import java.time.Instant;

public final class OperationDtos {
    private OperationDtos() {}

    public record CreateOperationRequest(
            @NotBlank @Size(max = 150) String name,
            @NotNull @DecimalMin("0.00") @Digits(integer = 8, fraction = 2) BigDecimal laborCost,
            @NotNull @Min(1) @Max(10000) Integer durationMinutes) {}

    public record OperationDto(Long id, String name, BigDecimal laborCost, int durationMinutes,
                               OperationStatus status, Instant doneAt) {
        public static OperationDto from(RepairOperation o) {
            return new OperationDto(o.getId(), o.getName(), o.getLaborCost(), o.getDurationMinutes(), o.getStatus(),
                    o.getDoneAt());
        }
    }
}
