-- Commercial Multi-Certificate Upgrade (All 6 Exam Systems: TOEIC, TOEIC_SW, IELTS, TOEFL, VSTEP, APTIS):
--   1. Enrich `results_attempt_question_contents(uuid)` with:
--      - `sample_answer` & `grading_notes` from `question_versions.answer_key` so learners reviewing Writing & Speaking
--        after submission immediately see official Band 8.5 / Score 200 / C1 model responses and rubric guidance.
--      - `has_recording` & `recording_size_bytes` joined from `speaking_recordings` so learners can verify and replay
--        their own recorded Speaking responses directly on ResultPage.

DROP FUNCTION IF EXISTS results_attempt_question_contents(uuid);

CREATE FUNCTION results_attempt_question_contents(p_attempt_id uuid)
  RETURNS TABLE (
    ord integer,
    section_code text,
    question_version_id uuid,
    question_id uuid,
    interaction_kind text,
    content jsonb,
    group_version_id uuid,
    group_position integer,
    group_content jsonb,
    group_transcript text,
    bookmarked boolean,
    sample_answer text,
    grading_notes text,
    has_recording boolean,
    recording_size_bytes bigint
  )
  LANGUAGE sql STABLE SECURITY DEFINER SET search_path = pg_catalog, public, pg_temp AS $$
  SELECT (row_number() OVER (ORDER BY tp.position ASC, tpg.position ASC, qgi.position ASC))::integer AS ord,
         tp.section_code,
         qv.id AS question_version_id,
         qv.question_id,
         qt.interaction_kind,
         qv.content,
         qgv.id AS group_version_id,
         qgi.position::integer AS group_position,
         qgv.content AS group_content,
         qgv.solution ->> 'transcript' AS group_transcript,
         COALESCE(nb.bookmarked, false) AS bookmarked,
         NULLIF(btrim(COALESCE(qv.answer_key ->> 'sampleAnswer', qv.answer_key ->> 'modelAnswer', '')), '') AS sample_answer,
         NULLIF(btrim(COALESCE(qv.answer_key ->> 'notes', qv.answer_key ->> 'rubric', '')), '') AS grading_notes,
         (sr.question_id IS NOT NULL) AS has_recording,
         sr.size_bytes AS recording_size_bytes
    FROM exam_attempts a
    JOIN attempt_gradings ag ON ag.attempt_id = a.id
    JOIN test_parts tp ON tp.test_version_id = a.test_version_id
    JOIN test_part_groups tpg ON tpg.test_version_id = tp.test_version_id AND tpg.part_position = tp.position
    JOIN question_group_versions qgv ON qgv.id = tpg.group_version_id
    JOIN question_group_items qgi ON qgi.group_version_id = qgv.id
    JOIN question_versions qv ON qv.id = qgi.question_version_id
    JOIN question_types qt ON qt.code = qv.type_code AND qt.exam_code = qv.exam_code
    LEFT JOIN learner_question_notebook nb
           ON nb.user_id = a.user_id
          AND nb.question_version_id = qv.id
    LEFT JOIN speaking_recordings sr
           ON sr.attempt_id = a.id
          AND sr.question_id = qv.question_id
   WHERE a.id = p_attempt_id
     AND a.user_id = e9x_current_user()
     AND a.status = 'SUBMITTED'
   ORDER BY tp.position ASC, tpg.position ASC, qgi.position ASC
$$;

REVOKE ALL ON FUNCTION results_attempt_question_contents(uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION results_attempt_question_contents(uuid) TO e9x_app;
