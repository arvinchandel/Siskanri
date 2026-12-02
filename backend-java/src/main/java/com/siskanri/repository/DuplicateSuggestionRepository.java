package com.siskanri.repository;

import com.siskanri.domain.DuplicateSuggestionEntity;
import com.siskanri.domain.SuggestionStatus;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;

public interface DuplicateSuggestionRepository extends JpaRepository<DuplicateSuggestionEntity, Long> {
    List<DuplicateSuggestionEntity> findByStatusOrderBySimilarityScoreDescCreatedAtDesc(SuggestionStatus status);
}
