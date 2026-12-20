package com.english9x.analytics.results;

import com.english9x.analytics.results.ResultsDtos.AiFeedback;
import com.english9x.analytics.results.ResultsDtos.AttemptHistoryItem;
import com.english9x.analytics.results.ResultsDtos.AttemptResult;
import com.english9x.analytics.results.ResultsDtos.LessonRef;
import com.english9x.analytics.results.ResultsDtos.ProductiveFeedback;
import com.english9x.analytics.results.ResultsDtos.QuestionResult;
import com.english9x.analytics.results.ResultsDtos.QuestionStimulus;
import com.english9x.analytics.results.ResultsDtos.SkillScore;
import com.english9x.analytics.results.ResultsDtos.TeacherFeedback;
import com.english9x.analytics.results.ResultsDtos.TypeRate;
import com.english9x.analytics.results.ResultsDtos.UnlockAiResponse;
import com.english9x.analytics.results.ResultsDtos.Weakness;
import com.english9x.analytics.results.ResultsRepository.Head;
import com.english9x.analytics.results.ResultsRepository.QuestionContentRow;
import com.english9x.analytics.results.ResultsRepository.TestMeta;
import com.english9x.billing.api.Entitlements;
import com.english9x.content.media.api.MediaUrls;
import com.english9x.content.media.api.StagedFiles;
import com.english9x.grading.api.AttemptSolutions;
import com.english9x.grading.api.DisplayedScores;
import com.english9x.org.api.CurrentContextHolder;
import com.english9x.platform.jobs.api.JobQueue;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.fasterxml.jackson.databind.node.ObjectNode;
import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.Set;
import java.util.UUID;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * The results screen of the learner (F38), exam attempt history, and manual AI-grading trigger once a user activates a user-scoped AI package.
 */
@Service
class ResultsService {

    record LoadedRecording(byte[] bytes, String mime) {}

    private final ResultsRepository repo;
    private final AttemptSolutions solutions;
    private final Entitlements entitlements;
    private final MediaUrls mediaUrls;
    private final StagedFiles staged;
    private final JobQueue jobs;
    private final ObjectMapper json;
    private final Clock clock;
    private final Duration grace;
    private final int recommendationCount;

    ResultsService(ResultsRepository repo, AttemptSolutions solutions, Entitlements entitlements, MediaUrls mediaUrls, StagedFiles staged, JobQueue jobs, ObjectMapper json, Clock clock,
            @Value("${e9x.exam.late-sync-grace:2m}") Duration grace,
            @Value("${e9x.results.recommendation-count:3}") int recommendationCount) {
        this.repo = repo;
        this.solutions = solutions;
        this.entitlements = entitlements;
        this.mediaUrls = mediaUrls;
        this.staged = staged;
        this.jobs = jobs;
        this.json = json;
        this.clock = clock;
        this.grace = grace;
        this.recommendationCount = recommendationCount;
    }

    private static UUID me() {
        return CurrentContextHolder.current().orElseThrow(() -> new AccessDeniedException("no user")).userId();
    }

    @Transactional(readOnly = true)
    public AttemptResult attempt(UUID attemptId) {
        UUID user = me();
        Head head = repo.head(attemptId, user).orElseThrow(ResultsProblems::notFound);
        if (!"SUBMITTED".equals(head.status())) {
            throw ResultsProblems.notSubmitted();
        }
        Instant now = clock.instant();
        boolean hasActiveAi = entitlements.hasActiveAi(user, now);
        String aiStatus = repo.aiState(attemptId).orElse(null);
        TestMeta meta = head.testVersionId() == null
                ? new TestMeta(null, null)
                : repo.testMeta(List.of(head.testVersionId())).getOrDefault(head.testVersionId(), new TestMeta(null, null));
        if (!repo.graded(attemptId)) {
            return new AttemptResult(head.id(), head.testVersionId(), "SCORING", head.examCode(), meta.variant(), meta.title(), head.interrupted(), head.submittedAt(),
                    aiStatus, hasActiveAi, List.of(), List.of(), List.of());
        }
        Optional<List<AttemptSolutions.Item>> items = solutions.of(attemptId, user, head.orgId());
        if (items.isEmpty()) {
            return new AttemptResult(head.id(), head.testVersionId(), "SCORING", head.examCode(), meta.variant(), meta.title(), head.interrupted(), head.submittedAt(),
                    aiStatus, hasActiveAi, List.of(), List.of(), List.of());
        }
        Map<String, String> names = repo.typeNames();
        Map<UUID, QuestionContentRow> contentByVersion = repo.attemptQuestionContents(attemptId);
        List<QuestionResult> questions = new ArrayList<>();
        for (AttemptSolutions.Item i : items.get()) {
            QuestionContentRow cr = i.questionVersionId() == null ? null : contentByVersion.get(i.questionVersionId());
            JsonNode qContent = cr == null ? null : cr.content();
            JsonNode gContent = cr == null ? null : cr.groupContent();
            QuestionStimulus stimulus = null;
            if (gContent != null && gContent.isObject()) {
                stimulus = new QuestionStimulus(
                        textOrNull(gContent.path("title")),
                        textOrNull(gContent.path("instructions")),
                        textOrNull(gContent.path("passage")),
                        signedMedia(gContent, "audioMediaId"),
                        signedMedia(gContent, "imageMediaId"));
            }
            String transcript = i.transcript() != null ? i.transcript() : (cr == null ? null : cr.groupTranscript());
            UUID qid = i.questionId() != null ? i.questionId() : (cr == null ? null : cr.questionId());
            questions.add(new QuestionResult(
                    qid,
                    i.questionVersionId(),
                    i.sectionCode(),
                    i.skill(),
                    i.typeCode(),
                    names.getOrDefault(i.typeCode(), i.typeCode()),
                    cr == null ? null : cr.interactionKind(),
                    i.scored(),
                    i.correct(),
                    i.earned(),
                    i.max(),
                    i.answer(),
                    i.correctAnswer(),
                    i.explanation(),
                    transcript,
                    qContent,
                    signedMedia(qContent, "audioMediaId"),
                    signedMedia(qContent, "imageMediaId"),
                    cr == null ? null : cr.groupVersionId(),
                    cr == null ? null : cr.groupPosition(),
                    stimulus,
                    cr != null && cr.bookmarked(),
                    cr == null ? null : cr.sampleAnswer(),
                    cr == null ? null : cr.gradingNotes(),
                    cr != null && cr.hasRecording(),
                    cr == null ? null : cr.recordingSizeBytes()));
        }
        List<SkillScore> skills = skills(attemptId);
        return new AttemptResult(head.id(), head.testVersionId(), "READY", head.examCode(), meta.variant(), meta.title(), head.interrupted(), head.submittedAt(),
                aiStatus, hasActiveAi, skills, questions, feedback(attemptId));
    }

