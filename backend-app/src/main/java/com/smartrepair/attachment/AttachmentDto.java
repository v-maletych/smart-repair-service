package com.smartrepair.attachment;

import java.time.Instant;

public record AttachmentDto(Long id, String originalName, String contentType, long sizeBytes, Long diagnosticId,
                            String uploadedByName, String url, Instant createdAt) {
    public static AttachmentDto from(Attachment a) {
        return new AttachmentDto(a.getId(), a.getOriginalName(), a.getContentType(), a.getSizeBytes(),
                a.getDiagnostic() == null ? null : a.getDiagnostic().getId(), a.getUploadedBy().getFullName(),
                "/api/attachments/" + a.getId(), a.getCreatedAt());
    }
}
