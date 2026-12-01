package com.smartrepair.estimate;

import com.smartrepair.operation.RepairOperation;
import com.smartrepair.part.Part;
import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.math.BigDecimal;

@Entity
@Table(name = "estimate_items")
@Getter
@Setter
@NoArgsConstructor
public class EstimateItem {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "estimate_id")
    private Estimate estimate;

    @Enumerated(EnumType.STRING)
    @Column(name = "item_type", nullable = false)
    private ItemType itemType;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "operation_id")
    private RepairOperation operation;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "part_id")
    private Part part;

    @Column(nullable = false)
    private String description;

    @Column(nullable = false)
    private int quantity;

    @Column(name = "unit_price", nullable = false)
    private BigDecimal unitPrice;

    @Column(name = "line_total", nullable = false)
    private BigDecimal lineTotal;

    public static EstimateItem labor(RepairOperation op) {
        EstimateItem i = new EstimateItem();
        i.itemType = ItemType.LABOR;
        i.operation = op;
        i.description = op.getName();
        i.quantity = 1;
        i.unitPrice = op.getLaborCost();
        i.lineTotal = op.getLaborCost();
        return i;
    }

    public static EstimateItem part(Part part, int quantity) {
        EstimateItem i = new EstimateItem();
        i.itemType = ItemType.PART;
        i.part = part;
        i.description = part.getName() + " (" + part.getSku() + ")";
        i.quantity = quantity;
        i.unitPrice = part.getUnitPrice();
        i.lineTotal = part.getUnitPrice().multiply(BigDecimal.valueOf(quantity));
        return i;
    }
}
