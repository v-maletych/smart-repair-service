package com.smartrepair.operation;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface RepairOperationRepository extends JpaRepository<RepairOperation, Long> {
    List<RepairOperation> findByRequestIdOrderByIdAsc(Long requestId);
}
