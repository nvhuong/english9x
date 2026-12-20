package com.english9x.billing.payment;

import com.english9x.audit.api.AuditLog;
import com.english9x.billing.api.events.OrderConfirmed;
import com.english9x.billing.internal.BillingProblems;
import com.english9x.domain.billing.Codes;
import java.sql.Array;
import java.time.Clock;
import java.time.Instant;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.context.annotation.Profile;
import org.springframework.dao.DataAccessException;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RestController;

/**
 * Local / Demo VietQR instant sandbox payment webhook simulator.
 * Allows an authenticated learner in local demo mode to confirm their own PENDING_PAYMENT order
 * (Course plan or Dynamic 1..N-month AI subscription), immediately activating entitlements and
 * publishing {@link OrderConfirmed} so any AI_LOCKED Writing/Speaking attempts start grading automatically.
 */
@RestController
@Profile("e2e")
@ConditionalOnProperty(name = "e9x.demo.enabled", havingValue = "true")
class DemoOrderPaymentController {

    private final JdbcTemplate jdbc;
    private final AuditLog audit;
    private final ApplicationEventPublisher events;
    private final Clock clock;

    DemoOrderPaymentController(JdbcTemplate jdbc, AuditLog audit, ApplicationEventPublisher events, Clock clock) {
        this.jdbc = jdbc;
        this.audit = audit;
        this.events = events;
        this.clock = clock;
    }

    private record ConfirmedRow(UUID orderId, UUID userId, String planKind, List<UUID> courseIds) {}

    @PostMapping("/api/orders/{code}/demo-confirm")
    @Transactional
    Map<String, Object> demoConfirm(@PathVariable String code) {
        if (!Codes.isValidOrderCode(code)) {
            throw BillingProblems.notFound();
        }
        String bankRef = "VIETQR-SANDBOX-" + code;
        List<ConfirmedRow> rows;
        try {
            rows = jdbc.query(
                    "select order_id, user_id, plan_kind, course_ids from billing_demo_confirm_own_order(?, ?)",
                    (rs, i) -> {
                        List<UUID> cids = new ArrayList<>();
                        Array arr = rs.getArray("course_ids");
                        if (arr != null && arr.getArray() instanceof UUID[] uuids) {
                            cids.addAll(List.of(uuids));
                        }
                        return new ConfirmedRow(
                                rs.getObject("order_id", UUID.class),
                                rs.getObject("user_id", UUID.class),
                                rs.getString("plan_kind"),
                                List.copyOf(cids));
                    },
                    code,
                    bankRef);
        } catch (DataAccessException ex) {
            if (ex.getMessage() != null && ex.getMessage().contains("order_not_pending")) {
                throw BillingProblems.orderNotPending();
            }
            throw ex;
        }

        if (rows.isEmpty()) {
            throw BillingProblems.notFound();
        }
        ConfirmedRow r = rows.get(0);
        Instant now = clock.instant();
        Map<String, Object> detail = new LinkedHashMap<>();
        detail.put("orderCode", code);
        detail.put("planKind", r.planKind());
        detail.put("bankRef", bankRef);
        detail.put("sandbox", true);
        audit.record("order.confirm", "order", r.orderId(), detail);
        events.publishEvent(new OrderConfirmed(r.orderId(), r.userId(), r.courseIds(), now));
        return Map.of("code", code, "status", "CONFIRMED", "bankRef", bankRef);
    }
}
