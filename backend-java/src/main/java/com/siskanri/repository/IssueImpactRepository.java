package com.siskanri.repository;

import com.siskanri.domain.IssueImpactEntity;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;

public interface IssueImpactRepository extends JpaRepository<IssueImpactEntity, Long> {
    boolean existsByIssueIdAndStudentId(Long issueId, Long studentId);
    Optional<IssueImpactEntity> findByIssueIdAndStudentId(Long issueId, Long studentId);
    long countByIssueId(Long issueId);
    List<IssueImpactEntity> findByStudentId(Long studentId);
}
