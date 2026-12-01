package com.smartrepair.request;

import com.smartrepair.attachment.AttachmentDto;
import com.smartrepair.attachment.AttachmentRepository;
import com.smartrepair.common.ConflictException;
import com.smartrepair.common.PageResponse;
import com.smartrepair.device.Device;
import com.smartrepair.device.DeviceDtos.DeviceDto;
import com.smartrepair.device.DeviceService;
import com.smartrepair.device.DeviceType;
import com.smartrepair.diagnostic.DiagnosticDtos.DiagnosticDto;
import com.smartrepair.diagnostic.DiagnosticRepository;
import com.smartrepair.estimate.ApprovalRepository;
import com.smartrepair.estimate.EstimateDtos.EstimateDto;
import com.smartrepair.estimate.EstimateRepository;
import com.smartrepair.operation.OperationDtos.OperationDto;
import com.smartrepair.operation.RepairOperationRepository;
import com.smartrepair.request.RequestDtos.*;
import com.smartrepair.security.AppPrincipal;
import com.smartrepair.user.Role;
import com.smartrepair.user.User;
import com.smartrepair.user.UserService;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.time.Year;
import java.util.List;
import java.util.Set;

@Service
@RequiredArgsConstructor
public class RepairRequestService {
    private static final Set<String> SORTABLE = Set.of("createdAt", "updatedAt", "status", "number");

    private final RepairRequestRepository requests;
    private final RequestAccessService access;
    private final RepairWorkflowService workflow;
    private final DeviceService deviceService;
    private final UserService userService;
    private final StatusHistoryRepository history;
    private final DiagnosticRepository diagnostics;
    private final RepairOperationRepository operations;
    private final EstimateRepository estimates;
    private final ApprovalRepository approvals;
    private final AttachmentRepository attachments;

    @Transactional
    public RequestDetailDto create(AppPrincipal actor, CreateRequest req) {
        Device device = deviceService.findOwned(actor, req.deviceId());
        boolean activeExists = requests.findByDeviceIdOrderByCreatedAtDesc(device.getId()).stream()
                .anyMatch(r -> !r.getStatus().isFinal());
        if (activeExists) {
            throw new ConflictException("This device already has an active repair request");
        }
        User client = userService.find(actor.id());
        RepairRequest r = new RepairRequest();
        r.setNumber("SR-%d-%06d".formatted(Year.now().getValue(), requests.nextNumber()));
        r.setClient(client);
        r.setDevice(device);
        r.setProblemDescription(req.problemDescription().trim());
        r.setContactPreference(req.contactPreference());
        requests.save(r);
        workflow.recordCreated(r, client);
        return toDetail(actor, r);
    }

    @Transactional(readOnly = true)
    public PageResponse<RequestSummaryDto> search(AppPrincipal actor, RequestStatus status, String search,
                                                  DeviceType deviceType, Instant from, Instant to, String scope,
                                                  int page, int size, String sort) {
        Specification<RepairRequest> spec = switch (actor.role()) {
            case CLIENT -> RequestSpecifications.clientIs(actor.id());
            case TECHNICIAN -> switch (scope == null ? "" : scope) {
                case "queue" -> RequestSpecifications.statusIs(RequestStatus.SUBMITTED);
                case "mine" -> RequestSpecifications.technicianIs(actor.id());
                default -> RequestSpecifications.queueOrAssignedTo(actor.id());
            };
            case ADMIN -> null;
        };
        spec = Specification.allOf(spec, RequestSpecifications.statusIs(status),
                RequestSpecifications.deviceTypeIs(deviceType), RequestSpecifications.createdBetween(from, to),
                RequestSpecifications.search(search));
        var pageable = PageRequest.of(Math.max(page, 0), Math.clamp(size, 1, 100), parseSort(sort));
        return PageResponse.of(requests.findAll(spec, pageable), RequestSummaryDto::from);
    }

    private static Sort parseSort(String sort) {
        if (sort == null || sort.isBlank()) return Sort.by(Sort.Direction.DESC, "createdAt");
        String[] parts = sort.split(",");
        String field = SORTABLE.contains(parts[0]) ? parts[0] : "createdAt";
        boolean asc = parts.length > 1 && parts[1].equalsIgnoreCase("asc");
        return Sort.by(asc ? Sort.Direction.ASC : Sort.Direction.DESC, field);
    }

    @Transactional(readOnly = true)
    public RequestDetailDto get(AppPrincipal actor, Long id) {
        return toDetail(actor, access.loadForRead(actor, id));
    }

    @Transactional(readOnly = true)
    public List<StatusHistoryDto> history(AppPrincipal actor, Long id) {
        RepairRequest r = access.loadForRead(actor, id);
        return history.findByRequestIdOrderByChangedAtAscIdAsc(r.getId()).stream().map(StatusHistoryDto::from).toList();
    }

    public RequestDetailDto toDetail(AppPrincipal actor, RepairRequest r) {
        var client = r.getClient();
        var tech = r.getTechnician();
        var diagnostic = diagnostics.findByRequestId(r.getId()).map(DiagnosticDto::from).orElse(null);
        var ops = operations.findByRequestIdOrderByIdAsc(r.getId()).stream().map(OperationDto::from).toList();
        var ests = estimates.findByRequestIdOrderByVersionNoDesc(r.getId()).stream()
                // clients don't see technician drafts
                .filter(e -> !(actor.is(Role.CLIENT) && e.getStatus() == com.smartrepair.estimate.EstimateStatus.DRAFT))
                .map(e -> EstimateDto.from(e, approvals.findByEstimateId(e.getId()).orElse(null)))
                .toList();
        var files = attachments.findByRequestIdOrderByCreatedAtAsc(r.getId()).stream().map(AttachmentDto::from).toList();
        var hist = history.findByRequestIdOrderByChangedAtAscIdAsc(r.getId()).stream().map(StatusHistoryDto::from).toList();
        return new RequestDetailDto(r.getId(), r.getNumber(), r.getStatus(), r.getStatus().label(),
                r.getProblemDescription(), r.getContactPreference(), DeviceDto.from(r.getDevice()),
                client.getId(), client.getFullName(), client.getPhone(), client.getEmail(),
                tech == null ? null : tech.getId(), tech == null ? null : tech.getFullName(),
                r.getCreatedAt(), r.getUpdatedAt(), r.getCompletedAt(), r.getVersion(),
                diagnostic, ops, ests, files, hist, workflow.allowedActions(actor, r));
    }
}
