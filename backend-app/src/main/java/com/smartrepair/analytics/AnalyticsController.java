package com.smartrepair.analytics;

import com.smartrepair.analytics.AnalyticsDtos.*;
import com.smartrepair.device.DeviceType;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.time.Instant;

@RestController
@RequestMapping("/api/analytics")
@RequiredArgsConstructor
@PreAuthorize("hasAnyRole('TECHNICIAN','ADMIN')")
@Tag(name = "Analytics")
public class AnalyticsController {
    private final AnalyticsService analyticsService;

    @GetMapping("/failures")
    public FailureAnalytics failures(
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE_TIME) Instant from,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE_TIME) Instant to,
            @RequestParam(required = false) DeviceType deviceType) {
        return analyticsService.failures(from, to, deviceType == null ? null : deviceType.name());
    }

    @GetMapping("/dashboard")
    public Dashboard dashboard() {
        return analyticsService.dashboard();
    }
}
