package com.english9x.learning.internal;

import com.english9x.billing.api.Entitlements;
import com.english9x.content.media.api.MediaUrls;
import com.english9x.domain.scoring.Answer;
import com.english9x.domain.scoring.AnswerKey;
import com.english9x.domain.scoring.InteractionKind;
import com.english9x.domain.scoring.ItemResult;
import com.english9x.domain.scoring.ObjectiveScorers;
import com.english9x.grading.ai.api.AiGrader;
import com.english9x.grading.ai.api.AiResult;
import com.english9x.grading.ai.api.Response;
import com.english9x.grading.ai.api.SkillVersion;
import com.english9x.grading.ai.api.Task;
import com.english9x.learning.internal.PracticeBankDtos.BookmarkRequest;
import com.english9x.learning.internal.PracticeBankDtos.BookmarkState;
import com.english9x.learning.internal.PracticeBankDtos.MockExamSectionSummary;
import com.english9x.learning.internal.PracticeBankDtos.MockExamSummary;
import com.english9x.learning.internal.PracticeBankDtos.NotebookBucket;
import com.english9x.learning.internal.PracticeBankDtos.NotebookSummary;
import com.english9x.learning.internal.PracticeBankDtos.PracticeAiGradeRequest;
import com.english9x.learning.internal.PracticeBankDtos.PracticeAiGradeResult;
import com.english9x.learning.internal.PracticeBankDtos.PracticeCheckRequest;
import com.english9x.learning.internal.PracticeBankDtos.PracticeCheckResult;
import com.english9x.learning.internal.PracticeBankDtos.PracticeExerciseView;
import com.english9x.learning.internal.PracticeBankDtos.PracticeStimulus;
import com.english9x.learning.internal.PracticeBankDtos.PracticeTypeSummary;
import com.english9x.org.api.CurrentContextHolder;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import java.io.IOException;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.sql.Timestamp;
import java.time.Clock;
import java.time.Instant;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.HashSet;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Set;
import java.util.UUID;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * Database-backed Practice Exercise Bank over PUBLISHED English9x (owner_org_id IS NULL) questions.
 */
@Service
class PracticeBankService {

    private final JdbcTemplate jdbc;
    private final ObjectMapper json;
    private final MediaUrls mediaUrls;
    private final Entitlements entitlements;
    private final AiGrader aiGrader;
    private final Clock clock;

    PracticeBankService(JdbcTemplate jdbc, ObjectMapper json, MediaUrls mediaUrls, Entitlements entitlements, AiGrader aiGrader, Clock clock) {
        this.jdbc = jdbc;
        this.json = json;
        this.mediaUrls = mediaUrls;
        this.entitlements = entitlements;
        this.aiGrader = aiGrader;
        this.clock = clock;
    }

    @Transactional(readOnly = true)
    public List<MockExamSummary> mockExams(String examCode) {
        String exam = cleanUpper(examCode);
        UUID userId = CurrentContextHolder.current().map(CurrentContextHolder.Binding::userId).orElse(null);
        Set<String> entitledExams = new HashSet<>();
        Map<UUID, UUID> activeAttempts = new HashMap<>();
        if (userId != null) {
            Instant now = clock.instant();
            jdbc.query(
                    "select distinct c.id, c.exam_code from courses c join entitlements e on e.course_id = c.id where e.user_id = ?",
                    (rs) -> {
                        UUID courseId = rs.getObject(1, UUID.class);
                        String code = rs.getString(2);
                        if (!entitledExams.contains(code) && entitlements.activeFor(userId, courseId, now)) {
                            entitledExams.add(code);
                        }
                    },
                    userId);
            jdbc.query(
                    "select test_version_id, id from exam_attempts where user_id = ? and status = 'IN_PROGRESS'",
                    (rs) -> {
                        activeAttempts.put(rs.getObject(1, UUID.class), rs.getObject(2, UUID.class));
                    },
                    userId);
        }
        return jdbc.query(
                "select test_id, test_version_id, exam_code, variant, title, max_resumes, total_duration_sec, total_questions, sections::text "
                        + "from practice_mock_exams(?)",
                (rs, n) -> {
                    UUID tvId = rs.getObject("test_version_id", UUID.class);
                    String ex = rs.getString("exam_code");
                    JsonNode secArr = readJson(rs.getString("sections"));
                    List<MockExamSectionSummary> secs = new ArrayList<>();
                    if (secArr != null && secArr.isArray()) {
                        for (JsonNode item : secArr) {
                            secs.add(new MockExamSectionSummary(
                                    item.path("position").asInt(),
                                    item.path("sectionCode").asText(),
                                    item.path("skill").asText(),
                                    item.path("durationSec").asInt(),
                                    item.path("questionCount").asInt()));
                        }
                    }
                    return new MockExamSummary(
                            rs.getObject("test_id", UUID.class),
                            tvId,
                            ex,
                            rs.getString("variant"),
                            rs.getString("title"),
                            rs.getInt("max_resumes"),
                            rs.getInt("total_duration_sec"),
                            rs.getInt("total_questions"),
                            secs,
                            entitledExams.contains(ex),
                            activeAttempts.get(tvId));
                },
                exam);
    }

