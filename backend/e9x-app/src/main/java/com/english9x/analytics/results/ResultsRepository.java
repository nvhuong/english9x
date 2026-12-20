package com.english9x.analytics.results;

import com.english9x.analytics.results.ResultsDtos.TypeRate;
import com.english9x.grading.api.DisplayedScores;
import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import java.sql.Timestamp;
import java.time.Instant;
import java.util.ArrayList;
import java.util.Collection;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.UUID;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Repository;

/**
 * SQL of the results screen, all on the request role: Row-Level Security answers for whose rows are visible.
 */
@Repository
class ResultsRepository {

    record Head(UUID id, UUID userId, UUID orgId, UUID testVersionId, String examCode, String status, String submitReason, boolean interrupted, Instant submittedAt) {}

    record TestMeta(String title, String variant) {}

    record Ai(UUID questionId, String skill, double band, JsonNode result) {}

    record Review(String skill, JsonNode criteria, String comment, double band) {}

    record Lesson(String typeCode, UUID courseId, String courseTitle, UUID lessonId, String title) {}

    record RecordingRow(String storagePath, String mimeType) {}

    record QuestionContentRow(
            int ord,
            String sectionCode,
            UUID questionVersionId,
            UUID questionId,
            String interactionKind,
            JsonNode content,
            UUID groupVersionId,
            Integer groupPosition,
            JsonNode groupContent,
            String groupTranscript,
            boolean bookmarked,
            String sampleAnswer,
            String gradingNotes,
            boolean hasRecording,
            Long recordingSizeBytes) {}

    private final JdbcTemplate jdbc;
    private final ObjectMapper json;

    ResultsRepository(JdbcTemplate jdbc, ObjectMapper json) {
        this.jdbc = jdbc;
        this.json = json;
    }

    Optional<Head> head(UUID attemptId, UUID userId) {
        return jdbc.query("select id, user_id, owner_org_id, test_version_id, exam_code, status, submit_reason, interrupted, submitted_at from exam_attempts where id = ? and user_id = ?",
                (rs, n) -> new Head(rs.getObject("id", UUID.class), rs.getObject("user_id", UUID.class), rs.getObject("owner_org_id", UUID.class),
                        rs.getObject("test_version_id", UUID.class), rs.getString("exam_code"), rs.getString("status"), rs.getString("submit_reason"),
                        rs.getBoolean("interrupted"), rs.getTimestamp("submitted_at") == null ? null : rs.getTimestamp("submitted_at").toInstant()),
                attemptId, userId).stream().findFirst();
    }

    List<Head> submittedAttempts(UUID userId, String examCode, int limit) {
        return jdbc.query("""
                select id, user_id, owner_org_id, test_version_id, exam_code, status, submit_reason, interrupted, submitted_at
                  from exam_attempts
                 where user_id = ?
                   and status = 'SUBMITTED'
                   and submitted_at is not null
                   and (?::text is null or exam_code = ?)
                 order by submitted_at desc, id
                 limit ?
                """,
                (rs, n) -> new Head(rs.getObject("id", UUID.class), rs.getObject("user_id", UUID.class), rs.getObject("owner_org_id", UUID.class),
                        rs.getObject("test_version_id", UUID.class), rs.getString("exam_code"), rs.getString("status"), rs.getString("submit_reason"),
                        rs.getBoolean("interrupted"), rs.getTimestamp("submitted_at").toInstant()),
                userId, examCode, examCode, limit);
    }

    Map<UUID, TestMeta> testMeta(Collection<UUID> testVersionIds) {
        Map<UUID, TestMeta> out = new LinkedHashMap<>();
        if (testVersionIds.isEmpty()) {
            return out;
        }
        jdbc.query(con -> {
            var ps = con.prepareStatement("select r_test_version_id, r_title, r_variant from results_my_attempt_titles(?)");
            ps.setArray(1, con.createArrayOf("uuid", testVersionIds.toArray()));
            return ps;
        }, rs -> {
            out.put(rs.getObject("r_test_version_id", UUID.class), new TestMeta(rs.getString("r_title"), rs.getString("r_variant")));
        });
        return out;
    }

    boolean graded(UUID attemptId) {
        return Boolean.TRUE.equals(jdbc.queryForObject("select exists (select 1 from attempt_gradings where attempt_id = ?)", Boolean.class, attemptId));
    }

    Optional<String> aiState(UUID attemptId) {
        return jdbc.queryForList("select state from ai_gradings where attempt_id = ?", String.class, attemptId).stream().findFirst();
    }

    List<String> skills(UUID attemptId) {
        return jdbc.queryForList("select skill from attempt_sections where attempt_id = ? and skill is not null group by skill order by min(position)", String.class, attemptId);
    }

    List<Stored> scores(UUID attemptId) {
        return jdbc.query("select skill, kind, source, raw, raw_max, scaled from scores where attempt_id = ?",
                (rs, n) -> new Stored(rs.getString("skill"), rs.getString("kind"), rs.getString("source"), dbl(rs.getBigDecimal("raw")), dbl(rs.getBigDecimal("raw_max")),
                        dbl(rs.getBigDecimal("scaled"))), attemptId);
    }

    record Stored(String skill, String kind, String source, Double raw, Double rawMax, Double scaled) {
        DisplayedScores.Candidate candidate() {
            return new DisplayedScores.Candidate(skill, kind, source, scaled == null ? 0 : scaled);
        }
    }

    private static Double dbl(java.math.BigDecimal v) {
        return v == null ? null : v.doubleValue();
    }

