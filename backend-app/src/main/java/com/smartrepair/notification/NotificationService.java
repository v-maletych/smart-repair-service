package com.smartrepair.notification;

import com.smartrepair.common.NotFoundException;
import com.smartrepair.common.PageResponse;
import com.smartrepair.request.RepairRequest;
import com.smartrepair.user.User;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
public class NotificationService {
    private final NotificationRepository notifications;

    /** Called inside business transactions — notification is saved atomically with the state change. */
    public void notify(User user, RepairRequest request, NotificationType type, String title, String message) {
        Notification n = new Notification();
        n.setUser(user);
        n.setRequest(request);
        n.setType(type);
        n.setTitle(title);
        n.setMessage(message);
        notifications.save(n);
    }

    @Transactional(readOnly = true)
    public PageResponse<NotificationDto> list(Long userId, boolean unreadOnly, int page, int size) {
        var pageable = PageRequest.of(page, Math.min(size, 100));
        var result = unreadOnly
                ? notifications.findByUserIdAndReadFalseOrderByCreatedAtDesc(userId, pageable)
                : notifications.findByUserIdOrderByCreatedAtDesc(userId, pageable);
        return PageResponse.of(result, NotificationDto::from);
    }

    @Transactional(readOnly = true)
    public long unreadCount(Long userId) {
        return notifications.countByUserIdAndReadFalse(userId);
    }

    @Transactional
    public void markRead(Long userId, Long id) {
        Notification n = notifications.findById(id)
                .filter(x -> x.getUser().getId().equals(userId))
                .orElseThrow(() -> new NotFoundException("Notification not found"));
        n.setRead(true);
    }

    @Transactional
    public void markAllRead(Long userId) {
        notifications.markAllRead(userId);
    }
}
