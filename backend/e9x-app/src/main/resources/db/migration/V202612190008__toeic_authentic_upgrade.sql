-- Authentic ETS TOEIC Learning & Exam Upgrade:
--   1. Adds official 2-block ETS TOEIC exam sections: LISTENING (45m, Parts 1-4) and READING (75m unified free-jump across Parts 5-6-7).
--   2. Adds learning_test_explanations(p_lesson, p_now) so LearningService can return per-question explanations once a learner PASSES a chapter test (or exhausts retakes).
--   3. Upgrades practice_mock_exams(p_exam) to exclude short 1-part/1-minute test fixtures so the Virtual Exam Hall lists only genuine multi-section official mock exams (>= 10 minutes).
--   4. Adds practice_bank_exercises_grouped(...) returning group_version_id so TOEIC Part 3, Part 4, Part 6, and Part 7 multi-question sets render together as an authentic ETS Question Set.

INSERT INTO exam_sections(exam_code, code, skill, position, item_count)
VALUES
  ('TOEIC', 'LISTENING', 'LISTENING', 8, 100),
  ('TOEIC', 'READING',   'READING',   9, 100)
ON CONFLICT (exam_code, code) DO NOTHING;

CREATE FUNCTION learning_test_explanations(p_lesson uuid, p_now timestamptz)
  RETURNS TABLE (question_version_id uuid, explanation text, transcript text)
  LANGUAGE sql STABLE SECURITY DEFINER SET search_path = pg_catalog, public, pg_temp AS $$
  SELECT DISTINCT i.question_version_id,
         q.explanation,
         COALESCE(q.answer_key ->> 'transcript', gv.solution ->> 'transcript') AS transcript
    FROM learning_lesson_open(p_lesson, p_now) o
    JOIN course_lessons l ON l.id = p_lesson AND l.kind = 'CHAPTER_TEST'
    JOIN test_part_groups g ON g.test_version_id = l.ref_id
    JOIN question_group_versions gv ON gv.id = g.group_version_id
    JOIN question_group_items i ON i.group_version_id = g.group_version_id
    JOIN question_versions q ON q.id = i.question_version_id
$$;

REVOKE ALL ON FUNCTION learning_test_explanations(uuid, timestamptz) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION learning_test_explanations(uuid, timestamptz) TO e9x_app;

CREATE OR REPLACE FUNCTION practice_mock_exams(p_exam text)
  RETURNS TABLE (
    test_id uuid,
    test_version_id uuid,
    exam_code text,
    variant text,
    title text,
    max_resumes integer,
    total_duration_sec integer,
    total_questions integer,
    sections jsonb
  )
  LANGUAGE sql STABLE SECURITY DEFINER SET search_path = pg_catalog, public, pg_temp AS $$
  WITH latest_published AS (
    SELECT DISTINCT ON (v.test_id)
           v.test_id,
           v.id AS test_version_id,
           v.exam_code,
           v.variant,
           v.title,
           COALESCE(v.max_resumes, 3)::integer AS max_resumes,
           v.updated_at
      FROM test_versions v
     WHERE v.owner_org_id IS NULL
       AND v.status = 'PUBLISHED'
       AND (p_exam IS NULL OR v.exam_code = p_exam)
     ORDER BY v.test_id, v.version_no DESC
  ),
  part_stats AS (
    SELECT p.test_version_id,
           p.position,
           p.section_code,
           es.skill,
           p.duration_sec,
           COUNT(qgi.question_version_id)::integer AS question_count
      FROM test_parts p
      JOIN latest_published lp ON lp.test_version_id = p.test_version_id
      JOIN exam_sections es ON es.exam_code = p.exam_code AND es.code = p.section_code
      LEFT JOIN test_part_groups tpg
             ON tpg.test_version_id = p.test_version_id
            AND tpg.part_position = p.position
      LEFT JOIN question_group_items qgi
             ON qgi.group_version_id = tpg.group_version_id
     GROUP BY p.test_version_id, p.position, p.section_code, es.skill, p.duration_sec
  ),
  aggregated AS (
    SELECT ps.test_version_id,
           SUM(ps.duration_sec)::integer AS total_duration_sec,
           SUM(ps.question_count)::integer AS total_questions,
           COUNT(*)::integer AS part_count,
           jsonb_agg(
             jsonb_build_object(
               'position', ps.position,
               'sectionCode', ps.section_code,
               'skill', ps.skill,
               'durationSec', ps.duration_sec,
               'questionCount', ps.question_count
             ) ORDER BY ps.position ASC
           ) AS sections
      FROM part_stats ps
     GROUP BY ps.test_version_id
  )
  SELECT lp.test_id,
         lp.test_version_id,
         lp.exam_code,
         lp.variant,
         lp.title,
         lp.max_resumes,
         ag.total_duration_sec,
         ag.total_questions,
         ag.sections
    FROM latest_published lp
    JOIN aggregated ag ON ag.test_version_id = lp.test_version_id
   WHERE ag.total_questions > 0
     AND ag.part_count >= 2
     AND ag.total_duration_sec >= 600
   ORDER BY CASE lp.exam_code
              WHEN 'TOEIC' THEN 1
              WHEN 'TOEIC_SW' THEN 2
              WHEN 'IELTS' THEN 3
              WHEN 'TOEFL' THEN 4
              WHEN 'VSTEP' THEN 5
              WHEN 'APTIS' THEN 6
              ELSE 9
            END ASC,
            ag.total_duration_sec DESC,
            ag.part_count DESC,
            lp.updated_at DESC
