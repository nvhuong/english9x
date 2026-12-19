package com.english9x.billing.plan;

import com.english9x.audit.api.AuditLog;
import com.english9x.billing.internal.BillingProblems;
import com.english9x.billing.plan.PlanDtos.PlanCourseRuleItem;
import com.english9x.billing.plan.PlanDtos.PlanCourseRuleView;
import com.english9x.billing.plan.PlanDtos.PlanRequest;
import com.english9x.billing.plan.PlanDtos.PlanView;
import com.english9x.billing.plan.PlanDtos.ReplacePlanRulesRequest;
import com.english9x.domain.billing.PlanCourseRule;
import com.english9x.domain.billing.PlanCourseRules;
import com.english9x.domain.billing.PlanKind;
import com.english9x.org.api.Authz;
import com.english9x.org.api.Role;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.UUID;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/** The price list and duration-to-course-quota rules. Reading is for everybody signed in; writing is a real SYS_ADMIN's, and audited. */
@Service
class PlanService {

    private static final UUID RULES_AUDIT_TARGET = UUID.fromString("00000000-0000-4000-8000-000000000099");

    private final PlanRepository repo;
    private final Authz authz;
    private final AuditLog audit;

    PlanService(PlanRepository repo, Authz authz, AuditLog audit) {
        this.repo = repo;
        this.authz = authz;
        this.audit = audit;
    }

    @Transactional(readOnly = true)
    List<PlanView> onSale() {
        return repo.listActive();
    }

    @Transactional(readOnly = true)
    List<PlanView> all() {
        authz.require(Role.SYS_ADMIN, Optional.empty());
        return repo.listAll();
    }

    @Transactional(readOnly = true)
    List<PlanCourseRuleView> rules() {
        return repo.listRules();
    }

    @Transactional(readOnly = true)
    List<PlanCourseRuleView> adminRules() {
        authz.require(Role.SYS_ADMIN, Optional.empty());
        return repo.listRules();
    }

    @Transactional(readOnly = true)
    PlanDtos.AiPricingView aiPricing() {
        return new PlanDtos.AiPricingView(repo.aiMonthlyPriceVnd());
    }

    @Transactional
    PlanDtos.AiPricingView updateAiPricing(PlanDtos.UpdateAiPricingRequest req) {
        authz.require(Role.SYS_ADMIN, Optional.empty());
        long previous = repo.aiMonthlyPriceVnd();
        long updated = repo.updateAiMonthlyPriceVnd(req.monthlyPriceVnd());
        Map<String, Object> d = new LinkedHashMap<>();
        d.put("previousMonthlyPriceVnd", previous);
        d.put("monthlyPriceVnd", updated);
        audit.record("ai-pricing.update", "ai-pricing-settings", RULES_AUDIT_TARGET, d);
        return new PlanDtos.AiPricingView(updated);
    }

    @Transactional
    List<PlanCourseRuleView> replaceRules(ReplacePlanRulesRequest req) {
        authz.require(Role.SYS_ADMIN, Optional.empty());
        List<PlanCourseRule> parsed = new ArrayList<>();
        for (int i = 0; i < req.rules().size(); i++) {
            PlanCourseRuleItem item = req.rules().get(i);
            try {
                parsed.add(new PlanCourseRule(
                        item.minMonths(),
                        item.maxMonths(),
                        Boolean.TRUE.equals(item.allCourses()),
                        Boolean.TRUE.equals(item.allCourses()) ? null : item.maxCourses()));
            } catch (IllegalArgumentException e) {
                throw BillingProblems.validation("rules[" + i + "]", "InvalidRule", e.getMessage());
            }
        }
        List<PlanCourseRule> sorted;
        try {
            sorted = PlanCourseRules.validateRuleSet(parsed);
        } catch (IllegalArgumentException e) {
            throw BillingProblems.validation("rules", "InvalidRuleSet", e.getMessage());
        }
        List<PlanCourseRuleView> saved = repo.replaceRules(sorted);
        Map<String, Object> detail = new LinkedHashMap<>();
        detail.put("tierCount", saved.size());
        detail.put("tiers", saved.stream().map(PlanService::ruleDetail).toList());
        audit.record("plan-rules.update", "plan-course-rules", RULES_AUDIT_TARGET, detail);
        return saved;
    }

    @Transactional
    PlanView create(PlanRequest r) {
        authz.require(Role.SYS_ADMIN, Optional.empty());
        ValidatedPlan vp = validatePlanRequest(r);
        PlanView created = repo.insert(r, vp.kind().name(), vp.allCourses(), vp.maxCourses());
        audit.record("plan.create", "plan", created.id(), detail(created));
        return created;
    }

    @Transactional
    PlanView update(UUID id, PlanRequest r) {
        authz.require(Role.SYS_ADMIN, Optional.empty());
        ValidatedPlan vp = validatePlanRequest(r);
        PlanView before = repo.find(id).orElseThrow(BillingProblems::notFound);
        PlanView after = repo.update(id, r, vp.kind().name(), vp.allCourses(), vp.maxCourses()).orElseThrow(BillingProblems::notFound);
        Map<String, Object> d = detail(after);
        d.put("previousPriceVnd", before.priceVnd());
        d.put("previousActive", before.active());
        audit.record("plan.update", "plan", id, d);
        return after;
    }

    private record ValidatedPlan(PlanKind kind, boolean allCourses, int maxCourses) {}

    private ValidatedPlan validatePlanRequest(PlanRequest r) {
        PlanKind kind;
        try {
            kind = PlanKind.fromNullable(r.kind());
        } catch (IllegalArgumentException e) {
            throw BillingProblems.validation("kind", "InvalidKind", "kind must be COURSE or AI");
        }
        boolean allCourses = Boolean.TRUE.equals(r.allCourses());
        int maxCourses = allCourses ? 0 : r.maxCourses();
        try {
            PlanCourseRules.validatePlan(repo.domainRules(), r.months(), kind, allCourses, maxCourses);
        } catch (IllegalArgumentException e) {
            throw BillingProblems.validation("maxCourses", "RuleLimitExceeded", e.getMessage());
        }
        return new ValidatedPlan(kind, allCourses, maxCourses);
    }

    private static Map<String, Object> detail(PlanView p) {
        Map<String, Object> d = new LinkedHashMap<>();
        d.put("name", p.name());
        d.put("priceVnd", p.priceVnd());
        d.put("months", p.months());
        d.put("maxCourses", p.maxCourses());
        d.put("kind", p.kind());
        d.put("allCourses", p.allCourses());
        d.put("active", p.active());
        return d;
    }

    private static Map<String, Object> ruleDetail(PlanCourseRuleView r) {
        Map<String, Object> d = new LinkedHashMap<>();
        d.put("minMonths", r.minMonths());
        d.put("maxMonths", r.maxMonths());
        d.put("allCourses", r.allCourses());
        d.put("maxCourses", r.maxCourses());
        return d;
    }
}
