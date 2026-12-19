package com.english9x.billing.api;

import java.time.Instant;
import java.util.UUID;

/**
 * The learning-access and AI-access gate (spec section 5).
 */
public interface Entitlements {

    /**
     * Whether {@code userId} may open new content of the course at {@code now}: some entitlement is valid then
     * ({@code validFrom <= now < validUntil}). Use it to open a lesson, to start an attempt, to start a new test.
     */
    boolean activeFor(UUID userId, UUID courseId, Instant now);

    /**
     * Whether an attempt that began at {@code attemptStartedAt} may go on (answer, save, submit).
     */
    boolean canContinueAttempt(UUID userId, UUID courseId, Instant attemptStartedAt);

    /**
     * Whether {@code userId} holds an active user-scoped AI package at {@code now} ({@code validFrom <= now < validUntil}).
     * Bound directly to {@code userId} (independent of {@code courseId}) and applies globally across all courses & exams of that user.
     */
    boolean hasActiveAi(UUID userId, Instant now);
}
