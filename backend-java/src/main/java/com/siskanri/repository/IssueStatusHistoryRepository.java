package com.siskanri.repository;

import com.siskanri.domain.IssueStatusHistoryEntity;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;

public interface IssueStatusHistoryRepository extends JpaRepository<IssueStatusHistoryEntity, Long> {
    List<IssueStatusHistoryEntity> findByIssueIdOrderByCreatedAtAsc(Long issueId);
}
