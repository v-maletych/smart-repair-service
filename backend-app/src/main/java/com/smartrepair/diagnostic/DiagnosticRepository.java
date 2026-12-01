package com.smartrepair.diagnostic;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;

public interface DiagnosticRepository extends JpaRepository<Diagnostic, Long> {
    Optional<Diagnostic> findByRequestId(Long requestId);
}
