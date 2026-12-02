package com.siskanri.repository;

import com.siskanri.domain.IssueEvidenceEntity;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;

public interface IssueEvidenceRepository extends JpaRepository<IssueEvidenceEntity, Long> {
    List<IssueEvidenceEntity> findByIssueIdOrderByCreatedAtAsc(Long issueId);
}
