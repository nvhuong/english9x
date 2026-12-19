package com.english9x.grading.auto;

import com.english9x.grading.api.events.AttemptScored;
import com.english9x.grading.auto.GraderStore.Announced;
import com.english9x.grading.auto.GraderStore.Attempt;
import com.english9x.grading.auto.GraderStore.Board;
import com.english9x.grading.auto.GraderStore.Row;
import com.english9x.grading.db.GraderDatabase;
import java.time.Clock;
import java.util.LinkedHashMap;
import java.util.LinkedHashSet;
import java.util.Optional;
import java.util.OptionalDouble;
import java.util.Set;
import java.util.UUID;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.stereotype.Component;
import org.springframework.transaction.PlatformTransactionManager;
import org.springframework.transaction.support.TransactionTemplate;

/**
 * Publishes {@code AttemptScored} once every skill of the attempt has a displayed score, and writes the official aggregate score
 * ({@code OVERALL} / {@code TOTAL}) once every component skill of the exam has an {@code OFFICIAL} score.
 */
@Component
public class ScoreAnnouncer {

    private final GraderDatabase grader;
    private final GraderStore store;
    private final TransactionTemplate primary;
    private final ApplicationEventPublisher events;
    private final Clock clock;

    ScoreAnnouncer(GraderDatabase grader, GraderStore store, PlatformTransactionManager transactions,
            ApplicationEventPublisher events, Clock clock) {
        this.grader = grader;
        this.store = store;
        this.primary = new TransactionTemplate(transactions);
        this.events = events;
        this.clock = clock;
    }

    public void announce(UUID userId, UUID orgId, UUID attemptId) {
        Set<String> required = new LinkedHashSet<>();
        Optional<Attempt> attemptOpt = grader.read(userId, orgId, j -> {
            store.sectionSkills(j, attemptId).values().stream().filter(s -> s != null).forEach(required::add);
            return store.attempt(j, attemptId);
        });
        grader.write(userId, orgId, j -> {
            Optional<Announced> done = store.lockAnnounced(j, attemptId);
            if (done.isEmpty()) {
                return null;
            }
            Board board = store.displayed(j, attemptId);
            if (required.isEmpty() || !board.scores().keySet().containsAll(required)) {
                return null;
            }
            if (board.official() && attemptOpt.isPresent()) {
                Attempt a = attemptOpt.get();
                String aggSkill = ScoreAggregates.aggregateSkill(a.examCode());
                if (aggSkill != null && !board.scores().containsKey(aggSkill)) {
                    OptionalDouble total = ScoreAggregates.of(a.examCode(), board.scores());
                    if (total.isPresent()) {
                        Optional<UUID> tableVer = store.aggregateTableVersion(j, a.examCode(), aggSkill);
                        if (tableVer.isPresent()) {
                            store.insertScore(j, a, new Row(aggSkill, null, null, total.getAsDouble(), tableVer.get()));
                            board = store.displayed(j, attemptId);
                        }
                    }
                }
            }
            if (board.official() ? done.get().official() : done.get().preliminary()) {
                return null;
            }
            final Board toPublish = board;
            primary.executeWithoutResult(status -> events.publishEvent(new AttemptScored(attemptId, userId, new LinkedHashMap<>(toPublish.scores()), toPublish.official())));
            store.markAnnounced(j, attemptId, clock.instant(), board.official());
            return null;
        });
    }
}
