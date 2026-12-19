-- Public & Learner Virtual Exam Hall catalog function.
-- Security invariants:
--   1. Exposes ONLY PUBLISHED, English9x-owned (owner_org_id IS NULL) latest test_versions (zero tenant/private tests).
--   2. Returns ONLY structural metadata (sections, durations, question counts) — NEVER question content, stimulus, or answer keys.

CREATE FUNCTION practice_mock_exams(p_exam text)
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
   ORDER BY CASE lp.exam_code
              WHEN 'TOEIC' THEN 1
              WHEN 'TOEIC_SW' THEN 2
              WHEN 'IELTS' THEN 3
              WHEN 'TOEFL' THEN 4
              WHEN 'VSTEP' THEN 5
              WHEN 'APTIS' THEN 6
              ELSE 9
            END ASC,
            ag.part_count DESC,
            lp.updated_at DESC
$$;

REVOKE ALL ON FUNCTION practice_mock_exams(text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION practice_mock_exams(text) TO e9x_app;
