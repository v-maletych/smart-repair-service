package com.smartrepair.part;

import jakarta.validation.constraints.*;

import java.math.BigDecimal;

public final class PartDtos {
    private PartDtos() {}

    public record SavePartRequest(
            @NotBlank @Size(max = 40) String sku,
            @NotBlank @Size(max = 150) String name,
            @Size(max = 255) String compatibleWith,
            @NotNull @DecimalMin("0.00") @Digits(integer = 8, fraction = 2) BigDecimal unitPrice,
            @NotNull @Min(0) @Max(100000) Integer stockQuantity,
            Long version) {}

    public record PartDto(Long id, String sku, String name, String compatibleWith, BigDecimal unitPrice,
                          int stockQuantity, int reservedQuantity, int availableQuantity, boolean active,
                          Long version) {
        public static PartDto from(Part p) {
            return new PartDto(p.getId(), p.getSku(), p.getName(), p.getCompatibleWith(), p.getUnitPrice(),
                    p.getStockQuantity(), p.getReservedQuantity(), p.available(), p.isActive(), p.getVersion());
        }
    }
}
