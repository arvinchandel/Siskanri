package com.siskanri.repository;

import com.siskanri.domain.ScoringConfigEntity;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;

public interface ScoringConfigRepository extends JpaRepository<ScoringConfigEntity, Long> {
    Optional<ScoringConfigEntity> findByHostelId(Long hostelId);
    Optional<ScoringConfigEntity> findFirstByHostelIdIsNull();
}
