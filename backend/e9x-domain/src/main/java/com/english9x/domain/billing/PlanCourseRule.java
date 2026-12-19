package com.english9x.domain.billing;

/**
 * One configurable tier mapping plan duration (in months) to its course quota:
 * either a simultaneous course cap ({@code maxCourses} 1..50) or {@code allCourses = true} (e.g. 12+ months -> all courses).
 */
public record PlanCourseRule(int minMonths, Integer maxMonths, boolean allCourses, Integer maxCourses) {
    public PlanCourseRule {
        if (minMonths < 1 || minMonths > 60) {
            throw new IllegalArgumentException("minMonths must be between 1 and 60");
        }
        if (maxMonths != null && (maxMonths < minMonths || maxMonths > 60)) {
            throw new IllegalArgumentException("maxMonths must be >= minMonths and <= 60");
        }
        if (allCourses) {
            if (maxCourses != null && maxCourses != 0) {
                throw new IllegalArgumentException("allCourses rule must not define a finite maxCourses");
            }
            maxCourses = null;
        } else {
            if (maxCourses == null || maxCourses < 1 || maxCourses > 50) {
                throw new IllegalArgumentException("maxCourses must be between 1 and 50 when allCourses is false");
            }
        }
    }

    public boolean matchesExact(int months) {
        return months >= minMonths && (maxMonths == null || months <= maxMonths);
    }
}
