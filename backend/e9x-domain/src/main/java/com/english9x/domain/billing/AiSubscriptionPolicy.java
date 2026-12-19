package com.english9x.domain.billing;

import java.time.Instant;
import java.time.ZoneId;
import java.time.ZonedDateTime;
import java.util.Collection;

/**
 * Pure domain policy for user-scoped AI subscriptions:
 *  - A learner may subscribe to AI for {@code 1 .. maxRemainingCourseMonths} months,
 *    where {@code maxRemainingCourseMonths} is the longest remaining duration among the learner's currently active courses.
 *  - Example: learner holds a 2-month package (used 1m -> 1m left) and a 6-month package (used 1m -> 5m left)
 *    => {@code maxRemainingCourseMonths = 5}, learner chooses {@code 1..5} months at {@code 100,000 VND / month}.
 */
public final class AiSubscriptionPolicy {

    public static final long DEFAULT_MONTHLY_PRICE_VND = 100_000L;
    private static final long CLOCK_SKEW_GRACE_SECONDS = 60L;

    private AiSubscriptionPolicy() {}

    /**
     * Calendar-month ceiling between {@code now} and {@code validUntil} in {@code zone} (0 when {@code validUntil <= now}).
     */
    public static int remainingMonthsCeiling(Instant now, Instant validUntil, ZoneId zone) {
        if (now == null || validUntil == null || !validUntil.isAfter(now)) {
            return 0;
        }
        ZonedDateTime nowZ = now.atZone(zone);
        ZonedDateTime untilZ = validUntil.atZone(zone);
        for (int m = 1; m <= 60; m++) {
            if (!nowZ.plusMonths(m).plusSeconds(CLOCK_SKEW_GRACE_SECONDS).isBefore(untilZ)) {
                return m;
            }
        }
        return 60;
    }

    /**
     * Maximum selectable AI subscription months across all currently active course expiry timestamps of a learner.
     */
    public static int maxAllowedMonths(Instant now, Collection<Instant> activeCourseValidUntils, ZoneId zone) {
        if (activeCourseValidUntils == null || activeCourseValidUntils.isEmpty()) {
            return 0;
        }
        int best = 0;
        for (Instant until : activeCourseValidUntils) {
            best = Math.max(best, remainingMonthsCeiling(now, until, zone));
        }
        return best;
    }

    public static void validateMonths(int requestedMonths, int maxRemainingCourseMonths) {
        if (maxRemainingCourseMonths <= 0) {
            throw new IllegalStateException("at least one active course is required before subscribing to AI");
        }
        if (requestedMonths < 1 || requestedMonths > maxRemainingCourseMonths) {
            throw new IllegalArgumentException(
                    "AI subscription months must be between 1 and " + maxRemainingCourseMonths + " (got " + requestedMonths + ")");
        }
    }

    public static long computeAmountVnd(int months, long monthlyPriceVnd) {
        if (months < 1 || months > 60) {
            throw new IllegalArgumentException("months must be between 1 and 60");
        }
        if (monthlyPriceVnd <= 0) {
            throw new IllegalArgumentException("monthlyPriceVnd must be positive");
        }
        return Math.multiplyExact((long) months, monthlyPriceVnd);
    }
}
