package com.smartrepair.notification;

import java.time.Instant;

public record NotificationDto(Long id, NotificationType type, String title, String message, Long requestId,
                              String requestNumber, boolean read, Instant createdAt) {
    public static NotificationDto from(Notification n) {
        var r = n.getRequest();
        return new NotificationDto(n.getId(), n.getType(), n.getTitle(), n.getMessage(),
                r == null ? null : r.getId(), r == null ? null : r.getNumber(), n.isRead(), n.getCreatedAt());
    }
}
