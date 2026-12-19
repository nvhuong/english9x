package com.english9x.domain.billing;

public enum PlanKind {
    COURSE,
    AI;

    public static PlanKind fromNullable(String raw) {
        if (raw == null || raw.isBlank()) {
            return COURSE;
        }
        return PlanKind.valueOf(raw.strip().toUpperCase(java.util.Locale.ROOT));
    }
}
