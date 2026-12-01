package com.smartrepair.part;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface PartRepository extends JpaRepository<Part, Long> {
    boolean existsBySkuIgnoreCase(String sku);

    @Query("""
            select p from Part p
            where (:active is null or p.active = :active)
              and (:search is null or lower(p.name) like :search or lower(p.sku) like :search
                   or lower(coalesce(p.compatibleWith, '')) like :search)
            """)
    Page<Part> search(@Param("search") String search, @Param("active") Boolean active, Pageable pageable);
}
