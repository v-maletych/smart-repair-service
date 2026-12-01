package com.smartrepair.request;

import com.smartrepair.attachment.AttachmentDto;
import com.smartrepair.device.DeviceDtos.DeviceDto;
import com.smartrepair.device.DeviceType;
import com.smartrepair.diagnostic.DiagnosticDtos.DiagnosticDto;
import com.smartrepair.estimate.EstimateDtos.EstimateDto;
import com.smartrepair.operation.OperationDtos.OperationDto;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.time.Instant;
import java.util.List;
import java.util.Set;

public final class RequestDtos {
    private RequestDtos() {}

    public record CreateRequest(
            @NotNull Long deviceId,
            @NotBlank @Size(min = 10, max = 2000) String problemDescription,
            ContactPreference contactPreference) {}

    public record CommentRequest(@Size(max = 1000) String comment) {}

    public record RequiredCommentRequest(@NotBlank @Size(max = 1000) String comment) {}

    public record RequestSummaryDto(Long id, String number, RequestStatus status, String statusLabel,
                                    String problemDescription, Long deviceId, DeviceType deviceType,
                                    String deviceName, Long clientId, String clientName, Long technicianId,
                                    String technicianName, Instant createdAt, Instant updatedAt) {
        public static RequestSummaryDto from(RepairRequest r) {
            var d = r.getDevice();
            var t = r.getTechnician();
            return new RequestSummaryDto(r.getId(), r.getNumber(), r.getStatus(), r.getStatus().label(),
                    r.getProblemDescription(), d.getId(), d.getDeviceType(), d.displayName(), r.getClient().getId(),
                    r.getClient().getFullName(), t == null ? null : t.getId(), t == null ? null : t.getFullName(),
                    r.getCreatedAt(), r.getUpdatedAt());
        }
    }

    public record StatusHistoryDto(Long id, RequestStatus fromStatus, RequestStatus toStatus, String toStatusLabel,
                                   String changedByName, String changedByRole, String comment, Instant changedAt) {
        public static StatusHistoryDto from(StatusHistory h) {
            return new StatusHistoryDto(h.getId(), h.getFromStatus(), h.getToStatus(), h.getToStatus().label(),
                    h.getChangedBy().getFullName(), h.getChangedBy().getRole().name(), h.getComment(),
                    h.getChangedAt());
        }
    }

    public record RequestDetailDto(Long id, String number, RequestStatus status, String statusLabel,
                                   String problemDescription, ContactPreference contactPreference,
                                   DeviceDto device, Long clientId, String clientName, String clientPhone,
                                   String clientEmail, Long technicianId, String technicianName,
                                   Instant createdAt, Instant updatedAt, Instant completedAt, Long version,
                                   DiagnosticDto diagnostic, List<OperationDto> operations,
                                   List<EstimateDto> estimates, List<AttachmentDto> attachments,
                                   List<StatusHistoryDto> history, Set<RequestAction> allowedActions) {}
}
