package com.english9x.billing.plan;

import com.english9x.billing.plan.PlanDtos.PlanCourseRuleView;
import com.english9x.billing.plan.PlanDtos.PlanRequest;
import com.english9x.billing.plan.PlanDtos.PlanView;
import com.english9x.domain.billing.PlanCourseRule;
import com.english9x.domain.billing.PlanCourseRules;
import java.sql.Types;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.core.RowMapper;
import org.springframework.stereotype.Repository;

/** Every statement runs under the caller's Row-Level Security: a learner sees active plans and live course rules; only a real SYS_ADMIN writes. */
@Repository
class PlanRepository {

    private static final RowMapper<PlanView> MAP = (rs, i) -> new PlanView(
            rs.getObject("id", UUID.class),
            rs.getString("name"),
            rs.getLong("price_vnd"),
            rs.getInt("months"),
            rs.getInt("max_courses"),
            rs.getString("kind"),
            rs.getBoolean("all_courses"),
            rs.getBoolean("active"));

    private static final RowMapper<PlanCourseRuleView> RULE_MAP = (rs, i) -> new PlanCourseRuleView(
            rs.getObject("id", UUID.class),
            rs.getInt("min_months"),
            (Integer) rs.getObject("max_months"),
            rs.getBoolean("all_courses"),
            (Integer) rs.getObject("max_courses"));

    private static final String COLUMNS = "id, name, price_vnd, months, max_courses, kind, all_courses, active";

    private final JdbcTemplate jdbc;

    PlanRepository(JdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    List<PlanView> listActive() {
        return jdbc.query("select " + COLUMNS + " from plans where active order by kind, price_vnd, name, id", MAP);
    }

    List<PlanView> listAll() {
        return jdbc.query("select " + COLUMNS + " from plans order by active desc, kind, price_vnd, name, id", MAP);
    }

    Optional<PlanView> find(UUID id) {
        return jdbc.query("select " + COLUMNS + " from plans where id = ?", MAP, id).stream().findFirst();
    }

    PlanView insert(PlanRequest r, String kind, boolean allCourses, int maxCourses) {
        UUID id = UUID.randomUUID();
        jdbc.update("insert into plans(id, name, price_vnd, months, max_courses, kind, all_courses, active) values (?, ?, ?, ?, ?, ?, ?, ?)",
                id, r.name().strip(), r.priceVnd(), r.months(), maxCourses, kind, allCourses, r.active());
        return find(id).orElseThrow();
    }

    Optional<PlanView> update(UUID id, PlanRequest r, String kind, boolean allCourses, int maxCourses) {
        int n = jdbc.update("update plans set name = ?, price_vnd = ?, months = ?, max_courses = ?, kind = ?, all_courses = ?, active = ?, updated_at = now() where id = ?",
                r.name().strip(), r.priceVnd(), r.months(), maxCourses, kind, allCourses, r.active(), id);
        return n == 0 ? Optional.empty() : find(id);
    }

    List<PlanCourseRuleView> listRules() {
        return jdbc.query("select id, min_months, max_months, all_courses, max_courses from plan_course_rules order by min_months", RULE_MAP);
    }

    List<PlanCourseRule> domainRules() {
        List<PlanCourseRule> rows = listRules().stream()
                .map(v -> new PlanCourseRule(v.minMonths(), v.maxMonths(), v.allCourses(), v.maxCourses()))
                .toList();
        return rows.isEmpty() ? PlanCourseRules.DEFAULT_RULES : rows;
    }

    List<PlanCourseRuleView> replaceRules(List<PlanCourseRule> sorted) {
        jdbc.update("delete from plan_course_rules");
        for (PlanCourseRule r : sorted) {
            jdbc.update(
                    "insert into plan_course_rules(id, min_months, max_months, all_courses, max_courses, updated_at) values (?, ?, ?, ?, ?, now())",
                    ps -> {
                        ps.setObject(1, UUID.randomUUID());
                        ps.setInt(2, r.minMonths());
                        if (r.maxMonths() == null) {
                            ps.setNull(3, Types.INTEGER);
                        } else {
                            ps.setInt(3, r.maxMonths());
                        }
                        ps.setBoolean(4, r.allCourses());
                        if (r.maxCourses() == null) {
                            ps.setNull(5, Types.INTEGER);
                        } else {
                            ps.setInt(5, r.maxCourses());
                        }
                    });
        }
        return listRules();
    }

    long aiMonthlyPriceVnd() {
        return jdbc.query("select monthly_price_vnd from ai_pricing_settings limit 1", (rs, i) -> rs.getLong(1))
                .stream()
                .findFirst()
                .orElse(com.english9x.domain.billing.AiSubscriptionPolicy.DEFAULT_MONTHLY_PRICE_VND);
    }

    long updateAiMonthlyPriceVnd(long monthlyPriceVnd) {
        jdbc.update("""
                insert into ai_pricing_settings (singleton, monthly_price_vnd, updated_at)
                values (true, ?, now())
                on conflict (singleton) do update set monthly_price_vnd = excluded.monthly_price_vnd, updated_at = now()
                """, monthlyPriceVnd);
        return aiMonthlyPriceVnd();
    }
}