    List<Ai> evaluations(UUID attemptId) {
        return jdbc.query("""
                select e.question_id, s.skill, e.band, e.result::text as r
                  from ai_evaluations e
                  join attempt_questions q on q.attempt_id = e.attempt_id and q.question_id = e.question_id
                  join attempt_sections s on s.attempt_id = q.attempt_id and s.section_code = q.section_code
                 where e.attempt_id = ? and e.model <> 'none'
                 order by s.position, e.question_id
                """, (rs, n) -> new Ai(rs.getObject("question_id", UUID.class), rs.getString("skill"), rs.getBigDecimal("band").doubleValue(), tree(rs.getString("r"))), attemptId);
    }

    List<Review> reviews(UUID attemptId) {
        return jdbc.query("select skill, criteria::text as c, comment, band from teacher_reviews where attempt_id = ? order by skill",
                (rs, n) -> new Review(rs.getString("skill"), tree(rs.getString("c")), rs.getString("comment"), rs.getBigDecimal("band").doubleValue()), attemptId);
    }

    Map<String, String> typeNames() {
        Map<String, String> out = new LinkedHashMap<>();
        jdbc.query("select code, name from question_types", rs -> {
            out.put(rs.getString("code"), rs.getString("name"));
        });
        return out;
    }

    Map<UUID, QuestionContentRow> attemptQuestionContents(UUID attemptId) {
        Map<UUID, QuestionContentRow> out = new LinkedHashMap<>();
        jdbc.query("""
                select ord, section_code, question_version_id, question_id, interaction_kind,
                       content::text as c, group_version_id, group_position, group_content::text as gc,
                       group_transcript, bookmarked, sample_answer, grading_notes, has_recording, recording_size_bytes
                  from results_attempt_question_contents(?)
                """, rs -> {
            UUID qvid = rs.getObject("question_version_id", UUID.class);
            long recBytes = rs.getLong("recording_size_bytes");
            Long recSize = rs.wasNull() ? null : recBytes;
            out.put(qvid, new QuestionContentRow(
                    rs.getInt("ord"),
                    rs.getString("section_code"),
                    qvid,
                    rs.getObject("question_id", UUID.class),
                    rs.getString("interaction_kind"),
                    tree(rs.getString("c")),
                    rs.getObject("group_version_id", UUID.class),
                    (Integer) rs.getObject("group_position"),
                    tree(rs.getString("gc")),
                    rs.getString("group_transcript"),
                    rs.getBoolean("bookmarked"),
                    rs.getString("sample_answer"),
                    rs.getString("grading_notes"),
                    rs.getBoolean("has_recording"),
                    recSize));
        }, attemptId);
        return out;
    }

    Optional<RecordingRow> recording(UUID attemptId, UUID questionId, UUID userId) {
        return jdbc.query("""
                select sr.storage_path, sr.mime_type
                  from speaking_recordings sr
                  join exam_attempts a on a.id = sr.attempt_id
                 where sr.attempt_id = ?
                   and sr.question_id = ?
                   and sr.user_id = ?
                   and a.user_id = ?
                   and a.status = 'SUBMITTED'
                """,
                (rs, n) -> new RecordingRow(rs.getString("storage_path"), rs.getString("mime_type")),
                attemptId, questionId, userId, userId).stream().findFirst();
    }

    List<TypeRate> typeRates(UUID userId, String exam) {
        return jdbc.query("""
                select s.type_code, coalesce(t.name, s.type_code) as name, count(*) filter (where s.correct) as right_n, count(*) as total
                  from item_type_stats s left join question_types t on t.code = s.type_code
                 where s.user_id = ? and (?::text is null or s.exam_code = ?)
                 group by s.type_code, t.name
                 order by (count(*) filter (where s.correct))::float8 / count(*), count(*) desc, s.type_code
                """, (rs, n) -> {
            int right = rs.getInt("right_n");
            int total = rs.getInt("total");
            return new TypeRate(rs.getString("type_code"), rs.getString("name"), right, total, (double) right / total);
        }, userId, exam, exam);
    }

    List<TypeRate> typeRatesOf(UUID userId, UUID orgId) {
        return jdbc.query("select type_code, type_name, right_n, total from results_type_rates_of(?, ?)",
                (rs, n) -> new TypeRate(rs.getString("type_code"), rs.getString("type_name"), rs.getInt("right_n"), rs.getInt("total"),
                        (double) rs.getInt("right_n") / rs.getInt("total")), userId, orgId);
    }

    int attemptsWithStats(UUID userId, String exam) {
        Integer n = jdbc.queryForObject("select count(distinct attempt_id) from item_type_stats where user_id = ? and (?::text is null or exam_code = ?)", Integer.class, userId, exam, exam);
        return n == null ? 0 : n;
    }

    List<Lesson> methodLessons(String exam, List<String> types, Instant now) {
        if (types.isEmpty()) {
            return List.of();
        }
        List<Lesson> out = new ArrayList<>();
        jdbc.query("select type_code, course_id, course_title, course_lesson_id, lesson_title from results_method_lessons(?, ?::text[], ?)", rs -> {
            out.add(new Lesson(rs.getString("type_code"), rs.getObject("course_id", UUID.class), rs.getString("course_title"), rs.getObject("course_lesson_id", UUID.class),
                    rs.getString("lesson_title")));
        }, exam, types.toArray(new String[0]), Timestamp.from(now));
        return out;
    }

    private JsonNode tree(String text) {
        if (text == null) {
            return null;
        }
        try {
            return json.readTree(text);
        } catch (JsonProcessingException e) {
            throw new IllegalStateException("a stored JSON document cannot be read", e);
        }
    }
}