    @Transactional(readOnly = true)
    public List<PracticeTypeSummary> types() {
        return jdbc.query(
                "select code, exam_code, section_code, skill, section_position, interaction_kind, auto_scored, name, exercise_count from practice_bank_types()",
                (rs, n) -> new PracticeTypeSummary(
                        rs.getString("code"),
                        rs.getString("exam_code"),
                        rs.getString("section_code"),
                        rs.getString("skill"),
                        rs.getInt("section_position"),
                        rs.getString("interaction_kind"),
                        rs.getBoolean("auto_scored"),
                        rs.getString("name"),
                        rs.getLong("exercise_count")));
    }

    @Transactional(readOnly = true)
    public List<PracticeExerciseView> exercises(String examCode, String skill, String typeCode, boolean autoScoredOnly, Integer limit) {
        String exam = cleanUpper(examCode);
        String sk = cleanUpper(skill);
        String tp = cleanUpper(typeCode);
        int cap = limit == null ? 50 : Math.max(1, Math.min(200, limit));
        UUID userId = CurrentContextHolder.current().map(CurrentContextHolder.Binding::userId).orElse(null);
        Set<UUID> bookmarkedSet = new HashSet<>();
        if (userId != null) {
            jdbc.query(
                    "select question_version_id from learner_question_notebook where user_id = ? and bookmarked = true",
                    (rs) -> {
                        bookmarkedSet.add(rs.getObject(1, UUID.class));
                    },
                    userId);
        }
        return jdbc.query(
                "select version_id, question_id, exam_code, section_code, skill, type_code, type_name, interaction_kind, auto_scored, points, content::text, group_version_id, group_position, group_content::text "
                        + "from practice_bank_exercises_grouped(?, ?, ?, ?, ?)",
                (rs, n) -> mapExercise(rs, bookmarkedSet),
                exam, sk, tp, autoScoredOnly, cap);
    }

    @Transactional(readOnly = true)
    public NotebookSummary notebookSummary(String examCode) {
        CurrentContextHolder.current().orElseThrow(() -> new AccessDeniedException("no user"));
        String exam = cleanUpper(examCode);
        List<NotebookBucket> buckets = jdbc.query(
                "select exam_code, section_code, type_code, type_name, wrong_active, bookmarked_count, mastered_count from practice_notebook_summary(?)",
                (rs, n) -> new NotebookBucket(
                        rs.getString("exam_code"),
                        rs.getString("section_code"),
                        rs.getString("type_code"),
                        rs.getString("type_name"),
                        rs.getLong("wrong_active"),
                        rs.getLong("bookmarked_count"),
                        rs.getLong("mastered_count")),
                exam);
        long wrong = buckets.stream().mapToLong(NotebookBucket::wrongActive).sum();
        long starred = buckets.stream().mapToLong(NotebookBucket::bookmarkedCount).sum();
        long mastered = buckets.stream().mapToLong(NotebookBucket::masteredCount).sum();
        return new NotebookSummary(wrong, starred, mastered, buckets);
    }

