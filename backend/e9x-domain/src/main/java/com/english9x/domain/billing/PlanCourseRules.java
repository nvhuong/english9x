package com.english9x.domain.billing;

import java.util.ArrayList;
import java.util.Comparator;
import java.util.HashSet;
import java.util.List;
import java.util.Optional;
import java.util.Set;

/**
 * Pure domain evaluator for configurable duration-to-course-quota rules:
 *  - Default policy: 1..3 months -> max 3 courses; 4..6 months -> max 5 simultaneous courses; 12+ months -> all courses.
 *  - SYS_ADMIN may reconfigure the tiers at runtime; rules are validated for non-overlapping ordered month ranges.
 */
public final class PlanCourseRules {

    public static final List<PlanCourseRule> DEFAULT_RULES = List.of(
            new PlanCourseRule(1, 3, false, 3),
            new PlanCourseRule(4, 6, false, 5),
            new PlanCourseRule(12, null, true, null));

    private PlanCourseRules() {}

    public static List<PlanCourseRule> validateRuleSet(List<PlanCourseRule> raw) {
        if (raw == null || raw.isEmpty()) {
            throw new IllegalArgumentException("at least one plan course rule is required");
        }
        List<PlanCourseRule> sorted = new ArrayList<>(raw);
        sorted.sort(Comparator.comparingInt(PlanCourseRule::minMonths));
        for (int i = 0; i < sorted.size(); i++) {
            PlanCourseRule cur = sorted.get(i);
            if (i > 0) {
                PlanCourseRule prev = sorted.get(i - 1);
                if (prev.maxMonths() == null) {
                    throw new IllegalArgumentException("open-ended rule (" + prev.minMonths() + "+ months) must be the final tier");
                }
                if (cur.minMonths() <= prev.maxMonths()) {
                    throw new IllegalArgumentException("rule month ranges overlap at " + cur.minMonths() + " months");
                }
            }
        }
        return List.copyOf(sorted);
    }

    /**
     * Resolves the effective rule for {@code months}: exact [minMonths, maxMonths] match first,
     * falling back to the highest configured tier whose {@code minMonths <= months}.
     */
    public static Optional<PlanCourseRule> resolveForMonths(List<PlanCourseRule> rules, int months) {
        if (rules == null || rules.isEmpty() || months < 1) {
            return Optional.empty();
        }
        List<PlanCourseRule> sorted = validateRuleSet(rules);
        for (PlanCourseRule r : sorted) {
            if (r.matchesExact(months)) {
                return Optional.of(r);
            }
        }
        PlanCourseRule fallback = null;
        for (PlanCourseRule r : sorted) {
            if (r.minMonths() <= months) {
                fallback = r;
            }
        }
        return Optional.ofNullable(fallback);
    }

    public static void validatePlan(List<PlanCourseRule> rules, int months, PlanKind kind, boolean allCourses, int maxCourses) {
        if (kind == PlanKind.AI) {
            if (allCourses) {
                throw new IllegalArgumentException("AI package attaches to user account and cannot set allCourses");
            }
            if (maxCourses != 0) {
                throw new IllegalArgumentException("AI package attaches to user and requires maxCourses = 0");
            }
            return;
        }
        PlanCourseRule rule = resolveForMonths(rules, months)
                .orElseThrow(() -> new IllegalArgumentException("no course rule configured for " + months + " months"));
        if (allCourses) {
            if (!rule.allCourses()) {
                throw new IllegalArgumentException("plan of " + months + " months cannot unlock all courses (rule limit: " + rule.maxCourses() + " courses)");
            }
            if (maxCourses != 0) {
                throw new IllegalArgumentException("all-courses plan requires maxCourses = 0");
            }
            return;
        }
        if (maxCourses < 1) {
            throw new IllegalArgumentException("COURSE plan requires maxCourses >= 1");
        }
        if (!rule.allCourses() && maxCourses > rule.maxCourses()) {
            throw new IllegalArgumentException("plan of " + months + " months allows at most " + rule.maxCourses() + " courses under current rule");
        }
    }

    /**
     * Enforces simultaneous active course cap across the learner's currently active B2C courses and the newly requested courses.
     * The learner's effective simultaneous limit is the highest tier among their currently active confirmed course plans and {@code newPlan}.
     */
    public static void validateSimultaneousCourses(
            List<PlanCourseRule> rules,
            Plan newPlan,
            List<Integer> activeConfirmedPlanMonths,
            Set<String> currentlyActiveCourseIds,
            List<String> requestedCourseIds) {
        if (newPlan.isAi() || newPlan.allCourses()) {
            return;
        }
        Optional<PlanCourseRule> newRule = resolveForMonths(rules, newPlan.months());
        if (newRule.isEmpty()) {
            return;
        }
        if (newRule.get().allCourses()) {
            return;
        }
        int cap = newRule.get().maxCourses();
        if (activeConfirmedPlanMonths != null) {
            for (Integer m : activeConfirmedPlanMonths) {
                if (m == null || m < 1) continue;
                Optional<PlanCourseRule> r = resolveForMonths(rules, m);
                if (r.isPresent()) {
                    if (r.get().allCourses()) {
                        return;
                    }
                    cap = Math.max(cap, r.get().maxCourses());
                }
            }
        }
        Set<String> distinctActive = new HashSet<>();
        if (currentlyActiveCourseIds != null) {
            distinctActive.addAll(currentlyActiveCourseIds);
        }
        if (requestedCourseIds != null) {
            distinctActive.addAll(requestedCourseIds);
        }
        if (distinctActive.size() > cap) {
            throw new IllegalArgumentException(
                    "simultaneous active courses limit exceeded: rule allows at most " + cap + " simultaneous courses, requested total is " + distinctActive.size());
        }
    }
}
