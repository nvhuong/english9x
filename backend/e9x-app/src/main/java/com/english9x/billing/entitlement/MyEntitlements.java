package com.english9x.billing.entitlement;

import com.english9x.domain.billing.AiSubscriptionPolicy;
import com.english9x.org.api.CurrentContextHolder;
import io.swagger.v3.oas.annotations.media.Schema;
import java.sql.Timestamp;
import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.time.ZoneId;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

/** The caller's own course entitlements, active courses served by AI, and dynamic AI monthly subscription eligibility. */
@RestController
class MyEntitlements {

    private static final ZoneId PLAN_ZONE = ZoneId.of("Asia/Ho_Chi_Minh");

    @Schema(name = "EntitlementView")
    record EntitlementView(
            @Schema(requiredMode = Schema.RequiredMode.REQUIRED) UUID id,
            @Schema(requiredMode = Schema.RequiredMode.REQUIRED) UUID courseId,
            @Schema(nullable = true, description = "Null when the course is no longer visible to the caller") String courseCode,
            @Schema(nullable = true) String courseTitle,
            @Schema(nullable = true) String examCode,
            @Schema(requiredMode = Schema.RequiredMode.REQUIRED) Instant validFrom,
            @Schema(requiredMode = Schema.RequiredMode.REQUIRED) Instant validUntil,
            @Schema(requiredMode = Schema.RequiredMode.REQUIRED, description = "Valid right now: new lessons and attempts can be opened") boolean active,
            @Schema(requiredMode = Schema.RequiredMode.REQUIRED) long daysLeft,
            @Schema(requiredMode = Schema.RequiredMode.REQUIRED) int remainingMonths,
            @Schema(requiredMode = Schema.RequiredMode.REQUIRED, description = "ORDER (a paid plan) or SEAT (an organisation's licence)") String source) {}

    @Schema(name = "ServedCourseView")
    record ServedCourseView(
            @Schema(requiredMode = Schema.RequiredMode.REQUIRED) UUID courseId,
            @Schema(requiredMode = Schema.RequiredMode.REQUIRED) String courseCode,
            @Schema(requiredMode = Schema.RequiredMode.REQUIRED) String courseTitle,
            @Schema(requiredMode = Schema.RequiredMode.REQUIRED) String examCode,
            @Schema(requiredMode = Schema.RequiredMode.REQUIRED) Instant validFrom,
            @Schema(requiredMode = Schema.RequiredMode.REQUIRED) Instant validUntil,
            @Schema(requiredMode = Schema.RequiredMode.REQUIRED) long daysLeft,
            @Schema(requiredMode = Schema.RequiredMode.REQUIRED) int remainingMonths,
            @Schema(requiredMode = Schema.RequiredMode.REQUIRED, description = "True when this course determines the user's longest remaining study window") boolean longest) {}

    @Schema(name = "AiEntitlementView")
    record AiEntitlementView(
            @Schema(requiredMode = Schema.RequiredMode.REQUIRED, description = "True when the user holds an active AI package right now (applies across ALL courses of the user)") boolean active,
            @Schema(nullable = true) Instant validFrom,
            @Schema(nullable = true) Instant validUntil,
            @Schema(requiredMode = Schema.RequiredMode.REQUIRED) long daysLeft,
            @Schema(requiredMode = Schema.RequiredMode.REQUIRED) int totalPurchases,
            @Schema(requiredMode = Schema.RequiredMode.REQUIRED, description = "Monthly unit price in VND (default 100,000 VND / month)") long monthlyPriceVnd,
            @Schema(requiredMode = Schema.RequiredMode.REQUIRED, description = "Maximum AI months selectable (1..maxSubscribableMonths) based on longest remaining active course") int maxSubscribableMonths,
            @Schema(nullable = true) Instant longestCourseValidUntil,
            @Schema(nullable = true) String longestCourseCode,
            @Schema(nullable = true) String longestCourseTitle,
            @Schema(requiredMode = Schema.RequiredMode.REQUIRED, description = "All currently active courses of the user served by AI") List<ServedCourseView> servedCourses) {}

    private final JdbcTemplate jdbc;
    private final Clock clock;

    MyEntitlements(JdbcTemplate jdbc, Clock clock) {
        this.jdbc = jdbc;
        this.clock = clock;
    }

    @GetMapping("/api/me/entitlements")
    @Transactional(readOnly = true)
    List<EntitlementView> mine() {
        UUID user = CurrentContextHolder.current().orElseThrow(() -> new AccessDeniedException("no user")).userId();
        Instant now = clock.instant();
        return jdbc.query("""
                select e.id, e.course_id, c.code, c.title, c.exam_code, e.valid_from, e.valid_until, e.source_order_id
                  from entitlements e left join courses c on c.id = e.course_id
                 where e.user_id = ? order by e.valid_until desc, e.id
                """, (rs, i) -> {
            Instant from = rs.getTimestamp("valid_from").toInstant();
            Instant until = rs.getTimestamp("valid_until").toInstant();
            String code = rs.getString("code");
            boolean active = !now.isBefore(from) && now.isBefore(until);
            long dLeft = active ? Math.max(1, (long) Math.ceil(Duration.between(now, until).toSeconds() / 86400.0)) : 0;
            int remMonths = active ? AiSubscriptionPolicy.remainingMonthsCeiling(now, until, PLAN_ZONE) : 0;
            return new EntitlementView(
                    rs.getObject("id", UUID.class),
                    rs.getObject("course_id", UUID.class),
                    code == null ? null : code.strip(),
                    rs.getString("title"),
                    rs.getString("exam_code"),
                    from,
                    until,
                    active,
                    dLeft,
                    remMonths,
                    rs.getObject("source_order_id") != null ? "ORDER" : "SEAT");
        }, user);
    }

