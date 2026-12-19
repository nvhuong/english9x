package com.english9x.billing.order;

import com.english9x.audit.api.AuditLog;
import com.english9x.billing.api.events.OrderPlaced;
import com.english9x.billing.internal.BillingProblems;
import com.english9x.billing.internal.BillingProperties;
import com.english9x.billing.order.OrderDtos.CreateOrderRequest;
import com.english9x.billing.order.OrderDtos.OrderCourse;
import com.english9x.billing.order.OrderDtos.OrderCreated;
import com.english9x.billing.order.OrderDtos.OrderView;
import com.english9x.billing.order.OrderRepository.ActiveServedCourse;
import com.english9x.billing.order.OrderRepository.OrderRow;
import com.english9x.billing.order.OrderRepository.PlanRow;
import com.english9x.billing.payment.PaymentInstructions;
import com.english9x.billing.payment.PaymentInstructions.PayTo;
import com.english9x.billing.payment.QrImages;
import com.english9x.domain.billing.AiSubscriptionPolicy;
import com.english9x.domain.billing.Codes;
import com.english9x.domain.billing.Plan;
import com.english9x.domain.billing.PlanCourseRules;
import com.english9x.domain.billing.PlanKind;
import com.english9x.domain.billing.PlanSelection;
import com.english9x.domain.billing.TransferNote;
import com.english9x.identity.api.UserDirectory;
import com.english9x.org.api.CurrentContextHolder;
import java.time.Clock;
import java.time.Instant;
import java.time.ZoneId;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.UUID;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * Placing and reading orders (spec section 11):
 *  - COURSE orders enforce the live duration-to-simultaneous-courses rule configured by SYS_ADMIN.
 *  - AI orders let the learner subscribe for {@code 1 .. maxRemainingCourseMonths} months at {@code monthlyPriceVnd} (default 100k/month),
 *    snapshotting all currently active courses of the user into {@code order_items} so every receipt shows which courses AI serves.
 */
@Service
class OrderService {

    private static final int CODE_ATTEMPTS = 20;
    private static final ZoneId PLAN_ZONE = ZoneId.of("Asia/Ho_Chi_Minh");

    private final OrderRepository repo;
    private final UserDirectory users;
    private final AuditLog audit;
    private final OrderCodes codes;
    private final BillingProperties props;
    private final Clock clock;
    private final PaymentInstructions payment;
    private final ApplicationEventPublisher events;

    OrderService(OrderRepository repo, UserDirectory users, AuditLog audit, OrderCodes codes, BillingProperties props, Clock clock,
            PaymentInstructions payment, ApplicationEventPublisher events) {
        this.repo = repo;
        this.users = users;
        this.audit = audit;
        this.codes = codes;
        this.props = props;
        this.clock = clock;
        this.payment = payment;
        this.events = events;
    }

    private static UUID actingUser() {
        return CurrentContextHolder.current().orElseThrow(() -> new AccessDeniedException("no user")).userId();
    }

