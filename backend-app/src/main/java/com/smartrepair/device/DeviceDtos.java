package com.smartrepair.device;

import com.smartrepair.request.RequestStatus;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.time.Instant;
import java.util.List;
import java.util.UUID;

public final class DeviceDtos {
    private DeviceDtos() {}

    public record CreateDeviceRequest(
            @NotNull DeviceType deviceType,
            @NotBlank @Size(max = 60) String brand,
            @NotBlank @Size(max = 100) String model,
            @Size(max = 100) String serialNumber) {}

    public record DeviceDto(Long id, Long clientId, String clientName, DeviceType deviceType, String brand,
                            String model, String serialNumber, UUID qrToken, Instant createdAt) {
        public static DeviceDto from(Device d) {
            return new DeviceDto(d.getId(), d.getClient().getId(), d.getClient().getFullName(), d.getDeviceType(),
                    d.getBrand(), d.getModel(), d.getSerialNumber(), d.getQrToken(), d.getCreatedAt());
        }
    }

    public record DeviceHistoryItem(Long requestId, String number, RequestStatus status, String problemDescription,
                                    Instant createdAt, Instant completedAt) {}

    public record DeviceDetailDto(DeviceDto device, List<DeviceHistoryItem> repairs) {}
}
