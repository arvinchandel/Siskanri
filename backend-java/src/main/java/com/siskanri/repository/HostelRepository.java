package com.siskanri.repository;

import com.siskanri.domain.Gender;
import com.siskanri.domain.HostelEntity;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;

public interface HostelRepository extends JpaRepository<HostelEntity, Long> {
    List<HostelEntity> findByCampusIdOrderByNameAsc(Long campusId);
    List<HostelEntity> findByCampusIdAndGenderOrderByNameAsc(Long campusId, Gender gender);
}
