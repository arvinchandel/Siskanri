package com.siskanri.repository;

import com.siskanri.domain.BlockEntity;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;

public interface BlockRepository extends JpaRepository<BlockEntity, Long> {
    List<BlockEntity> findByHostelIdOrderByNameAsc(Long hostelId);
}