    @GetMapping("/api/me/ai-entitlement")
    @Transactional(readOnly = true)
    AiEntitlementView myAi() {
        UUID user = CurrentContextHolder.current().orElseThrow(() -> new AccessDeniedException("no user")).userId();
        Instant now = clock.instant();
        Timestamp ts = Timestamp.from(now);

        long monthlyPriceVnd = jdbc.query(
                        "select monthly_price_vnd from ai_pricing_settings limit 1",
                        (rs, i) -> rs.getLong(1))
                .stream()
                .findFirst()
                .orElse(AiSubscriptionPolicy.DEFAULT_MONTHLY_PRICE_VND);

        record ActiveCourseRow(UUID courseId, String code, String title, String examCode, Instant minFrom, Instant maxUntil, int remMonths, long daysLeft) {}
        List<ActiveCourseRow> rawCourses = jdbc.query("""
                select e.course_id,
                       coalesce(btrim(c.code), 'COURSE') as code,
                       coalesce(c.title, btrim(c.code), 'Khoá học English9x') as title,
                       coalesce(c.exam_code, 'IELTS') as exam_code,
                       min(e.valid_from) as min_from,
                       max(e.valid_until) as max_until
                  from entitlements e
                  left join courses c on c.id = e.course_id
                 where e.user_id = ?
                   and e.valid_from <= ?
                   and ? < e.valid_until
                 group by e.course_id, c.code, c.title, c.exam_code
                 order by max_until desc, code asc
                """, (rs, i) -> {
            Instant from = rs.getTimestamp("min_from").toInstant();
            Instant until = rs.getTimestamp("max_until").toInstant();
            int remMonths = AiSubscriptionPolicy.remainingMonthsCeiling(now, until, PLAN_ZONE);
            long dLeft = Math.max(1, (long) Math.ceil(Duration.between(now, until).toSeconds() / 86400.0));
            return new ActiveCourseRow(
                    rs.getObject("course_id", UUID.class),
                    rs.getString("code"),
                    rs.getString("title"),
                    rs.getString("exam_code"),
                    from,
                    until,
                    remMonths,
                    dLeft);
        }, user, ts, ts);

        int maxSubscribableMonths = rawCourses.stream().mapToInt(ActiveCourseRow::remMonths).max().orElse(0);
        Instant longestUntil = rawCourses.isEmpty() ? null : rawCourses.get(0).maxUntil();
        String longestCode = rawCourses.isEmpty() ? null : rawCourses.get(0).code();
        String longestTitle = rawCourses.isEmpty() ? null : rawCourses.get(0).title();

        List<ServedCourseView> servedCourses = new ArrayList<>();
        for (ActiveCourseRow c : rawCourses) {
            servedCourses.add(new ServedCourseView(
                    c.courseId(),
                    c.code(),
                    c.title(),
                    c.examCode(),
                    c.minFrom(),
                    c.maxUntil(),
                    c.daysLeft(),
                    c.remMonths(),
                    maxSubscribableMonths > 0 && c.remMonths() == maxSubscribableMonths));
        }

        record AiRow(Instant from, Instant until) {}
        List<AiRow> rows = jdbc.query(
                "select valid_from, valid_until from ai_entitlements where user_id = ? order by valid_until desc, created_at desc",
                (rs, i) -> new AiRow(rs.getTimestamp("valid_from").toInstant(), rs.getTimestamp("valid_until").toInstant()),
                user);
        if (rows.isEmpty()) {
            return new AiEntitlementView(
                    false, null, null, 0, 0,
                    monthlyPriceVnd, maxSubscribableMonths, longestUntil, longestCode, longestTitle, servedCourses);
        }
        List<AiRow> live = rows.stream().filter(r -> !now.isBefore(r.from()) && now.isBefore(r.until())).toList();
        if (!live.isEmpty()) {
            Instant from = live.stream().map(AiRow::from).min(Instant::compareTo).orElseThrow();
            Instant until = live.stream().map(AiRow::until).max(Instant::compareTo).orElseThrow();
            long daysLeft = Math.max(1, (long) Math.ceil(Duration.between(now, until).toSeconds() / 86400.0));
            return new AiEntitlementView(
                    true, from, until, daysLeft, rows.size(),
                    monthlyPriceVnd, maxSubscribableMonths, longestUntil, longestCode, longestTitle, servedCourses);
        }
        AiRow latest = rows.get(0);
        return new AiEntitlementView(
                false, latest.from(), latest.until(), 0, rows.size(),
                monthlyPriceVnd, maxSubscribableMonths, longestUntil, longestCode, longestTitle, servedCourses);
    }
}
