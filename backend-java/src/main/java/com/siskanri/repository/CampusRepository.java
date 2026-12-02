package com.siskanri.repository;

import com.siskanri.domain.CampusEntity;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;

public interface CampusRepository extends JpaRepository<CampusEntity, Long> {
    Optional<CampusEntity> findByCode(String code);
}