    @Transactional(readOnly = true)
    public LoadedRecording myRecording(UUID attemptId, UUID questionId) {
        UUID user = me();
        ResultsRepository.RecordingRow row = repo.recording(attemptId, questionId, user).orElseThrow(ResultsProblems::notFound);
        Path tmp = null;
        try {
            tmp = Files.createTempFile("e9x-my-rec-", ".webm");
            staged.get(row.storagePath(), tmp);
            return new LoadedRecording(Files.readAllBytes(tmp), row.mimeType() == null ? "audio/webm" : row.mimeType());
        } catch (IOException e) {
            throw new IllegalStateException("cannot read speaking recording", e);
        } finally {
            if (tmp != null) {
                try {
                    Files.deleteIfExists(tmp);
                } catch (IOException ignored) {
                    // best-effort temp file cleanup
                }
            }
        }
    }

    private String signedMedia(JsonNode node, String field) {
        if (node == null) {
            return null;
        }
        String raw = textOrNull(node.path(field));
        if (raw == null) {
            return null;
        }
        try {
            return mediaUrls.signedUrl(UUID.fromString(raw)).url().toString();
        } catch (IllegalArgumentException e) {
            return null;
        }
    }

    private static String textOrNull(JsonNode n) {
        if (n == null || !n.isTextual()) {
            return null;
        }
        String s = n.asText().trim();
        return s.isEmpty() ? null : s;
    }

    @Transactional(readOnly = true)
    public List<AttemptHistoryItem> history(String exam) {
        UUID user = me();
        String examCode = exam == null || exam.isBlank() ? null : exam.trim();
        List<Head> heads = repo.submittedAttempts(user, examCode, 50);
        if (heads.isEmpty()) {
            return List.of();
        }
        List<UUID> versionIds = heads.stream().map(Head::testVersionId).filter(java.util.Objects::nonNull).distinct().toList();
        Map<UUID, TestMeta> metas = repo.testMeta(versionIds);
        List<AttemptHistoryItem> out = new ArrayList<>();
        for (Head h : heads) {
            TestMeta m = h.testVersionId() == null ? new TestMeta(null, null) : metas.getOrDefault(h.testVersionId(), new TestMeta(null, null));
            boolean isGraded = repo.graded(h.id());
            String aiStatus = repo.aiState(h.id()).orElse(null);
            List<SkillScore> sk = isGraded ? skills(h.id()) : List.of();
            out.add(new AttemptHistoryItem(h.id(), h.testVersionId(), h.examCode(), m.variant(), m.title(), h.submittedAt(), h.submitReason(),
                    h.interrupted(), isGraded, aiStatus, sk));
        }
        return out;
    }

