package com.siskanri.repository;

import com.siskanri.domain.NotificationEntity;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;

public interface NotificationRepository extends JpaRepository<NotificationEntity, Long> {
    List<NotificationEntity> findTop50ByUserIdOrderByCreatedAtDesc(Long userId);
}
