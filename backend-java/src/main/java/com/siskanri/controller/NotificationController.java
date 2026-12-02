package com.siskanri.controller;

import com.siskanri.config.ApiException;
import com.siskanri.domain.NotificationEntity;
import com.siskanri.dto.ApiDtos.NotificationOut;
import com.siskanri.repository.NotificationRepository;
import com.siskanri.security.UserPrincipal;
import java.util.List;
import java.util.Objects;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/v1/notifications")
public class NotificationController {
    private final NotificationRepository notificationRepo;

    public NotificationController(NotificationRepository notificationRepo) {
        this.notificationRepo = notificationRepo;
    }

    @GetMapping
    public List<NotificationOut> list(@AuthenticationPrincipal UserPrincipal principal) {
        return notificationRepo.findTop50ByUserIdOrderByCreatedAtDesc(principal.id()).stream()
                .map(this::toOut)
                .toList();
    }

    @PatchMapping("/{notificationId}/read")
    public NotificationOut markRead(
            @PathVariable Long notificationId,
            @AuthenticationPrincipal UserPrincipal principal) {
        NotificationEntity n = notificationRepo.findById(notificationId)
                .filter(x -> Objects.equals(x.getUserId(), principal.id()))
                .orElseThrow(() -> new ApiException(HttpStatus.NOT_FOUND, "Notification not found."));
        n.setIsRead(true);
        return toOut(notificationRepo.save(n));
    }

    private NotificationOut toOut(NotificationEntity n) {
        return new NotificationOut(
                n.getId(), n.getIssueId(), n.getEventType(),
                n.getTitle(), n.getMessage(), n.getIsRead(), n.getCreatedAt());
    }
}
