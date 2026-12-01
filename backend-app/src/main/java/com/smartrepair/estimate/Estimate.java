package com.smartrepair.estimate;

import com.smartrepair.request.RepairRequest;
import com.smartrepair.user.User;
import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.ArrayList;
import java.util.List;

@Entity
@Table(name = "estimates")
@Getter
@Setter
@NoArgsConstructor
public class Estimate {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "request_id")
    private RepairRequest request;

    @Column(name = "version_no", nullable = false)
    private int versionNo;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private EstimateStatus status = EstimateStatus.DRAFT;

    @Column(name = "labor_total", nullable = false)
    private BigDecimal laborTotal = BigDecimal.ZERO;

    @Column(name = "parts_total", nullable = false)
    private BigDecimal partsTotal = BigDecimal.ZERO;

    @Column(name = "total_amount", nullable = false)
    private BigDecimal totalAmount = BigDecimal.ZERO;

    @Column(name = "estimated_days", nullable = false)
    private int estimatedDays;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "created_by")
    private User createdBy;

    @Column(name = "created_at", nullable = false)
    private Instant createdAt = Instant.now();

    @Column(name = "sent_at")
    private Instant sentAt;

    @Version
    private Long version;

    @OneToMany(mappedBy = "estimate", cascade = CascadeType.ALL, orphanRemoval = true)
    @OrderBy("id")
    private List<EstimateItem> items = new ArrayList<>();

    public void addItem(EstimateItem item) {
        item.setEstimate(this);
        items.add(item);
    }

    /** Totals are always computed on the server, never trusted from the client. */
    public void recalculate() {
        laborTotal = sum(ItemType.LABOR);
        partsTotal = sum(ItemType.PART);
        totalAmount = laborTotal.add(partsTotal);
    }

    private BigDecimal sum(ItemType type) {
        return items.stream().filter(i -> i.getItemType() == type).map(EstimateItem::getLineTotal)
                .reduce(BigDecimal.ZERO, BigDecimal::add);
    }
}
