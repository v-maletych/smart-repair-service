package com.smartrepair.user;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;

public interface UserRepository extends JpaRepository<User, Long> {
    Optional<User> findByEmailIgnoreCase(String email);

    boolean existsByEmailIgnoreCase(String email);

    List<User> findByRoleAndActiveTrue(Role role);

    @Query("""
            select u from User u
            where (:role is null or u.role = :role)
              and (:search is null or lower(u.email) like :search or lower(u.fullName) like :search)
            """)
    Page<User> search(@Param("role") Role role, @Param("search") String search, Pageable pageable);
}
