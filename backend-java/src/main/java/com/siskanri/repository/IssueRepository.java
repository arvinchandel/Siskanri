package com.siskanri.repository;

import com.siskanri.domain.IssueEntity;
import com.siskanri.domain.IssueStatus;
import java.time.Instant;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface IssueRepository extends JpaRepository<IssueEntity, Long> {
    List<IssueEntity> findByMergedIntoIdIsNullAndStatusNotOrderByCachedScoreDescCreatedAtDesc(
            IssueStatus excludedStatus);

    List<IssueEntity> findByAssignedStaffIdAndMergedIntoIdIsNullOrderByCachedScoreDescAssignedAtDesc(
            Long staffId);

    List<IssueEntity> findByCategoryIdAndMergedIntoIdIsNullAndStatusNot(
            Long categoryId, IssueStatus excludedStatus);

    @Query("""
            SELECT i FROM IssueEntity i
            WHERE i.mergedIntoId IS NULL
              AND (i.reporterId = :studentId
                   OR i.id IN (SELECT imp.issueId FROM IssueImpactEntity imp WHERE imp.studentId = :studentId))
            ORDER BY i.updatedAt DESC
            """)
    List<IssueEntity> findStudentOwnOrImpacted(@Param("studentId") Long studentId);

    @Query("""
            SELECT i FROM IssueEntity i
            WHERE i.mergedIntoId IS NULL
              AND i.status NOT IN ('RESOLVED', 'MERGED')
              AND i.slaDueAt < :now
              AND i.isSlaEscalated = false
            """)
    List<IssueEntity> findOverdueUnescalated(@Param("now") Instant now);
}
