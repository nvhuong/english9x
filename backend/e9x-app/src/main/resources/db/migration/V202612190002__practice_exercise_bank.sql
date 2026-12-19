-- Public English9x Practice Exercise Bank functions.
-- Security invariants:
--   1. Only PUBLISHED English9x-owned (owner_org_id IS NULL) questions are exposed. Tenant/center questions (owner_org_id IS NOT NULL) are strictly excluded.
--   2. Question versions attached to any IN_REVIEW or PUBLISHED test_versions (official/chapter tests) are excluded so exam-room answer keys can never be queried here.
--   3. Listing functions return ONLY the content side (never answer_key, explanation, or solution).
--   4. practice_bank_key returns the solution side ONLY when checking a single submitted practice exercise that satisfies (1) and (2).

CREATE FUNCTION practice_bank_types()
  RETURNS TABLE (
    code text,
    exam_code text,
    section_code text,
    skill text,
    section_position integer,
    interaction_kind text,
    auto_scored boolean,
    name text,
    exercise_count bigint
  )
  LANGUAGE sql STABLE SECURITY DEFINER SET search_path = pg_catalog, public, pg_temp AS $$
  SELECT qt.code,
         qt.exam_code,
         qt.section_code,
         es.skill,
         es.position,
         qt.interaction_kind,
         ik.auto_scored,
         qt.name,
         COALESCE(c.cnt, 0)::bigint AS exercise_count
    FROM question_types qt
    JOIN exam_sections es ON es.exam_code = qt.exam_code AND es.code = qt.section_code
    JOIN interaction_kinds ik ON ik.code = qt.interaction_kind
    LEFT JOIN (
      SELECT qv.type_code, count(*)::bigint AS cnt
        FROM question_versions qv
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
       GROUP BY qv.type_code
    ) c ON c.type_code = qt.code
   ORDER BY qt.exam_code DESC, es.position ASC, qt.code ASC
$$;

CREATE FUNCTION practice_bank_exercises(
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
         grp.content AS group_content
    FROM question_versions qv
    JOIN question_types qt ON qt.code = qv.type_code AND qt.exam_code = qv.exam_code
    JOIN exam_sections es ON es.exam_code = qt.exam_code AND es.code = qt.section_code
    JOIN interaction_kinds ik ON ik.code = qt.interaction_kind
    LEFT JOIN LATERAL (
      SELECT qgv.content, qgi.position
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
   ORDER BY qt.exam_code DESC, es.position ASC, qt.code ASC, grp.position ASC NULLS LAST, qv.created_at ASC
   LIMIT LEAST(GREATEST(COALESCE(p_limit, 50), 1), 200)
$$;

CREATE FUNCTION practice_bank_key(p_version_id uuid)
  RETURNS TABLE (
    version_id uuid,
    exam_code text,
    type_code text,
    interaction_kind text,
    auto_scored boolean,
    points numeric,
    content jsonb,
    answer_key jsonb,
    explanation text,
    group_transcript text
  )
  LANGUAGE sql STABLE SECURITY DEFINER SET search_path = pg_catalog, public, pg_temp AS $$
  SELECT qv.id AS version_id,
         qv.exam_code,
         qv.type_code,
         qt.interaction_kind,
         ik.auto_scored,
         qv.points,
         qv.content,
         qv.answer_key,
         qv.explanation,
         grp.transcript AS group_transcript
    FROM question_versions qv
    JOIN question_types qt ON qt.code = qv.type_code AND qt.exam_code = qv.exam_code
    JOIN interaction_kinds ik ON ik.code = qt.interaction_kind
    LEFT JOIN LATERAL (
      SELECT qgv.solution ->> 'transcript' AS transcript
        FROM question_group_items qgi
        JOIN question_group_versions qgv ON qgv.id = qgi.group_version_id
       WHERE qgi.question_version_id = qv.id
         AND qgv.owner_org_id IS NULL
         AND qgv.status = 'PUBLISHED'
       ORDER BY qgv.version_no DESC
       LIMIT 1
    ) grp ON true
   WHERE qv.id = p_version_id
     AND qv.owner_org_id IS NULL
     AND qv.status = 'PUBLISHED'
     AND NOT EXISTS (
       SELECT 1
         FROM question_group_items qgi
         JOIN test_part_groups tpg ON tpg.group_version_id = qgi.group_version_id
         JOIN test_versions tv ON tv.id = tpg.test_version_id
        WHERE qgi.question_version_id = qv.id
          AND tv.status IN ('IN_REVIEW', 'PUBLISHED')
     )
$$;

REVOKE ALL ON FUNCTION practice_bank_types(), practice_bank_exercises(text, text, text, boolean, integer), practice_bank_key(uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION practice_bank_types(), practice_bank_exercises(text, text, text, boolean, integer), practice_bank_key(uuid) TO e9x_app;
