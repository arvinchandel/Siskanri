package com.siskanri.repository;

import com.siskanri.domain.UserEntity;
import com.siskanri.domain.UserRole;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;

public interface UserRepository extends JpaRepository<UserEntity, Long> {
    Optional<UserEntity> findByEmailIgnoreCase(String email);
    boolean existsByEmailIgnoreCase(String email);
    List<UserEntity> findByRoleOrderByFullNameAsc(UserRole role);
    List<UserEntity> findByRoleAndIsActiveTrueOrderByFullNameAsc(UserRole role);
}
