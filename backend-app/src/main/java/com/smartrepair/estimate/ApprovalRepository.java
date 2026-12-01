package com.smartrepair.estimate;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;

public interface ApprovalRepository extends JpaRepository<Approval, Long> {
    Optional<Approval> findByEstimateId(Long estimateId);

    boolean existsByEstimateId(Long estimateId);
}
