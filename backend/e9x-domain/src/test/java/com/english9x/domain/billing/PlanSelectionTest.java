package com.english9x.domain.billing;

import org.junit.jupiter.api.Test;
import static org.junit.jupiter.api.Assertions.*;

import java.util.List;

public class PlanSelectionTest {
    private static final Plan PLAN = new Plan("p2", 300000, 6, 2);
    private static final Plan ALL_PLAN = new Plan("p12", 1990000, 12, 0, PlanKind.COURSE, true);

    @Test
    public void acceptsUpToMax() {
        PlanSelection.validate(PLAN, List.of("a"));
        PlanSelection.validate(PLAN, List.of("a", "b"));
    }

    @Test
    public void allCoursesPlanAcceptsEmptyCourseSelection() {
        PlanSelection.validate(ALL_PLAN, List.of());
    }

    @Test
    public void rejectsOverMax() {
        assertThrows(IllegalArgumentException.class, () -> PlanSelection.validate(PLAN, List.of("a", "b", "c")));
    }

    @Test
    public void rejectsDuplicates() {
        assertThrows(IllegalArgumentException.class, () -> PlanSelection.validate(PLAN, List.of("a", "a")));
    }

    @Test
    public void rejectsEmpty() {
        assertThrows(IllegalArgumentException.class, () -> PlanSelection.validate(PLAN, List.of()));
    }
}
