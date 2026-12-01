package com.smartrepair.device;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface DeviceRepository extends JpaRepository<Device, Long> {
    List<Device> findByClientIdOrderByCreatedAtDesc(Long clientId);

    Optional<Device> findByQrToken(UUID qrToken);
}
