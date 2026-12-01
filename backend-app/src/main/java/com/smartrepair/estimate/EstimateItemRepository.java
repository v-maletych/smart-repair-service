package com.smartrepair.estimate;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface EstimateItemRepository extends JpaRepository<EstimateItem, Long> {
    boolean existsByOperationIdAndEstimateStatusNot(Long operationId, EstimateStatus status);

    @Modifying
    @Query("""
            delete from EstimateItem i where i.operation.id = :operationId
            and i.estimate.id in (select e.id from Estimate e where e.status = :status)
            """)
    void deleteByOperationIdAndEstimateStatus(@Param("operationId") Long operationId,
                                              @Param("status") EstimateStatus status);

    @Query("""
            select i.operation.id from EstimateItem i
            where i.estimate.id = :estimateId and i.operation is not null
            """)
    java.util.List<Long> findOperationIds(@Param("estimateId") Long estimateId);
}
