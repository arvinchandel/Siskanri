package com.siskanri.repository;

import com.siskanri.domain.IssueVerificationEntity;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;

public interface IssueVerificationRepository extends JpaRepository<IssueVerificationEntity, Long> {
    List<IssueVerificationEntity> findByIssueIdOrderByCreatedAtAsc(Long issueId);
    long countByIsConfirmed(Boolean isConfirmed);
}
