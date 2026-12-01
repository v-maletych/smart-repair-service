package com.smartrepair.device;

import com.smartrepair.device.DeviceDtos.*;
import com.smartrepair.security.CurrentUser;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/devices")
@RequiredArgsConstructor
@Tag(name = "Devices")
public class DeviceController {
    private final DeviceService deviceService;
    private final CurrentUser currentUser;

    @GetMapping
    public List<DeviceDto> list(@RequestParam(required = false) Long clientId) {
        return deviceService.list(currentUser.get(), clientId);
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    @PreAuthorize("hasRole('CLIENT')")
    public DeviceDto create(@Valid @RequestBody CreateDeviceRequest req) {
        return deviceService.create(currentUser.get(), req);
    }

    @GetMapping("/{id}")
    public DeviceDetailDto get(@PathVariable Long id) {
        return deviceService.get(currentUser.get(), id);
    }

    @GetMapping("/qr/{token}")
    public DeviceDetailDto byQr(@PathVariable UUID token) {
        return deviceService.getByQr(currentUser.get(), token);
    }
}
