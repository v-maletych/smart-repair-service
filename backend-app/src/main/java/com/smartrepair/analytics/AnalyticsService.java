package com.smartrepair.analytics;

import com.smartrepair.analytics.AnalyticsDtos.*;
import lombok.RequiredArgsConstructor;
import org.springframework.jdbc.core.namedparam.MapSqlParameterSource;
import org.springframework.jdbc.core.namedparam.NamedParameterJdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.sql.Timestamp;
import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

/**
 * Failure analytics: aggregates diagnostics of requests created in [from, to).
 * Plain SQL aggregates on PostgreSQL — the logic (what is counted and how) is our own, not a library.
 */
@Service
@RequiredArgsConstructor
public class AnalyticsService {
    private final NamedParameterJdbcTemplate jdbc;

    @Transactional(readOnly = true)
    public FailureAnalytics failures(Instant from, Instant to, String deviceType) {
        Instant f = from != null ? from : Instant.now().minus(365, ChronoUnit.DAYS);
        Instant t = to != null ? to : Instant.now().plus(1, ChronoUnit.DAYS);
        var p = new MapSqlParameterSource()
                .addValue("from", Timestamp.from(f))
                .addValue("to", Timestamp.from(t))
                .addValue("deviceType", deviceType);
        String base = """
                from diagnostics dg
                join repair_requests r on r.id = dg.request_id
                join devices d on d.id = r.device_id
                where r.created_at >= :from and r.created_at < :to
                  and (cast(:deviceType as varchar) is null or d.device_type = cast(:deviceType as varchar))
                """;

        long total = jdbc.queryForObject("select count(*) " + base, p, Long.class);
        var byCategory = counts("select dg.fault_category as k, count(*) as c " + base
                + " group by dg.fault_category order by c desc", p);
        var byBrand = counts("select d.brand as k, count(*) as c " + base
                + " group by d.brand order by c desc limit 10", p);
        var byType = counts("select d.device_type as k, count(*) as c " + base
                + " group by d.device_type order by c desc", p);
        var byMonth = counts("select to_char(date_trunc('month', r.created_at), 'YYYY-MM') as k, count(*) as c "
                + base + " group by 1 order by 1", p);

        String reqBase = """
                from repair_requests r join devices d on d.id = r.device_id
                where r.created_at >= :from and r.created_at < :to
                  and (cast(:deviceType as varchar) is null or d.device_type = cast(:deviceType as varchar))
                """;
        long completed = jdbc.queryForObject("select count(*) " + reqBase + " and r.status = 'COMPLETED'", p, Long.class);
        Double avgHours = jdbc.queryForObject("select avg(extract(epoch from (r.completed_at - r.created_at)) / 3600.0) "
                + reqBase + " and r.status = 'COMPLETED'", p, Double.class);

        String apprBase = """
                from approvals a join estimates e on e.id = a.estimate_id
                join repair_requests r on r.id = e.request_id join devices d on d.id = r.device_id
                where r.created_at >= :from and r.created_at < :to
                  and (cast(:deviceType as varchar) is null or d.device_type = cast(:deviceType as varchar))
                """;
        Double approvalRate = jdbc.queryForObject(
                "select avg(case when a.decision = 'APPROVED' then 1.0 else 0.0 end) " + apprBase, p, Double.class);
        BigDecimal avgAmount = jdbc.queryForObject(
                "select round(avg(a.approved_amount), 2) " + apprBase + " and a.decision = 'APPROVED'", p, BigDecimal.class);

        List<PartUsage> topParts = jdbc.query("""
                select pt.sku, pt.name, sum(i.quantity) as q
                from estimate_items i
                join estimates e on e.id = i.estimate_id and e.status = 'APPROVED'
                join parts pt on pt.id = i.part_id
                join repair_requests r on r.id = e.request_id join devices d on d.id = r.device_id
                where r.created_at >= :from and r.created_at < :to
                  and (cast(:deviceType as varchar) is null or d.device_type = cast(:deviceType as varchar))
                group by pt.sku, pt.name order by q desc limit 5
                """, p, (rs, i) -> new PartUsage(rs.getString("sku"), rs.getString("name"), rs.getLong("q")));

        return new FailureAnalytics(total, completed, byCategory, byBrand, byType, byMonth,
                avgHours == null ? null : Math.round(avgHours * 10) / 10.0,
                approvalRate == null ? null : Math.round(approvalRate * 1000) / 10.0,
                avgAmount, topParts);
    }

    @Transactional(readOnly = true)
    public Dashboard dashboard() {
        Map<String, Long> byStatus = new LinkedHashMap<>();
        jdbc.query("select status, count(*) c from repair_requests group by status order by status",
                rs -> { byStatus.put(rs.getString("status"), rs.getLong("c")); });
        var p = new MapSqlParameterSource()
                .addValue("since", Timestamp.from(Instant.now().minus(30, ChronoUnit.DAYS)))
                .addValue("today", Timestamp.from(Instant.now().truncatedTo(ChronoUnit.DAYS)));
        long completed30 = jdbc.queryForObject(
                "select count(*) from repair_requests where status = 'COMPLETED' and completed_at >= :since", p, Long.class);
        long newToday = jdbc.queryForObject(
                "select count(*) from repair_requests where created_at >= :today", p, Long.class);
        long active = byStatus.entrySet().stream()
                .filter(e -> !List.of("COMPLETED", "CANCELLED", "CLOSED_UNREPAIRED").contains(e.getKey()))
                .mapToLong(Map.Entry::getValue).sum();
        return new Dashboard(byStatus, byStatus.getOrDefault("AWAITING_APPROVAL", 0L), active, completed30, newToday);
    }

    private List<CountItem> counts(String sql, MapSqlParameterSource p) {
        return jdbc.query(sql, p, (rs, i) -> new CountItem(rs.getString("k"), rs.getLong("c")));
    }
}