$$;

CREATE FUNCTION practice_bank_exercises_grouped(
  p_exam text,
  p_skill text,
  p_type text,
  p_auto_only boolean,
  p_limit integer
)
  RETURNS TABLE (
    version_id uuid,
    question_id uuid,
    exam_code text,
    section_code text,
    skill text,
    type_code text,
    type_name text,
    interaction_kind text,
    auto_scored boolean,
    points numeric,
    content jsonb,
    group_version_id uuid,
    group_position integer,
    group_content jsonb
  )
  LANGUAGE sql STABLE SECURITY DEFINER SET search_path = pg_catalog, public, pg_temp AS $$
  SELECT qv.id AS version_id,
         qv.question_id,
         qt.exam_code,
         qt.section_code,
         es.skill,
         qt.code AS type_code,
         qt.name AS type_name,
         qt.interaction_kind,
         ik.auto_scored,
         qv.points,
         qv.content,
         grp.group_version_id,
         grp.position AS group_position,
         grp.content AS group_content
    FROM question_versions qv
    JOIN question_types qt ON qt.code = qv.type_code AND qt.exam_code = qv.exam_code
    JOIN exam_sections es ON es.exam_code = qt.exam_code AND es.code = qt.section_code
    JOIN interaction_kinds ik ON ik.code = qt.interaction_kind
    LEFT JOIN LATERAL (
      SELECT qgv.id AS group_version_id, qgv.content, qgi.position
        FROM question_group_items qgi
        JOIN question_group_versions qgv ON qgv.id = qgi.group_version_id
       WHERE qgi.question_version_id = qv.id
         AND qgv.owner_org_id IS NULL
         AND qgv.status = 'PUBLISHED'
       ORDER BY qgv.version_no DESC
       LIMIT 1
    ) grp ON true
   WHERE qv.owner_org_id IS NULL
     AND qv.status = 'PUBLISHED'
     AND NOT EXISTS (
       SELECT 1
         FROM question_group_items qgi
         JOIN test_part_groups tpg ON tpg.group_version_id = qgi.group_version_id
         JOIN test_versions tv ON tv.id = tpg.test_version_id
        WHERE qgi.question_version_id = qv.id
          AND tv.status IN ('IN_REVIEW', 'PUBLISHED')
     )
     AND (p_exam IS NULL OR qt.exam_code = p_exam)
     AND (p_skill IS NULL OR es.skill = p_skill)
     AND (p_type IS NULL OR qt.code = p_type)
     AND (NOT COALESCE(p_auto_only, false) OR ik.auto_scored = true)
   ORDER BY qt.exam_code DESC, es.position ASC, grp.group_version_id ASC NULLS FIRST, grp.position ASC NULLS FIRST, qt.code ASC, qv.created_at ASC
   LIMIT LEAST(GREATEST(COALESCE(p_limit, 50), 1), 200)
$$;

REVOKE ALL ON FUNCTION practice_bank_exercises_grouped(text, text, text, boolean, integer) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION practice_bank_exercises_grouped(text, text, text, boolean, integer) TO e9x_app;