    @Transactional(readOnly = true)
    public List<PracticeExerciseView> notebookExercises(
            String examCode,
            String sectionCode,
            String typeCode,
            String filter,
            UUID attemptId,
            Integer limit) {
        CurrentContextHolder.current().orElseThrow(() -> new AccessDeniedException("no user"));
        String exam = cleanUpper(examCode);
        String sec = cleanUpper(sectionCode);
        String tp = cleanUpper(typeCode);
        String flt = cleanUpper(filter);
        int cap = limit == null ? 100 : Math.max(1, Math.min(200, limit));
        return jdbc.query(
                "select version_id, question_id, exam_code, section_code, skill, type_code, type_name, interaction_kind, auto_scored, points, content::text, "
                        + "group_version_id, group_position, group_content::text, bookmarked, note, wrong_count, mastered, last_source "
                        + "from practice_notebook_exercises(?, ?, ?, ?, ?, ?)",
                (rs, n) -> mapNotebookExercise(rs),
                exam, sec, tp, flt, attemptId, cap);
    }

    @Transactional
    public BookmarkState toggleBookmark(BookmarkRequest req) {
        CurrentContextHolder.current().orElseThrow(() -> new AccessDeniedException("no user"));
        if (req == null || req.questionVersionId() == null) {
            throw LearningProblems.badRequest("practice-question-missing", "questionVersionId is required.");
        }
        List<BookmarkState> out = jdbc.query(
                "select bookmarked, note, wrong_count, mastered from practice_toggle_bookmark(?, ?, ?)",
                (rs, n) -> new BookmarkState(
                        req.questionVersionId(),
                        rs.getBoolean("bookmarked"),
                        rs.getString("note"),
                        rs.getInt("wrong_count"),
                        rs.getBoolean("mastered")),
                req.questionVersionId(),
                req.bookmarked(),
                req.note());
        if (out.isEmpty()) {
            throw LearningProblems.notFound();
        }
        return out.get(0);
    }

    @Transactional
    public PracticeCheckResult check(PracticeCheckRequest req) {
        if (req == null || req.questionVersionId() == null) {
            throw LearningProblems.badRequest("practice-question-missing", "questionVersionId is required.");
        }
        List<KeyRow> rows = jdbc.query(
                "select version_id, exam_code, type_code, interaction_kind, auto_scored, points, content::text, answer_key::text, explanation, group_transcript "
                        + "from practice_bank_key(?)",
                (rs, n) -> new KeyRow(
                        rs.getObject("version_id", UUID.class),
                        rs.getString("type_code"),
                        InteractionKind.valueOf(rs.getString("interaction_kind")),
                        rs.getBoolean("auto_scored"),
                        rs.getDouble("points"),
                        readJson(rs.getString("content")),
                        readJson(rs.getString("answer_key")),
                        rs.getString("explanation"),
                        rs.getString("group_transcript")),
                req.questionVersionId());
        if (rows.isEmpty()) {
            throw LearningProblems.notFound();
        }
        KeyRow key = rows.get(0);
        String transcript = textOrNull(key.answerKey().path("transcript"));
        if (transcript == null) {
            transcript = key.groupTranscript();
        }
        if (key.autoScored()) {
            AnswerKey domainKey = AnswerMapper.key(key.answerKey(), key.points(), key.versionId());
            ItemResult res = ObjectiveScorers.forKind(key.kind()).score(domainKey, AnswerMapper.answer(req.answer()));
            Boolean bookmarked = null;
            Integer wrongCount = null;
            Boolean mastered = null;
            Boolean newlyMastered = null;
            if (CurrentContextHolder.current().isPresent()) {
                String ansJson = req.answer() == null ? "null" : req.answer().toString();
                List<Object[]> nb = jdbc.query(
                        "select bookmarked, wrong_count, mastered, newly_mastered from practice_record_outcome(?, ?, ?::jsonb, 'PRACTICE')",
                        (rs, n) -> new Object[] {
                                rs.getBoolean("bookmarked"),
                                rs.getInt("wrong_count"),
                                rs.getBoolean("mastered"),
                                rs.getBoolean("newly_mastered")},
                        key.versionId(),
                        res.correct(),
                        ansJson);
                if (!nb.isEmpty()) {
                    bookmarked = (Boolean) nb.get(0)[0];
                    wrongCount = (Integer) nb.get(0)[1];
                    mastered = (Boolean) nb.get(0)[2];
                    newlyMastered = (Boolean) nb.get(0)[3];
                }
            }
            return new PracticeCheckResult(
                    res.correct(),
                    res.earned(),
                    key.points(),
                    true,
                    AnswerMapper.display(key.answerKey()),
                    key.explanation(),
                    transcript,
                    null,
                    null,
                    bookmarked,
                    wrongCount,
                    mastered,
                    newlyMastered);
        }
        Answer ans = AnswerMapper.answer(req.answer());
        String text = String.join(" ", ans.values()).trim();
        int words = text.isEmpty() ? 0 : text.split("\\s+").length;
        int minWords = key.content().path("minWords").isInt()
                ? key.content().path("minWords").asInt()
                : (key.kind() == InteractionKind.ESSAY ? 150 : 15);
        boolean meetsTarget = words >= minWords;
        String sample = textOrNull(key.answerKey().path("sampleAnswer"));
        String notes = textOrNull(key.answerKey().path("notes"));
        String combinedExplanation = key.explanation() != null ? key.explanation() : notes;
        String targetLabel = "Tối thiểu " + minWords + " từ (bạn đã nhập " + words + " từ)";
        return new PracticeCheckResult(
                meetsTarget,
                meetsTarget ? key.points() : 0.0,
                key.points(),
                false,
                targetLabel,
                combinedExplanation,
                transcript,
                sample,
                words,
                null,
                null,
                null,
                null);
    }

