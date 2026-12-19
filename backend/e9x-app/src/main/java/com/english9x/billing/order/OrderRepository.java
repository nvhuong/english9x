package com.english9x.billing.order;

import com.english9x.billing.order.OrderDtos.OrderCourse;
import com.english9x.domain.billing.AiSubscriptionPolicy;
import com.english9x.domain.billing.PlanCourseRule;
import com.english9x.domain.billing.PlanCourseRules;
import java.sql.Timestamp;
import java.time.Instant;
import java.util.ArrayList;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Optional;
import java.util.Set;
import java.util.UUID;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Repository;

/** Every statement runs under the caller's Row-Level Security. Reads add {@code user_id = ?} as well: a SYS_ADMIN also sees every order, but not here. */
@Repository
class OrderRepository {

    record PlanRow(UUID id, long priceVnd, int months, int maxCourses, String kind, boolean allCourses, boolean active) {}

    record OrderRow(UUID id, String code, String status, long amountVnd, UUID planId, UUID licenseId, String planKind, boolean allCourses, int planMonths, Instant createdAt, String rejectReason) {}

    record ActiveServedCourse(UUID courseId, String code, String title, String examCode, Instant validUntil) {}

    private final JdbcTemplate jdbc;

    OrderRepository(JdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    Optional<PlanRow> findPlan(UUID id) {
        return jdbc.query("select id, price_vnd, months, max_courses, kind, all_courses, active from plans where id = ?",
                (rs, i) -> new PlanRow(
                        rs.getObject("id", UUID.class),
                        rs.getLong("price_vnd"),
                        rs.getInt("months"),
                        rs.getInt("max_courses"),
                        rs.getString("kind"),
                        rs.getBoolean("all_courses"),
                        rs.getBoolean("active")),
                id).stream().findFirst();
    }

    long aiMonthlyPriceVnd() {
        return jdbc.query("select monthly_price_vnd from ai_pricing_settings limit 1", (rs, i) -> rs.getLong(1))
                .stream()
                .findFirst()
                .orElse(AiSubscriptionPolicy.DEFAULT_MONTHLY_PRICE_VND);
    }

    List<ActiveServedCourse> activeServedCourses(UUID userId, Instant now) {
        Timestamp ts = Timestamp.from(now);
        return jdbc.query("""
                select e.course_id,
                       coalesce(btrim(c.code), 'COURSE') as code,
                       c.title,
                       c.exam_code,
                       max(e.valid_until) as max_until
                  from entitlements e
                  left join courses c on c.id = e.course_id
                 where e.user_id = ?
                   and e.valid_from <= ?
                   and ? < e.valid_until
                 group by e.course_id, c.code, c.title, c.exam_code
                 order by max_until desc, code asc
                """,
                (rs, i) -> new ActiveServedCourse(
                        rs.getObject("course_id", UUID.class),
                        rs.getString("code"),
                        rs.getString("title"),
                        rs.getString("exam_code"),
                        rs.getTimestamp("max_until").toInstant()),
                userId, ts, ts);
    }

    List<PlanCourseRule> domainRules() {
        List<PlanCourseRule> rows = jdbc.query(
                "select min_months, max_months, all_courses, max_courses from plan_course_rules order by min_months",
                (rs, i) -> new PlanCourseRule(
                        rs.getInt("min_months"),
                        (Integer) rs.getObject("max_months"),
                        rs.getBoolean("all_courses"),
                        (Integer) rs.getObject("max_courses")));
        return rows.isEmpty() ? PlanCourseRules.DEFAULT_RULES : rows;
    }

    boolean hasActiveAllCoursesOrder(UUID userId, Instant now) {
        Timestamp ts = Timestamp.from(now);
        return Boolean.TRUE.equals(jdbc.queryForObject("""
                select exists (
                  select 1 from orders o
                   where o.user_id = ?
                     and o.status = 'CONFIRMED'
                     and o.plan_kind = 'COURSE'
                     and o.all_courses = true
                     and exists (
                       select 1 from entitlements e
                        where e.source_order_id = o.id
                          and e.user_id = o.user_id
                          and e.valid_from <= ? and ? < e.valid_until
                     )
                )
                """, Boolean.class, userId, ts, ts));
    }

    List<Integer> activeConfirmedCoursePlanMonths(UUID userId, Instant now) {
        Timestamp ts = Timestamp.from(now);
        return jdbc.queryForList("""
                select distinct o.plan_months
                  from orders o
                 where o.user_id = ?
                   and o.status = 'CONFIRMED'
                   and o.plan_kind = 'COURSE'
                   and exists (
                     select 1 from entitlements e
                      where e.source_order_id = o.id
                        and e.user_id = o.user_id
                        and e.valid_from <= ? and ? < e.valid_until
                   )
                """, Integer.class, userId, ts, ts);
    }

    Set<String> activePersonalCourseIds(UUID userId, Instant now) {
        Timestamp ts = Timestamp.from(now);
        return new LinkedHashSet<>(jdbc.queryForList("""
                select distinct e.course_id::text
                  from entitlements e
                 where e.user_id = ?
                   and e.source_order_id is not null
                   and e.valid_from <= ? and ? < e.valid_until
                """, String.class, userId, ts, ts));
    }

    /** All currently PUBLISHED English9x courses (for 12+ month allCourses packages). */
    List<OrderCourse> allOrderableCourses() {
        return jdbc.query(
                "select id, code, title, exam_code from courses where owner_org_id is null and status = 'PUBLISHED' order by code",
                (rs, i) -> new OrderCourse(
                        rs.getObject("id", UUID.class),
                        rs.getString("code").strip(),
                        rs.getString("title"),
                        rs.getString("exam_code")));
    }

    /** The courses among {@code ids} an order may select: English9x's own (no owner organisation) and PUBLISHED. In the order of {@code ids}. */
    List<OrderCourse> orderableCourses(List<UUID> ids) {
        if (ids == null || ids.isEmpty()) {
            return List.of();
        }
        String marks = String.join(",", java.util.Collections.nCopies(ids.size(), "?"));
        List<OrderCourse> found = jdbc.query("select id, code, title, exam_code from courses where id in (" + marks + ") and owner_org_id is null and status = 'PUBLISHED'",
                (rs, i) -> new OrderCourse(
                        rs.getObject("id", UUID.class),
                        rs.getString("code").strip(),
                        rs.getString("title"),
                        rs.getString("exam_code")),
                ids.toArray());
        List<OrderCourse> ordered = new ArrayList<>();
        for (UUID id : ids) {
            found.stream().filter(c -> c.id().equals(id)).findFirst().ifPresent(ordered::add);
        }
        return ordered;
    }

    /** Inserts the order unless the code is taken; false = taken (try another). {@code planId} is null for dynamic AI monthly subscriptions. */
    boolean insertOrder(UUID id, String code, UUID userId, UUID planId, String planKind, boolean allCourses, int planMonths, long amountVnd, Instant createdAt) {
        return jdbc.update("insert into orders(id, code, user_id, plan_id, plan_kind, all_courses, plan_months, amount_vnd, created_at) values (?, ?, ?, ?, ?, ?, ?, ?, ?) on conflict do nothing",
                id, code, userId, planId, planKind, allCourses, planMonths, amountVnd, Timestamp.from(createdAt)) == 1;
    }

    /** Like {@link #insertOrder} for the order of an organisation licence (no plan): the payer is an ORG_ADMIN, the SYS_ADMIN files it. False = code taken. */
    boolean insertLicenseOrder(UUID id, String code, UUID payerId, UUID licenseId, int months, long amountVnd, Instant createdAt) {
        return jdbc.update("insert into orders(id, code, user_id, license_id, plan_months, amount_vnd, created_at) values (?, ?, ?, ?, ?, ?, ?) on conflict (code) do nothing",
                id, code, payerId, licenseId, months, amountVnd, Timestamp.from(createdAt)) == 1;
    }

    void insertItem(UUID orderId, UUID userId, OrderCourse course) {
        jdbc.update("insert into order_items(order_id, user_id, course_id, course_code) values (?, ?, ?, ?)", orderId, userId, course.id(), course.code());
    }

    List<OrderRow> mine(UUID userId) {
        return jdbc.query("select id, code, status, amount_vnd, plan_id, license_id, plan_kind, all_courses, plan_months, created_at, reject_reason from orders where user_id = ? order by created_at desc, id",
                (rs, i) -> row(rs), userId);
    }

    Optional<OrderRow> mine(UUID userId, String code) {
        return jdbc.query("select id, code, status, amount_vnd, plan_id, license_id, plan_kind, all_courses, plan_months, created_at, reject_reason from orders where user_id = ? and code = ?",
                (rs, i) -> row(rs), userId, code).stream().findFirst();
    }

    List<OrderCourse> itemsOf(UUID orderId, UUID userId) {
        return jdbc.query("""
                select oi.course_id,
                       oi.course_code,
                       c.title,
                       c.exam_code
                  from order_items oi
                  left join courses c on c.id = oi.course_id
                 where oi.order_id = ? and oi.user_id = ?
                 order by oi.course_code
                """,
                (rs, i) -> new OrderCourse(
                        rs.getObject("course_id", UUID.class),
                        rs.getString("course_code").strip(),
                        rs.getString("title"),
                        rs.getString("exam_code")),
                orderId, userId);
    }

    private static OrderRow row(java.sql.ResultSet rs) throws java.sql.SQLException {
        return new OrderRow(rs.getObject("id", UUID.class), rs.getString("code").strip(), rs.getString("status"), rs.getLong("amount_vnd"),
                rs.getObject("plan_id", UUID.class), rs.getObject("license_id", UUID.class), rs.getString("plan_kind"),
                rs.getBoolean("all_courses"), rs.getInt("plan_months"),
                rs.getTimestamp("created_at").toInstant(), rs.getString("reject_reason"));
    }
}
