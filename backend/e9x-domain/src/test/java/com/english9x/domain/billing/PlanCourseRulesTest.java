package com.english9x.domain.billing;

import org.junit.jupiter.api.Test;
import static org.junit.jupiter.api.Assertions.*;

import java.util.List;
import java.util.Set;

public class PlanCourseRulesTest {

    @Test
    public void defaultRulesMatchUserPolicy() {
        List<PlanCourseRule> rules = PlanCourseRules.DEFAULT_RULES;
        // 1-3 months -> max 3 courses
        assertEquals(3, PlanCourseRules.resolveForMonths(rules, 1).orElseThrow().maxCourses());
        assertEquals(3, PlanCourseRules.resolveForMonths(rules, 3).orElseThrow().maxCourses());
        assertFalse(PlanCourseRules.resolveForMonths(rules, 3).orElseThrow().allCourses());

        // 4-6 months (>3 to 6 months) -> max 5 simultaneous courses
        assertEquals(5, PlanCourseRules.resolveForMonths(rules, 4).orElseThrow().maxCourses());
        assertEquals(5, PlanCourseRules.resolveForMonths(rules, 6).orElseThrow().maxCourses());

        // 12+ months -> all courses
        assertTrue(PlanCourseRules.resolveForMonths(rules, 12).orElseThrow().allCourses());
        assertTrue(PlanCourseRules.resolveForMonths(rules, 24).orElseThrow().allCourses());
    }

    @Test
    public void rejectsOverlappingOrMisorderedOpenEndedRules() {
        assertThrows(IllegalArgumentException.class, () -> PlanCourseRules.validateRuleSet(List.of(
                new PlanCourseRule(1, 3, false, 3),
                new PlanCourseRule(3, 6, false, 5))));
        assertThrows(IllegalArgumentException.class, () -> PlanCourseRules.validateRuleSet(List.of(
                new PlanCourseRule(1, null, true, null),
                new PlanCourseRule(12, null, true, null))));
    }

    @Test
    public void validatesPlanAgainstConfiguredRules() {
        List<PlanCourseRule> rules = PlanCourseRules.DEFAULT_RULES;
        PlanCourseRules.validatePlan(rules, 3, PlanKind.COURSE, false, 3);
        assertThrows(IllegalArgumentException.class, () -> PlanCourseRules.validatePlan(rules, 3, PlanKind.COURSE, false, 4));
        assertThrows(IllegalArgumentException.class, () -> PlanCourseRules.validatePlan(rules, 3, PlanKind.COURSE, true, 0));

        PlanCourseRules.validatePlan(rules, 6, PlanKind.COURSE, false, 5);
        assertThrows(IllegalArgumentException.class, () -> PlanCourseRules.validatePlan(rules, 6, PlanKind.COURSE, false, 6));

        PlanCourseRules.validatePlan(rules, 12, PlanKind.COURSE, true, 0);
        PlanCourseRules.validatePlan(rules, 18, PlanKind.COURSE, true, 0);
        PlanCourseRules.validatePlan(rules, 3, PlanKind.AI, false, 0);
    }

    @Test
    public void enforcesSimultaneousActiveCoursesCapAcrossOrders() {
        List<PlanCourseRule> rules = PlanCourseRules.DEFAULT_RULES;
        Plan threeMonth = new Plan("p3m", 499000, 3, 2, PlanKind.COURSE, false);
        Plan sixMonth = new Plan("p6m", 990000, 6, 3, PlanKind.COURSE, false);
        Plan twelveMonthAll = new Plan("p12m", 1990000, 12, 0, PlanKind.COURSE, true);

        // 3-month learner already holds 2 active courses -> adding 1 new course = 3 <= 3 (allowed), adding 2 new courses = 4 > 3 (rejected)
        PlanCourseRules.validateSimultaneousCourses(rules, threeMonth, List.of(3), Set.of("c1", "c2"), List.of("c3"));
        // Renewing an already active course ("c2") + 1 new course ("c3") -> distinct = 3 <= 3 (allowed)
        PlanCourseRules.validateSimultaneousCourses(rules, threeMonth, List.of(3), Set.of("c1", "c2"), List.of("c2", "c3"));
        assertThrows(IllegalArgumentException.class, () ->
                PlanCourseRules.validateSimultaneousCourses(rules, threeMonth, List.of(3), Set.of("c1", "c2"), List.of("c3", "c4")));

        // Upgrading with a 6-month plan raises simultaneous cap to 5 -> holding 5 courses allowed, 6 rejected
        PlanCourseRules.validateSimultaneousCourses(rules, sixMonth, List.of(3), Set.of("c1", "c2"), List.of("c3", "c4", "c5"));
        assertThrows(IllegalArgumentException.class, () ->
                PlanCourseRules.validateSimultaneousCourses(rules, sixMonth, List.of(6), Set.of("c1", "c2", "c3"), List.of("c4", "c5", "c6")));

        // 12-month All-Courses plan unlocks all courses with no simultaneous cap
        PlanCourseRules.validateSimultaneousCourses(rules, twelveMonthAll, List.of(3), Set.of("c1", "c2", "c3", "c4", "c5"), List.of());
    }
}