    @Transactional(readOnly = true)
    public PracticeAiGradeResult aiGrade(PracticeAiGradeRequest req) {
        UUID userId = CurrentContextHolder.current().orElseThrow(() -> new AccessDeniedException("no user")).userId();
        if (req == null || req.questionVersionId() == null) {
            throw LearningProblems.badRequest("practice-question-missing", "questionVersionId is required.");
        }
        String text = req.text() == null ? "" : req.text().strip();
        if (text.isEmpty()) {
            throw LearningProblems.badRequest("practice-answer-empty", "Hãy nhập bài làm trước khi yêu cầu AI chấm.");
        }
        Instant now = clock.instant();
        if (!entitlements.hasActiveAi(userId, now)) {
            throw LearningProblems.aiPackageRequired();
        }
        List<KeyRow> rows = jdbc.query(
                "select version_id, exam_code, type_code, interaction_kind, auto_scored, points, content::text, answer_key::text, explanation, group_transcript "
                        + "from practice_bank_key(?)",
                (rs, n) -> new KeyRow(
                        rs.getObject("version_id", UUID.class),
                        rs.getString("type_code"),
                        InteractionKind.valueOf(rs.getString("interaction_kind")),
                        rs.getBoolean("auto_scored"),
                        rs.getDouble("points"),
                        readJson(rs.getString("content")),
                        readJson(rs.getString("answer_key")),
                        rs.getString("explanation"),
                        rs.getString("group_transcript")),
                req.questionVersionId());
        if (rows.isEmpty()) {
            throw LearningProblems.notFound();
        }
        KeyRow key = rows.get(0);
        if (key.autoScored()) {
            throw LearningProblems.badRequest("practice-not-productive", "Dạng bài trắc nghiệm này đã có chấm tự động miễn phí.");
        }
        List<SkillVersion> skills = jdbc.query(
                "select r_version_id, r_rubric, r_criteria::text, r_prompt_template, r_samples::text, r_result_schema::text "
                        + "from practice_published_grading_skill(?, ?)",
                (rs, n) -> new SkillVersion(
                        rs.getObject(1, UUID.class),
                        rs.getString(2),
                        readJson(rs.getString(3)),
                        rs.getString(4),
                        readJson(rs.getString(5)),
                        readJson(rs.getString(6))),
                key.typeCode(),
                Timestamp.from(now));
        if (skills.isEmpty()) {
            throw LearningProblems.rejected("ai-skill-not-published",
                    "Chưa có rubric AI được xuất bản cho dạng bài " + key.typeCode());
        }
        StringBuilder promptOut = new StringBuilder();
        for (String f : new String[] {"prompt", "topic", "title", "instructions"}) {
            if (key.content().path(f).isTextual()) {
                promptOut.append(key.content().path(f).asText()).append('\n');
            }
        }
        String taskPrompt = promptOut.length() == 0 ? key.content().toString() : promptOut.toString().strip();
        AiResult res = aiGrader.grade(skills.get(0), new Task(key.typeCode(), taskPrompt), new Response.Text(text));
        return new PracticeAiGradeResult(res.band(), res.model(), res.result());
    }

