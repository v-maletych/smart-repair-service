package com.smartrepair.estimate;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface EstimateRepository extends JpaRepository<Estimate, Long> {
    List<Estimate> findByRequestIdOrderByVersionNoDesc(Long requestId);

    Optional<Estimate> findFirstByRequestIdOrderByVersionNoDesc(Long requestId);

    Optional<Estimate> findFirstByRequestIdAndStatusOrderByVersionNoDesc(Long requestId, EstimateStatus status);
}
