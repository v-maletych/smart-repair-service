package com.smartrepair.device;

import com.smartrepair.common.NotFoundException;
import com.smartrepair.device.DeviceDtos.*;
import com.smartrepair.request.RepairRequestRepository;
import com.smartrepair.security.AppPrincipal;
import com.smartrepair.user.Role;
import com.smartrepair.user.UserService;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.UUID;

@Service
@RequiredArgsConstructor
public class DeviceService {
    private final DeviceRepository devices;
    private final RepairRequestRepository requests;
    private final UserService userService;

    @Transactional
    public DeviceDto create(AppPrincipal actor, CreateDeviceRequest req) {
        Device d = new Device();
        d.setClient(userService.find(actor.id()));
        d.setDeviceType(req.deviceType());
        d.setBrand(req.brand().trim());
        d.setModel(req.model().trim());
        d.setSerialNumber(req.serialNumber() == null || req.serialNumber().isBlank() ? null : req.serialNumber().trim());
        return DeviceDto.from(devices.save(d));
    }

    @Transactional(readOnly = true)
    public List<DeviceDto> list(AppPrincipal actor, Long clientId) {
        Long owner = actor.is(Role.CLIENT) ? actor.id() : clientId;
        if (owner == null) {
            return devices.findAll().stream().map(DeviceDto::from).toList();
        }
        return devices.findByClientIdOrderByCreatedAtDesc(owner).stream().map(DeviceDto::from).toList();
    }

    @Transactional(readOnly = true)
    public DeviceDetailDto get(AppPrincipal actor, Long id) {
        return detail(actor, devices.findById(id).orElseThrow(DeviceService::notFound));
    }

    @Transactional(readOnly = true)
    public DeviceDetailDto getByQr(AppPrincipal actor, UUID token) {
        return detail(actor, devices.findByQrToken(token).orElseThrow(DeviceService::notFound));
    }

    /** Clients see only their own devices (404 otherwise, to not leak existence). */
    public Device findOwned(AppPrincipal actor, Long id) {
        Device d = devices.findById(id).orElseThrow(DeviceService::notFound);
        if (actor.is(Role.CLIENT) && !d.getClient().getId().equals(actor.id())) {
            throw notFound();
        }
        return d;
    }

    private DeviceDetailDto detail(AppPrincipal actor, Device d) {
        if (actor.is(Role.CLIENT) && !d.getClient().getId().equals(actor.id())) {
            throw notFound();
        }
        var history = requests.findByDeviceIdOrderByCreatedAtDesc(d.getId()).stream()
                .map(r -> new DeviceHistoryItem(r.getId(), r.getNumber(), r.getStatus(), r.getProblemDescription(),
                        r.getCreatedAt(), r.getCompletedAt()))
                .toList();
        return new DeviceDetailDto(DeviceDto.from(d), history);
    }

    private static NotFoundException notFound() {
        return new NotFoundException("Device not found");
    }
}