    @Transactional
    public UnlockAiResponse unlockAi(UUID attemptId) {
        UUID user = me();
        Head head = repo.head(attemptId, user).orElseThrow(ResultsProblems::notFound);
        if (!"SUBMITTED".equals(head.status()) || head.submittedAt() == null) {
            throw ResultsProblems.notSubmitted();
        }
        Instant now = clock.instant();
        if (head.orgId() == null && !entitlements.hasActiveAi(user, now)) {
            throw ResultsProblems.aiPackageRequired();
        }
        Optional<String> state = repo.aiState(attemptId);
        if (state.isPresent() && "DONE".equals(state.get())) {
            return new UnlockAiResponse(attemptId, false, "Bài thi này đã được AI chấm xong.");
        }
        Instant gradeAfter = head.submittedAt().plus(grace);
        Instant runAt = now.isAfter(gradeAfter) ? now : gradeAfter;
        ObjectNode payload = json.createObjectNode();
        payload.put("attemptId", head.id().toString());
        payload.put("userId", user.toString());
        if (head.orgId() != null) {
            payload.put("orgId", head.orgId().toString());
        }
        jobs.enqueueOnce("ai_grade", payload, runAt, "manual-ai:" + head.id() + ":" + now.getEpochSecond());
        return new UnlockAiResponse(attemptId, true, "Đã gửi yêu cầu AI chấm bài Writing & Speaking!");
    }

    private List<SkillScore> skills(UUID attemptId) {
        List<ResultsRepository.Stored> stored = repo.scores(attemptId);
        Map<String, DisplayedScores.Candidate> chosen = DisplayedScores.select(stored.stream().filter(s -> s.scaled() != null).map(ResultsRepository.Stored::candidate).toList());
        Map<String, ResultsRepository.Stored> byKey = new LinkedHashMap<>();
        stored.forEach(s -> byKey.put(s.skill() + "/" + s.kind() + "/" + s.source(), s));
        List<String> order = new ArrayList<>(repo.skills(attemptId));
        stored.stream().map(ResultsRepository.Stored::skill).distinct().filter(s -> !order.contains(s)).forEach(order::add);
        List<SkillScore> out = new ArrayList<>();
        List<SkillScore> aggregates = new ArrayList<>();
        for (String skill : order) {
            boolean aggregate = isAggregate(skill);
            DisplayedScores.Candidate c = chosen.get(skill);
            SkillScore row;
            if (c != null) {
                ResultsRepository.Stored s = byKey.get(skill + "/" + c.kind() + "/" + c.source());
                row = new SkillScore(skill, aggregate, c.scaled(), s.raw(), s.rawMax(), c.kind(), c.source());
            } else {
                Optional<ResultsRepository.Stored> raw = stored.stream().filter(s -> s.skill().equals(skill)).findFirst();
                row = raw.map(s -> new SkillScore(skill, aggregate, null, s.raw(), s.rawMax(), s.kind(), s.source()))
                        .orElseGet(() -> new SkillScore(skill, aggregate, null, null, null, "PENDING", null));
            }
            (aggregate ? aggregates : out).add(row);
        }
        out.addAll(aggregates);
        return out;
    }

    private static boolean isAggregate(String skill) {
        return "TOTAL".equals(skill) || "OVERALL".equals(skill);
    }

    private List<ProductiveFeedback> feedback(UUID attemptId) {
        Map<String, List<AiFeedback>> ai = new LinkedHashMap<>();
        repo.evaluations(attemptId).forEach(e -> ai.computeIfAbsent(e.skill(), k -> new ArrayList<>()).add(new AiFeedback(e.questionId(), e.band(), e.result())));
        Map<String, TeacherFeedback> teacher = new LinkedHashMap<>();
        repo.reviews(attemptId).forEach(r -> teacher.put(r.skill(), new TeacherFeedback(r.criteria(), r.comment(), r.band())));
        List<String> skills = new ArrayList<>(ai.keySet());
        teacher.keySet().stream().filter(s -> !skills.contains(s)).forEach(skills::add);
        return skills.stream().map(s -> new ProductiveFeedback(s, ai.getOrDefault(s, List.of()), teacher.get(s))).toList();
    }

    @Transactional(readOnly = true)
    public Weakness weakness(String exam) {
        UUID user = me();
        String examCode = exam == null || exam.isBlank() ? null : exam.trim();
        List<TypeRate> rates = repo.typeRates(user, examCode);
        Instant now = clock.instant();
        Map<String, List<LessonRef>> open = new LinkedHashMap<>();
        Set<UUID> allowed = new java.util.HashSet<>();
        Set<UUID> refused = new java.util.HashSet<>();
        List<String> candidates = rates.stream().filter(t -> t.rate() < 1.0).map(TypeRate::typeCode).toList();
        for (ResultsRepository.Lesson l : repo.methodLessons(examCode, candidates, now)) {
            boolean ok = allowed.contains(l.courseId()) || (!refused.contains(l.courseId()) && entitlements.activeFor(user, l.courseId(), now));
            (ok ? allowed : refused).add(l.courseId());
            if (ok) {
                open.computeIfAbsent(l.typeCode(), k -> new ArrayList<>()).add(new LessonRef(l.courseId(), l.courseTitle(), l.lessonId(), l.title()));
            }
        }
        return new Weakness(examCode, repo.attemptsWithStats(user, examCode), rates, Recommendations.pick(rates, open, recommendationCount));
    }
}