    @Transactional
    OrderCreated create(CreateOrderRequest req) {
        UUID user = actingUser();
        users.requireVerified(user);
        Instant now = clock.instant();
        List<UUID> requestedCourseIds = req.courseIds() == null ? List.of() : req.courseIds();

        // Determine whether this is a dynamic/user-scoped AI subscription or a Course plan order
        PlanRow plan = null;
        PlanKind kind;
        if (req.planId() != null) {
            plan = repo.findPlan(req.planId()).filter(PlanRow::active).orElseThrow(BillingProblems::planNotAvailable);
            kind = PlanKind.fromNullable(plan.kind());
        } else if (req.aiMonths() != null) {
            kind = PlanKind.AI;
        } else {
            throw BillingProblems.validation("planId", "NotNull", "planId or aiMonths is required");
        }

        UUID lockedPlanId;
        boolean lockedAllCourses;
        int lockedMonths;
        long lockedAmountVnd;
        List<OrderCourse> courses;

        if (kind == PlanKind.AI) {
            if (!requestedCourseIds.isEmpty()) {
                throw BillingProblems.validation("courseIds", "InvalidSelection", "AI package attaches to user account and takes no manual courseIds");
            }
            List<ActiveServedCourse> activeServed = repo.activeServedCourses(user, now);
            int maxAllowedMonths = AiSubscriptionPolicy.maxAllowedMonths(
                    now,
                    activeServed.stream().map(ActiveServedCourse::validUntil).toList(),
                    PLAN_ZONE);
            if (maxAllowedMonths <= 0) {
                throw BillingProblems.noActiveCourseForAi("Bạn cần có ít nhất 1 khoá học đang còn hạn để đăng ký Gói AI.");
            }
            int requestedMonths = req.aiMonths() != null
                    ? req.aiMonths()
                    : (plan != null ? Math.min(plan.months(), maxAllowedMonths) : 1);
            try {
                AiSubscriptionPolicy.validateMonths(requestedMonths, maxAllowedMonths);
            } catch (IllegalArgumentException e) {
                throw BillingProblems.aiMonthsExceedCourseRemaining(
                        "Thời hạn Gói AI tối đa theo khoá học còn lại dài nhất của bạn là " + maxAllowedMonths + " tháng.");
            }
            long monthlyPrice = repo.aiMonthlyPriceVnd();
            lockedPlanId = plan != null ? plan.id() : null;
            lockedAllCourses = false;
            lockedMonths = requestedMonths;
            lockedAmountVnd = AiSubscriptionPolicy.computeAmountVnd(requestedMonths, monthlyPrice);
            courses = activeServed.stream()
                    .map(c -> new OrderCourse(c.courseId(), c.code(), c.title(), c.examCode()))
                    .toList();
        } else {
            Plan domainPlan = new Plan(plan.id().toString(), plan.priceVnd(), plan.months(), plan.maxCourses(), kind, plan.allCourses());
            List<String> requestedStrings = requestedCourseIds.stream().map(UUID::toString).toList();
            try {
                PlanSelection.validate(domainPlan, requestedStrings);
            } catch (IllegalArgumentException e) {
                throw BillingProblems.validation("courseIds", "InvalidSelection", e.getMessage());
            }
            if (plan.allCourses()) {
                courses = repo.allOrderableCourses();
            } else {
                courses = repo.orderableCourses(requestedCourseIds);
                if (courses.size() != requestedCourseIds.size()) {
                    throw BillingProblems.validation("courseIds", "CourseNotAvailable", "every course must be a published English9x course");
                }
                if (!repo.hasActiveAllCoursesOrder(user, now)) {
                    try {
                        PlanCourseRules.validateSimultaneousCourses(
                                repo.domainRules(),
                                domainPlan,
                                repo.activeConfirmedCoursePlanMonths(user, now),
                                repo.activePersonalCourseIds(user, now),
                                requestedStrings);
                    } catch (IllegalArgumentException e) {
                        throw BillingProblems.simultaneousCoursesExceeded(e.getMessage());
                    }
                }
            }
            lockedPlanId = plan.id();
            lockedAllCourses = plan.allCourses();
            lockedMonths = plan.months();
            lockedAmountVnd = plan.priceVnd();
        }

        UUID orderId = UUID.randomUUID();
        String code = null;
        for (int attempt = 0; attempt < CODE_ATTEMPTS && code == null; attempt++) {
            String candidate = codes.next();
            if (!Codes.isValidOrderCode(candidate)) {
                throw new IllegalStateException("order code generator produced an invalid code");
            }
            if (repo.insertOrder(orderId, candidate, user, lockedPlanId, kind.name(), lockedAllCourses, lockedMonths, lockedAmountVnd, now)) {
                code = candidate;
            }
        }
        if (code == null) {
            throw new IllegalStateException("could not find a free order code in " + CODE_ATTEMPTS + " tries");
        }
        for (OrderCourse c : courses) {
            repo.insertItem(orderId, user, c);
        }
        Map<String, Object> detail = new LinkedHashMap<>();
        if (lockedPlanId != null) {
            detail.put("planId", lockedPlanId.toString());
        }
        detail.put("planKind", kind.name());
        detail.put("planMonths", lockedMonths);
        detail.put("allCourses", lockedAllCourses);
        detail.put("orderCode", code);
        detail.put("amountVnd", lockedAmountVnd);
        detail.put("courses", courses.size());
        audit.record("order.create", "order", orderId, detail);
        final String orderCode = code;
        events.publishEvent(new OrderPlaced(orderId, orderCode, user, lockedAmountVnd));
        String note = transferNote(orderCode, kind.name(), lockedAllCourses, courses);
        Optional<PayTo> to = payment.payTo();
        return new OrderCreated(orderCode, lockedAmountVnd, note, to.map(t -> payment.qrPayload(t, lockedAmountVnd, note)).orElse(null),
                to.map(t -> qrUrl(orderCode)).orElse(null), to.orElse(null));
    }

    @Transactional(readOnly = true)
    List<OrderView> mine() {
        UUID user = actingUser();
        return repo.mine(user).stream().map(o -> view(o, repo.itemsOf(o.id(), user))).toList();
    }

    @Transactional(readOnly = true)
    OrderView mine(String code) {
        UUID user = actingUser();
        if (!Codes.isValidOrderCode(code)) {
            throw BillingProblems.notFound();
        }
        OrderRow o = repo.mine(user, code).orElseThrow(BillingProblems::notFound);
        return view(o, repo.itemsOf(o.id(), user));
    }

    @Transactional(readOnly = true)
    byte[] qrPng(String code) {
        OrderView o = mine(code);
        if (!"PENDING_PAYMENT".equals(o.status()) || o.qrPayload() == null) {
            throw BillingProblems.notFound();
        }
        return QrImages.png(o.qrPayload());
    }

    private static String qrUrl(String code) {
        return "/api/orders/" + code + "/qr.png";
    }

    private OrderView view(OrderRow o, List<OrderCourse> courses) {
        String note = transferNote(o.code(), o.planKind(), o.allCourses(), courses);
        Optional<PayTo> to = "PENDING_PAYMENT".equals(o.status()) ? payment.payTo() : Optional.empty();
        return new OrderView(o.code(), o.status(), o.amountVnd(), o.planId(), o.licenseId(), o.planKind(), o.allCourses(), o.planMonths(), o.createdAt(), note, courses,
                o.rejectReason(), to.map(t -> payment.qrPayload(t, o.amountVnd(), note)).orElse(null), to.map(t -> qrUrl(o.code())).orElse(null), to.orElse(null));
    }

    private String transferNote(String code, String planKind, boolean allCourses, List<OrderCourse> courses) {
        List<String> tags;
        if ("AI".equals(planKind)) {
            tags = List.of("AIPRO");
        } else if (allCourses) {
            tags = List.of("ALL");
        } else {
            tags = courses.stream().map(OrderCourse::code).sorted().toList();
        }
        return TransferNote.build(code, tags, props.transferNoteMaxLength());
    }
}
