package com.siskanri.repository;

import com.siskanri.domain.CategoryEntity;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;

public interface CategoryRepository extends JpaRepository<CategoryEntity, Long> {
    List<CategoryEntity> findByIsActiveTrueOrderByNameAsc();
}
