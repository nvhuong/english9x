package com.english9x.grading.ai;

import com.english9x.billing.api.events.OrderConfirmed;
import com.english9x.exam.api.events.AttemptSubmitted;
import com.english9x.grading.ai.AiStore.Attempt;
import com.english9x.platform.jobs.api.JobQueue;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.fasterxml.jackson.databind.node.ObjectNode;
import java.sql.Timestamp;
import java.time.Clock;
import java.time.Instant;
import java.util.Objects;
import java.util.Optional;
import java.util.UUID;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.modulith.events.ApplicationModuleListener;
import org.springframework.stereotype.Component;

/**
 * Queues {@code ai_grade} jobs when an attempt with Writing/Speaking is submitted, AND automatically unlocks & enqueues {@code ai_grade}
 * across ALL previously {@code AI_LOCKED} attempts of a user whenever they confirm an AI Package order!
 */
@Component
class AiGradeScheduler {

    private static final Logger LOG = LoggerFactory.getLogger(AiGradeScheduler.class);

    private final AiGradingService service;
    private final JobQueue jobs;
    private final JdbcTemplate jdbc;
    private final Clock clock;
    private final ObjectMapper json;

    AiGradeScheduler(AiGradingService service, JobQueue jobs, JdbcTemplate jdbc, Clock clock, ObjectMapper json) {
        this.service = service;
        this.jobs = jobs;
        this.jdbc = jdbc;
        this.clock = clock;
        this.json = json;
    }

    @ApplicationModuleListener
    void on(AttemptSubmitted event) {
        Optional<Attempt> row = service.find(event.attemptId(), event.userId(), event.orgId().orElse(null));
        if (row.isEmpty()) {
            LOG.warn("AttemptSubmitted for attempt {} names no submitted attempt of that person and organisation; no AI grading queued", event.attemptId());
            return;
        }
        Attempt a = row.get();
        if (!Objects.equals(a.testVersionId(), event.testVersionId())) {
            LOG.warn("AttemptSubmitted for attempt {} disagrees with the attempt about its test version; no AI grading queued", event.attemptId());
            return;
        }
        if (!service.hasWritingOrSpeaking(a)) {
            return;
        }
        ObjectNode payload = json.createObjectNode();
        payload.put("attemptId", a.id().toString());
        payload.put("userId", a.userId().toString());
        if (a.orgId() != null) {
            payload.put("orgId", a.orgId().toString());
        }
        jobs.enqueueOnce(AiGradeJobHandler.TYPE, payload, service.gradeAfter(a), a.id().toString());
    }

    /** When a user activates a user-scoped AI package, unlock & enqueue AI grading for all of their AI_LOCKED attempts across all courses. */
    @ApplicationModuleListener
    void on(OrderConfirmed event) {
        Instant now = clock.instant();
        record Locked(UUID attemptId, Instant submittedAt) {}
        var locked = jdbc.query("select r_attempt_id, r_submitted_at from ai_locked_attempts_to_unlock(?, ?)",
                (rs, i) -> new Locked(rs.getObject(1, UUID.class), rs.getTimestamp(2).toInstant()),
                event.userId(), Timestamp.from(now));
        for (Locked l : locked) {
            Optional<Attempt> found = service.find(l.attemptId(), event.userId(), null);
            if (found.isEmpty()) {
                continue;
            }
            Attempt a = found.get();
            Instant runAt = now.isAfter(service.gradeAfter(a)) ? now : service.gradeAfter(a);
            ObjectNode payload = json.createObjectNode();
            payload.put("attemptId", a.id().toString());
            payload.put("userId", a.userId().toString());
            jobs.enqueueOnce(AiGradeJobHandler.TYPE, payload, runAt, "unlock:" + event.orderId() + ":" + a.id());
            LOG.info("order {}: user {} activated AI package -> unlocked and queued ai_grade for attempt {}", event.orderId(), event.userId(), a.id());
        }
    }
}
