package com.english9x.domain.billing;

import org.junit.jupiter.api.Test;
import static org.junit.jupiter.api.Assertions.*;

import java.time.Instant;
import java.time.ZoneId;
import java.time.ZonedDateTime;
import java.util.List;

public class AiSubscriptionPolicyTest {

    private static final ZoneId HCM = ZoneId.of("Asia/Ho_Chi_Minh");

    @Test
    public void twoMonthAndSixMonthUsedOneMonthAllowsOneToFiveMonthsAt100kPerMonth() {
        ZonedDateTime oneMonthAgo = ZonedDateTime.of(2026, 11, 19, 10, 0, 0, 0, HCM);
        Instant now = oneMonthAgo.plusMonths(1).toInstant(); // 2026-12-19

        // Package A: 2 months bought 1 month ago -> 1 month left
        Instant until2m = oneMonthAgo.plusMonths(2).toInstant();
        // Package B: 6 months bought 1 month ago -> 5 months left
        Instant until6m = oneMonthAgo.plusMonths(6).toInstant();

        assertEquals(1, AiSubscriptionPolicy.remainingMonthsCeiling(now, until2m, HCM));
        assertEquals(5, AiSubscriptionPolicy.remainingMonthsCeiling(now, until6m, HCM));
        assertEquals(5, AiSubscriptionPolicy.maxAllowedMonths(now, List.of(until2m, until6m), HCM));

        for (int m = 1; m <= 5; m++) {
            AiSubscriptionPolicy.validateMonths(m, 5);
            assertEquals(m * 100_000L, AiSubscriptionPolicy.computeAmountVnd(m, AiSubscriptionPolicy.DEFAULT_MONTHLY_PRICE_VND));
        }
        assertThrows(IllegalArgumentException.class, () -> AiSubscriptionPolicy.validateMonths(0, 5));
        assertThrows(IllegalArgumentException.class, () -> AiSubscriptionPolicy.validateMonths(6, 5));
    }

    @Test
    public void freshlyConfirmedSixMonthCourseAllowsUpToSixMonths() {
        Instant confirmedAt = ZonedDateTime.of(2026, 12, 19, 11, 0, 0, 0, HCM).toInstant();
        Instant validUntil = Entitlements.validUntil(confirmedAt, 6, HCM);
        Instant tenSecondsLater = confirmedAt.plusSeconds(10);
        assertEquals(6, AiSubscriptionPolicy.remainingMonthsCeiling(tenSecondsLater, validUntil, HCM));
    }

    @Test
    public void learnerWithNoActiveCoursesCannotSubscribeAi() {
        Instant now = Instant.parse("2026-12-19T04:00:00Z");
        Instant expired = now.minusSeconds(3600);
        assertEquals(0, AiSubscriptionPolicy.maxAllowedMonths(now, List.of(expired), HCM));
        assertThrows(IllegalStateException.class, () -> AiSubscriptionPolicy.validateMonths(1, 0));
    }
}
