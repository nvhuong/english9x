package com.english9x.domain.billing;

public record Plan(String id, long priceVnd, int months, int maxCourses, PlanKind kind, boolean allCourses) {
    public Plan(String id, long priceVnd, int months, int maxCourses) {
        this(id, priceVnd, months, maxCourses, PlanKind.COURSE, false);
    }

    public Plan(String id, long priceVnd, int months, int maxCourses, PlanKind kind) {
        this(id, priceVnd, months, maxCourses, kind, false);
    }

    public Plan {
        if (id == null || id.isBlank()) throw new IllegalArgumentException("id required");
        if (priceVnd <= 0) throw new IllegalArgumentException("priceVnd must be positive");
        if (months < 1) throw new IllegalArgumentException("months must be >= 1");
        if (kind == null) kind = PlanKind.COURSE;
        if (kind == PlanKind.AI) {
            if (allCourses) throw new IllegalArgumentException("AI plan cannot set allCourses");
            if (maxCourses != 0) throw new IllegalArgumentException("AI plan must have maxCourses = 0");
        } else if (allCourses) {
            if (maxCourses != 0) throw new IllegalArgumentException("All-courses plan must have maxCourses = 0");
        } else {
            if (maxCourses < 1) throw new IllegalArgumentException("maxCourses must be >= 1");
        }
    }

    public boolean isAi() {
        return kind == PlanKind.AI;
    }
}