    private PracticeExerciseView mapExercise(ResultSet rs, Set<UUID> bookmarkedSet) throws SQLException {
        JsonNode content = readJson(rs.getString("content"));
        String groupRaw = rs.getString("group_content");
        JsonNode group = groupRaw == null ? null : readJson(groupRaw);
        String audioUrl = signedMedia(content, "audioMediaId");
        String imageUrl = signedMedia(content, "imageMediaId");
        PracticeStimulus stimulus = null;
        if (group != null && group.isObject()) {
            stimulus = new PracticeStimulus(
                    textOrNull(group.path("title")),
                    textOrNull(group.path("instructions")),
                    textOrNull(group.path("passage")),
                    signedMedia(group, "audioMediaId"),
                    signedMedia(group, "imageMediaId"));
        }
        UUID versionId = rs.getObject("version_id", UUID.class);
        return new PracticeExerciseView(
                versionId,
                rs.getObject("question_id", UUID.class),
                rs.getString("exam_code"),
                rs.getString("section_code"),
                rs.getString("skill"),
                rs.getString("type_code"),
                rs.getString("type_name"),
                rs.getString("interaction_kind"),
                rs.getBoolean("auto_scored"),
                rs.getBigDecimal("points"),
                content,
                audioUrl,
                imageUrl,
                stimulus,
                rs.getObject("group_version_id", UUID.class),
                (Integer) rs.getObject("group_position"),
                bookmarkedSet.contains(versionId),
                null,
                null,
                null,
                null);
    }

    private PracticeExerciseView mapNotebookExercise(ResultSet rs) throws SQLException {
        JsonNode content = readJson(rs.getString("content"));
        String groupRaw = rs.getString("group_content");
        JsonNode group = groupRaw == null ? null : readJson(groupRaw);
        String audioUrl = signedMedia(content, "audioMediaId");
        String imageUrl = signedMedia(content, "imageMediaId");
        PracticeStimulus stimulus = null;
        if (group != null && group.isObject()) {
            stimulus = new PracticeStimulus(
                    textOrNull(group.path("title")),
                    textOrNull(group.path("instructions")),
                    textOrNull(group.path("passage")),
                    signedMedia(group, "audioMediaId"),
                    signedMedia(group, "imageMediaId"));
        }
        return new PracticeExerciseView(
                rs.getObject("version_id", UUID.class),
                rs.getObject("question_id", UUID.class),
                rs.getString("exam_code"),
                rs.getString("section_code"),
                rs.getString("skill"),
                rs.getString("type_code"),
                rs.getString("type_name"),
                rs.getString("interaction_kind"),
                rs.getBoolean("auto_scored"),
                rs.getBigDecimal("points"),
                content,
                audioUrl,
                imageUrl,
                stimulus,
                rs.getObject("group_version_id", UUID.class),
                (Integer) rs.getObject("group_position"),
                rs.getBoolean("bookmarked"),
                rs.getString("note"),
                rs.getInt("wrong_count"),
                rs.getBoolean("mastered"),
                rs.getString("last_source"));
    }

    private String signedMedia(JsonNode node, String field) {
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

    private JsonNode readJson(String raw) {
        try {
            return json.readTree(raw);
        } catch (IOException e) {
            throw new IllegalStateException("corrupt JSON in practice bank", e);
        }
    }

    private static String textOrNull(JsonNode n) {
        if (n == null || !n.isTextual()) {
            return null;
        }
        String s = n.asText().trim();
        return s.isEmpty() ? null : s;
    }

    private static String cleanUpper(String v) {
        if (v == null || v.isBlank()) {
            return null;
        }
        return v.trim().toUpperCase(Locale.ROOT);
    }

    private record KeyRow(
            UUID versionId,
            String typeCode,
            InteractionKind kind,
            boolean autoScored,
            double points,
            JsonNode content,
            JsonNode answerKey,
            String explanation,
            String groupTranscript) {}
}
