package com.smartrepair.operation;

import com.smartrepair.request.RepairRequest;
import jakarta.persistence.*;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.math.BigDecimal;
import java.time.Instant;

@Entity
@Table(name = "repair_operations")
@Getter
@Setter
@NoArgsConstructor
public class RepairOperation {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "request_id")
    private RepairRequest request;

    @Column(nullable = false)
    private String name;

    @Column(name = "labor_cost", nullable = false)
    private BigDecimal laborCost;

    @Column(name = "duration_minutes", nullable = false)
    private int durationMinutes;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private OperationStatus status = OperationStatus.PLANNED;

    @Column(name = "done_at")
    private Instant doneAt;
}
