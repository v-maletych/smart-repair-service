package com.smartrepair.attachment;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface AttachmentRepository extends JpaRepository<Attachment, Long> {
    List<Attachment> findByRequestIdOrderByCreatedAtAsc(Long requestId);

    long countByRequestIdAndUploadedById(Long requestId, Long userId);
}
