package com.smartrepair.request;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.data.jpa.repository.Query;

import java.util.List;

public interface RepairRequestRepository extends JpaRepository<RepairRequest, Long>,
        JpaSpecificationExecutor<RepairRequest> {

    List<RepairRequest> findByDeviceIdOrderByCreatedAtDesc(Long deviceId);

    @Query(value = "select nextval('repair_request_number_seq')", nativeQuery = true)
    long nextNumber();
}
