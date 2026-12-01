package com.smartrepair.attachment;

import com.smartrepair.common.BusinessRuleException;
import com.smartrepair.common.ForbiddenException;
import com.smartrepair.common.NotFoundException;
import com.smartrepair.diagnostic.Diagnostic;
import com.smartrepair.diagnostic.DiagnosticRepository;
import com.smartrepair.request.RepairRequest;
import com.smartrepair.request.RequestAccessService;
import com.smartrepair.security.AppPrincipal;
import com.smartrepair.user.Role;
import com.smartrepair.user.UserService;
import lombok.RequiredArgsConstructor;
import org.springframework.core.io.Resource;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.io.InputStream;
import java.util.Map;

@Service
@RequiredArgsConstructor
public class AttachmentService {
    static final long MAX_SIZE = 10L * 1024 * 1024;
    static final int MAX_CLIENT_FILES = 5;
    private static final Map<String, String> ALLOWED = Map.of(
            "image/jpeg", ".jpg", "image/png", ".png", "application/pdf", ".pdf");

    private final RequestAccessService access;
    private final AttachmentRepository attachments;
    private final DiagnosticRepository diagnostics;
    private final FileStorageService storage;
    private final UserService userService;

    @Transactional
    public AttachmentDto upload(AppPrincipal actor, Long requestId, MultipartFile file, Long diagnosticId) {
        RepairRequest r = access.loadForRead(actor, requestId);
        boolean owner = actor.is(Role.CLIENT) && r.isOwnedBy(actor.id());
        boolean assigned = actor.is(Role.TECHNICIAN) && r.isAssignedTo(actor.id());
        if (!owner && !assigned) throw new ForbiddenException("You cannot add files to this request");
        if (r.getStatus().isFinal()) throw new BusinessRuleException("Request is closed");
        if (file == null || file.isEmpty()) throw new IllegalArgumentException("File is empty");
        if (file.getSize() > MAX_SIZE) throw new BusinessRuleException("File is too large (max 10 MB)");

        String contentType = detectType(file);
        if (contentType == null) throw new IllegalArgumentException("Only JPEG, PNG or PDF files are allowed");
        if (owner && attachments.countByRequestIdAndUploadedById(r.getId(), actor.id()) >= MAX_CLIENT_FILES) {
            throw new BusinessRuleException("A client can attach at most " + MAX_CLIENT_FILES + " files");
        }
        Diagnostic diagnostic = null;
        if (diagnosticId != null) {
            if (!assigned) throw new ForbiddenException("Only the technician can attach diagnostic photos");
            diagnostic = diagnostics.findById(diagnosticId)
                    .filter(d -> d.getRequest().getId().equals(r.getId()))
                    .orElseThrow(() -> new NotFoundException("Diagnostic not found"));
        }
        Attachment a = new Attachment();
        a.setRequest(r);
        a.setDiagnostic(diagnostic);
        a.setUploadedBy(userService.find(actor.id()));
        a.setOriginalName(file.getOriginalFilename() == null ? "file" : file.getOriginalFilename());
        a.setContentType(contentType);
        a.setSizeBytes(file.getSize());
        a.setStoredName(storage.store(file, ALLOWED.get(contentType)));
        return AttachmentDto.from(attachments.save(a));
    }

    public record FileData(Resource resource, String contentType, String originalName) {}

    @Transactional(readOnly = true)
    public FileData download(AppPrincipal actor, Long attachmentId) {
        Attachment a = attachments.findById(attachmentId)
                .orElseThrow(() -> new NotFoundException("File not found"));
        if (!access.canRead(actor, a.getRequest())) throw new NotFoundException("File not found");
        Resource resource = storage.load(a.getStoredName());
        if (!resource.exists()) throw new NotFoundException("File content is missing on the server");
        return new FileData(resource, a.getContentType(), a.getOriginalName());
    }

    /** Checks magic bytes, not only the declared content type. */
    private static String detectType(MultipartFile file) {
        byte[] h = new byte[8];
        try (InputStream in = file.getInputStream()) {
            int n = in.read(h);
            if (n >= 3 && (h[0] & 0xFF) == 0xFF && (h[1] & 0xFF) == 0xD8 && (h[2] & 0xFF) == 0xFF) return "image/jpeg";
            if (n >= 8 && (h[0] & 0xFF) == 0x89 && h[1] == 'P' && h[2] == 'N' && h[3] == 'G') return "image/png";
            if (n >= 4 && h[0] == '%' && h[1] == 'P' && h[2] == 'D' && h[3] == 'F') return "application/pdf";
        } catch (IOException e) {
            return null;
        }
        return null;
    }
}
