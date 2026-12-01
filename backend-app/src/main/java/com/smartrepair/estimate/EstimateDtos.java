package com.smartrepair.estimate;

import jakarta.validation.Valid;
import jakarta.validation.constraints.*;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.List;

public final class EstimateDtos {
    private EstimateDtos() {}

    public record PartLine(@NotNull Long partId, @NotNull @Min(1) @Max(100) Integer quantity) {}

    /**
     * Labor lines are generated from the chosen repair operations (operationIds; null = all operations of the
     * request), so after a rejection the technician can drop operations from the revised estimate.
     * Parts are chosen from stock. Prices and totals are always taken/computed on the server.
     */
    public record CreateEstimateRequest(
            @NotNull @Min(1) @Max(90) Integer estimatedDays,
            @Size(max = 50) List<@NotNull Long> operationIds,
            @Valid @Size(max = 50) List<PartLine> parts) {}

    public record RejectRequest(@NotBlank @Size(max = 1000) String comment) {}

    public record EstimateItemDto(Long id, ItemType itemType, Long operationId, Long partId, String description,
                                  int quantity, BigDecimal unitPrice, BigDecimal lineTotal) {
        static EstimateItemDto from(EstimateItem i) {
            return new EstimateItemDto(i.getId(), i.getItemType(),
                    i.getOperation() == null ? null : i.getOperation().getId(),
                    i.getPart() == null ? null : i.getPart().getId(),
                    i.getDescription(), i.getQuantity(), i.getUnitPrice(), i.getLineTotal());
        }
    }

    public record ApprovalDto(Long id, Decision decision, String comment, BigDecimal approvedAmount,
                              String clientName, Instant decidedAt) {
        public static ApprovalDto from(Approval a) {
            return a == null ? null : new ApprovalDto(a.getId(), a.getDecision(), a.getComment(),
                    a.getApprovedAmount(), a.getClient().getFullName(), a.getDecidedAt());
        }
    }

    public record EstimateDto(Long id, int versionNo, EstimateStatus status, BigDecimal laborTotal,
                              BigDecimal partsTotal, BigDecimal totalAmount, int estimatedDays,
                              String createdByName, Instant createdAt, Instant sentAt,
                              List<EstimateItemDto> items, ApprovalDto approval) {
        public static EstimateDto from(Estimate e, Approval approval) {
            return new EstimateDto(e.getId(), e.getVersionNo(), e.getStatus(), e.getLaborTotal(), e.getPartsTotal(),
                    e.getTotalAmount(), e.getEstimatedDays(), e.getCreatedBy().getFullName(), e.getCreatedAt(),
                    e.getSentAt(), e.getItems().stream().map(EstimateItemDto::from).toList(),
                    ApprovalDto.from(approval));
        }
    }
}
