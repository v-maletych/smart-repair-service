package com.smartrepair.analytics;

import java.math.BigDecimal;
import java.util.List;
import java.util.Map;

public final class AnalyticsDtos {
    private AnalyticsDtos() {}

    public record CountItem(String key, long count) {}

    public record PartUsage(String sku, String name, long quantity) {}

    public record FailureAnalytics(long totalDiagnosed, long completedRepairs, List<CountItem> byCategory,
                                   List<CountItem> byBrand, List<CountItem> byDeviceType,
                                   List<CountItem> categoryByMonth, Double avgRepairHours, Double approvalRate,
                                   BigDecimal avgApprovedAmount, List<PartUsage> topParts) {}

    public record Dashboard(Map<String, Long> byStatus, long awaitingApproval, long activeRequests,
                            long completedLast30Days, long newToday) {}
}
