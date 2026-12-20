-- Commercial TOEIC Production Upgrade (4 Pillars):
--   1. Post-Exam Question-by-Question Detailed Review (content, stimulus, passage, replayable audio & zoomable images for SUBMITTED & GRADED attempts)
--      + Exam Image Media Access Policy (`exam_has_image_media`) so images in newly imported virtual exams render cleanly in ExamRoom.
--   2. Learner Mistake Notebook & Bookmarks (`learner_question_notebook`) + Smart Retry (`practice_notebook_*`, `practice_record_outcome`, `practice_toggle_bookmark`)
--      unifying wrong answers across Virtual Mock Exams (`item_type_stats`), Practice Arena, and Bookmarks.
--   3. Bulk Exam & TOEIC Pack Importer (`cms_register_imported_media`, `cms_import_exam_pack`) allowing AUTHOR / REVIEWER / SYS_ADMIN to upload
--      JSON/CSV + ZIP (.mp3/.png) directly to MinIO + PostgreSQL and publish multi-part exams in one atomic transaction.

-- ============================================================================
-- 1. EXAM IMAGE ACCESS & POST-EXAM QUESTION CONTENT REVIEW
-- ============================================================================

CREATE OR REPLACE FUNCTION exam_has_image_media(p_media uuid) RETURNS boolean
  LANGUAGE sql STABLE SECURITY DEFINER SET search_path = pg_catalog, public, pg_temp AS $$
  SELECT COALESCE(
    e9x_current_user() IS NOT NULL
    AND EXISTS (
      SELECT 1
        FROM media_assets ma
       WHERE ma.id = p_media
         AND ma.kind = 'IMAGE'
    )
    AND EXISTS (
      SELECT 1
        FROM exam_attempts a
        JOIN test_part_groups tpg ON tpg.test_version_id = a.test_version_id
        JOIN question_group_versions qgv ON qgv.id = tpg.group_version_id
       WHERE a.user_id = e9x_current_user()
         AND a.status IN ('IN_PROGRESS', 'SUBMITTED')
         AND (
           position(p_media::text IN qgv.content::text) > 0
           OR EXISTS (
             SELECT 1
               FROM question_group_items qgi
               JOIN question_versions qv ON qv.id = qgi.question_version_id
              WHERE qgi.group_version_id = qgv.id
                AND position(p_media::text IN qv.content::text) > 0
           )
         )
    ),
    false
  )
$$;

REVOKE ALL ON FUNCTION exam_has_image_media(uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION exam_has_image_media(uuid) TO e9x_app;

-- ============================================================================
-- 2. LEARNER MISTAKE NOTEBOOK & BOOKMARKS
-- ============================================================================

CREATE TABLE IF NOT EXISTS learner_question_notebook (
  user_id             uuid        NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  question_version_id uuid        NOT NULL REFERENCES question_versions(id) ON DELETE CASCADE,
  question_id         uuid        NOT NULL REFERENCES questions(id) ON DELETE CASCADE,
  exam_code           text        NOT NULL REFERENCES exams(code),
  section_code        text        NOT NULL,
  type_code           text        NOT NULL REFERENCES question_types(code),
  bookmarked          boolean     NOT NULL DEFAULT false,
  note                text,
  wrong_count         integer     NOT NULL DEFAULT 0 CHECK (wrong_count >= 0),
  right_streak        integer     NOT NULL DEFAULT 0 CHECK (right_streak >= 0),
  mastered            boolean     NOT NULL DEFAULT false,
  last_wrong_answer   jsonb,
  last_source         text        NOT NULL DEFAULT 'PRACTICE',
  last_practiced_at   timestamptz NOT NULL DEFAULT now(),
  created_at          timestamptz NOT NULL DEFAULT now(),
  updated_at          timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, question_version_id)
);

CREATE INDEX IF NOT EXISTS learner_question_notebook_user_exam_idx
  ON learner_question_notebook (user_id, exam_code, section_code, updated_at DESC);

ALTER TABLE learner_question_notebook ENABLE ROW LEVEL SECURITY;

CREATE POLICY learner_question_notebook_own ON learner_question_notebook
  FOR ALL TO e9x_app
  USING (user_id = e9x_current_user())
  WITH CHECK (user_id = e9x_current_user());

GRANT SELECT, INSERT, UPDATE, DELETE ON learner_question_notebook TO e9x_app;

-- Content & stimulus lookup for a learner's own SUBMITTED & GRADED exam attempt (post-exam review).
CREATE OR REPLACE FUNCTION results_attempt_question_contents(p_attempt_id uuid)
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
    bookmarked boolean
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
         COALESCE(nb.bookmarked, false) AS bookmarked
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
   WHERE a.id = p_attempt_id
     AND a.user_id = e9x_current_user()
     AND a.status = 'SUBMITTED'
   ORDER BY tp.position ASC, tpg.position ASC, qgi.position ASC
$$;

REVOKE ALL ON FUNCTION results_attempt_question_contents(uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION results_attempt_question_contents(uuid) TO e9x_app;

-- Helper predicate: may the current user practice / bookmark a specific question_version_id?
-- True iff it is a public Practice Bank question OR the current user already completed & graded an exam attempt containing it.
CREATE OR REPLACE FUNCTION practice_user_may_access_question(p_version_id uuid) RETURNS boolean
  LANGUAGE sql STABLE SECURITY DEFINER SET search_path = pg_catalog, public, pg_temp AS $$
  SELECT EXISTS (
    SELECT 1
      FROM question_versions qv
     WHERE qv.id = p_version_id
       AND qv.owner_org_id IS NULL
       AND qv.status IN ('PUBLISHED', 'ARCHIVED')
       AND (
         NOT EXISTS (
           SELECT 1
             FROM question_group_items qgi
             JOIN test_part_groups tpg ON tpg.group_version_id = qgi.group_version_id
             JOIN test_versions tv ON tv.id = tpg.test_version_id
            WHERE qgi.question_version_id = qv.id
              AND tv.status IN ('IN_REVIEW', 'PUBLISHED')
         )
         OR (
           e9x_current_user() IS NOT NULL
           AND (
             EXISTS (
               SELECT 1
                 FROM item_type_stats s
                WHERE s.user_id = e9x_current_user()
                  AND s.question_version_id = qv.id
             )
             OR EXISTS (
               SELECT 1
                 FROM exam_attempts a
                 JOIN attempt_gradings ag ON ag.attempt_id = a.id
                 JOIN attempt_questions aq ON aq.attempt_id = a.id
                WHERE a.user_id = e9x_current_user()
                  AND a.status = 'SUBMITTED'
                  AND aq.question_version_id = qv.id
             )
           )
         )
       )
  )
$$;

REVOKE ALL ON FUNCTION practice_user_may_access_question(uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION practice_user_may_access_question(uuid) TO e9x_app;

-- Upgrade practice_bank_key so learners retrying wrong questions from their ALREADY-GRADED mock exams can check their answers!
CREATE OR REPLACE FUNCTION practice_bank_key(p_version_id uuid)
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
         AND qgv.status IN ('PUBLISHED', 'ARCHIVED')
       ORDER BY qgv.version_no DESC
       LIMIT 1
    ) grp ON true
   WHERE qv.id = p_version_id
     AND practice_user_may_access_question(qv.id)
$$;

-- Record practice check outcome into learner_question_notebook (auto-logs wrong answers & marks mastered on retry success).
CREATE OR REPLACE FUNCTION practice_record_outcome(
  p_version_id uuid,
  p_correct boolean,
  p_answer jsonb,
  p_source text
)
  RETURNS TABLE (
    bookmarked boolean,
    wrong_count integer,
    mastered boolean,
    newly_mastered boolean
  )
  LANGUAGE plpgsql SECURITY DEFINER SET search_path = pg_catalog, public, pg_temp AS $$
DECLARE
  v_user uuid := e9x_current_user();
  v_qid uuid;
  v_exam text;
  v_sec text;
  v_type text;
  v_existing learner_question_notebook%ROWTYPE;
  v_had_exam_wrong boolean := false;
  v_bookmarked boolean := false;
  v_wrong integer := 0;
  v_mastered boolean := false;
  v_newly boolean := false;
BEGIN
  IF v_user IS NULL OR NOT practice_user_may_access_question(p_version_id) THEN
    RETURN QUERY SELECT false, 0, false, false;
    RETURN;
  END IF;

  SELECT qv.question_id, qt.exam_code, qt.section_code, qt.code
    INTO v_qid, v_exam, v_sec, v_type
    FROM question_versions qv
    JOIN question_types qt ON qt.code = qv.type_code AND qt.exam_code = qv.exam_code
   WHERE qv.id = p_version_id;

  IF NOT FOUND THEN
    RETURN QUERY SELECT false, 0, false, false;
    RETURN;
  END IF;

  SELECT * INTO v_existing
    FROM learner_question_notebook nb
   WHERE nb.user_id = v_user
     AND nb.question_version_id = p_version_id;

  IF NOT FOUND THEN
    SELECT EXISTS (
      SELECT 1
        FROM item_type_stats s
       WHERE s.user_id = v_user
         AND s.question_version_id = p_version_id
         AND NOT s.correct
    ) INTO v_had_exam_wrong;
  END IF;

  IF NOT p_correct THEN
    INSERT INTO learner_question_notebook (
      user_id, question_version_id, question_id, exam_code, section_code, type_code,
      bookmarked, wrong_count, right_streak, mastered, last_wrong_answer, last_source, last_practiced_at, updated_at
    ) VALUES (
      v_user, p_version_id, v_qid, v_exam, v_sec, v_type,
      false, CASE WHEN v_had_exam_wrong THEN 2 ELSE 1 END, 0, false, p_answer, COALESCE(p_source, 'PRACTICE'), now(), now()
    )
    ON CONFLICT (user_id, question_version_id) DO UPDATE
       SET wrong_count = learner_question_notebook.wrong_count + 1,
           right_streak = 0,
           mastered = false,
           last_wrong_answer = EXCLUDED.last_wrong_answer,
           last_source = EXCLUDED.last_source,
           last_practiced_at = now(),
           updated_at = now()
    RETURNING learner_question_notebook.bookmarked, learner_question_notebook.wrong_count, learner_question_notebook.mastered
      INTO v_bookmarked, v_wrong, v_mastered;
  ELSE
    IF v_existing.question_version_id IS NOT NULL THEN
      v_newly := (v_existing.wrong_count > 0 AND NOT v_existing.mastered);
      UPDATE learner_question_notebook nb
         SET right_streak = nb.right_streak + 1,
             mastered = CASE WHEN nb.wrong_count > 0 THEN true ELSE nb.mastered END,
             last_practiced_at = now(),
             updated_at = now()
       WHERE nb.user_id = v_user
         AND nb.question_version_id = p_version_id
      RETURNING nb.bookmarked, nb.wrong_count, nb.mastered
        INTO v_bookmarked, v_wrong, v_mastered;
    ELSIF v_had_exam_wrong THEN
      v_newly := true;
      INSERT INTO learner_question_notebook (
        user_id, question_version_id, question_id, exam_code, section_code, type_code,
        bookmarked, wrong_count, right_streak, mastered, last_source, last_practiced_at, updated_at
      ) VALUES (
        v_user, p_version_id, v_qid, v_exam, v_sec, v_type,
        false, 1, 1, true, 'MOCK_EXAM', now(), now()
      )
      RETURNING learner_question_notebook.bookmarked, learner_question_notebook.wrong_count, learner_question_notebook.mastered
        INTO v_bookmarked, v_wrong, v_mastered;
    END IF;
  END IF;

  RETURN QUERY SELECT COALESCE(v_bookmarked, false), COALESCE(v_wrong, 0), COALESCE(v_mastered, false), COALESCE(v_newly, false);
END $$;

REVOKE ALL ON FUNCTION practice_record_outcome(uuid, boolean, jsonb, text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION practice_record_outcome(uuid, boolean, jsonb, text) TO e9x_app;

-- Bookmark / Note toggle for any accessible question (Practice Bank or already-graded Mock Exam).
CREATE OR REPLACE FUNCTION practice_toggle_bookmark(
  p_version_id uuid,
  p_bookmarked boolean,
  p_note text
)
  RETURNS TABLE (
    bookmarked boolean,
    note text,
    wrong_count integer,
    mastered boolean
  )
  LANGUAGE plpgsql SECURITY DEFINER SET search_path = pg_catalog, public, pg_temp AS $$
DECLARE
  v_user uuid := e9x_current_user();
  v_qid uuid;
  v_exam text;
  v_sec text;
  v_type text;
  v_exam_wrongs integer := 0;
BEGIN
  IF v_user IS NULL THEN
    RAISE EXCEPTION 'authentication required' USING ERRCODE = '42501';
  END IF;
  IF NOT practice_user_may_access_question(p_version_id) THEN
    RAISE EXCEPTION 'question not accessible for notebook' USING ERRCODE = '42501';
  END IF;

  SELECT qv.question_id, qt.exam_code, qt.section_code, qt.code
    INTO v_qid, v_exam, v_sec, v_type
    FROM question_versions qv
    JOIN question_types qt ON qt.code = qv.type_code AND qt.exam_code = qv.exam_code
   WHERE qv.id = p_version_id;

  SELECT COUNT(*)::integer INTO v_exam_wrongs
    FROM item_type_stats s
   WHERE s.user_id = v_user
     AND s.question_version_id = p_version_id
     AND NOT s.correct;

  RETURN QUERY
  INSERT INTO learner_question_notebook (
    user_id, question_version_id, question_id, exam_code, section_code, type_code,
    bookmarked, note, wrong_count, mastered, last_source, updated_at
  ) VALUES (
    v_user, p_version_id, v_qid, v_exam, v_sec, v_type,
    COALESCE(p_bookmarked, true), NULLIF(btrim(p_note), ''), v_exam_wrongs, false, 'BOOKMARK', now()
  )
  ON CONFLICT (user_id, question_version_id) DO UPDATE
     SET bookmarked = COALESCE(p_bookmarked, NOT learner_question_notebook.bookmarked),
         note = CASE WHEN p_note IS NULL THEN learner_question_notebook.note ELSE NULLIF(btrim(p_note), '') END,
         updated_at = now()
  RETURNING learner_question_notebook.bookmarked,
            learner_question_notebook.note,
            learner_question_notebook.wrong_count,
            learner_question_notebook.mastered;
END $$;

REVOKE ALL ON FUNCTION practice_toggle_bookmark(uuid, boolean, text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION practice_toggle_bookmark(uuid, boolean, text) TO e9x_app;

-- Unified summary of Mistake Notebook & Bookmarks combining learner_question_notebook + unmastered wrong item_type_stats.
CREATE OR REPLACE FUNCTION practice_notebook_summary(p_exam text)
  RETURNS TABLE (
    exam_code text,
    section_code text,
    type_code text,
    type_name text,
    wrong_active bigint,
    bookmarked_count bigint,
    mastered_count bigint
  )
  LANGUAGE sql STABLE SECURITY DEFINER SET search_path = pg_catalog, public, pg_temp AS $$
  WITH exam_wrongs AS (
    SELECT s.question_version_id,
           COUNT(*)::integer AS stat_wrong_count,
           MAX(a.submitted_at) AS last_at
      FROM item_type_stats s
      JOIN exam_attempts a ON a.id = s.attempt_id
     WHERE s.user_id = e9x_current_user()
       AND NOT s.correct
     GROUP BY s.question_version_id
  ),
  merged AS (
    SELECT COALESCE(nb.question_version_id, ew.question_version_id) AS qvid,
           COALESCE(nb.bookmarked, false) AS bookmarked,
           GREATEST(COALESCE(nb.wrong_count, 0), COALESCE(ew.stat_wrong_count, 0)) AS wrong_count,
           COALESCE(nb.mastered, false) AS mastered
      FROM learner_question_notebook nb
      FULL OUTER JOIN exam_wrongs ew
        ON nb.question_version_id = ew.question_version_id
     WHERE (nb.user_id = e9x_current_user() OR nb.user_id IS NULL)
  )
  SELECT qt.exam_code,
         qt.section_code,
         qt.code AS type_code,
         qt.name AS type_name,
         COUNT(*) FILTER (WHERE m.wrong_count > 0 AND NOT m.mastered)::bigint AS wrong_active,
         COUNT(*) FILTER (WHERE m.bookmarked)::bigint AS bookmarked_count,
         COUNT(*) FILTER (WHERE m.wrong_count > 0 AND m.mastered)::bigint AS mastered_count
    FROM merged m
    JOIN question_versions qv ON qv.id = m.qvid
    JOIN question_types qt ON qt.code = qv.type_code AND qt.exam_code = qv.exam_code
    JOIN exam_sections es ON es.exam_code = qt.exam_code AND es.code = qt.section_code
   WHERE e9x_current_user() IS NOT NULL
     AND (p_exam IS NULL OR qt.exam_code = p_exam)
     AND (m.wrong_count > 0 OR m.bookmarked)
   GROUP BY qt.exam_code, qt.section_code, qt.code, qt.name, es.position
   ORDER BY qt.exam_code ASC, es.position ASC, qt.code ASC
$$;

REVOKE ALL ON FUNCTION practice_notebook_summary(text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION practice_notebook_summary(text) TO e9x_app;

-- Fetch Mistake Notebook & Bookmarked exercises ready for interactive re-drilling!
CREATE OR REPLACE FUNCTION practice_notebook_exercises(
  p_exam text,
  p_section text,
  p_type text,
  p_filter text,
  p_attempt_id uuid,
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
    group_content jsonb,
    bookmarked boolean,
    note text,
    wrong_count integer,
    mastered boolean,
    last_source text
  )
  LANGUAGE sql STABLE SECURITY DEFINER SET search_path = pg_catalog, public, pg_temp AS $$
  WITH exam_wrongs AS (
    SELECT s.question_version_id,
           COUNT(*)::integer AS stat_wrong_count,
           MAX(a.submitted_at) AS last_at,
           BOOL_OR(p_attempt_id IS NOT NULL AND s.attempt_id = p_attempt_id) AS in_target_attempt
      FROM item_type_stats s
      JOIN exam_attempts a ON a.id = s.attempt_id
     WHERE s.user_id = e9x_current_user()
       AND NOT s.correct
       AND (p_attempt_id IS NULL OR s.attempt_id = p_attempt_id)
     GROUP BY s.question_version_id
  ),
  merged AS (
    SELECT COALESCE(nb.question_version_id, ew.question_version_id) AS qvid,
           COALESCE(nb.bookmarked, false) AS bookmarked,
           nb.note AS note,
           GREATEST(COALESCE(nb.wrong_count, 0), COALESCE(ew.stat_wrong_count, 0)) AS wrong_count,
           CASE
             WHEN p_attempt_id IS NOT NULL AND COALESCE(ew.in_target_attempt, false) THEN false
             ELSE COALESCE(nb.mastered, false)
           END AS mastered,
           COALESCE(nb.last_source, CASE WHEN ew.question_version_id IS NOT NULL THEN 'MOCK_EXAM' ELSE 'PRACTICE' END) AS last_source,
           GREATEST(COALESCE(nb.updated_at, 'epoch'::timestamptz), COALESCE(ew.last_at, 'epoch'::timestamptz)) AS sort_at,
           COALESCE(ew.in_target_attempt, false) AS in_target_attempt
      FROM learner_question_notebook nb
      FULL OUTER JOIN exam_wrongs ew
        ON nb.question_version_id = ew.question_version_id
     WHERE (nb.user_id = e9x_current_user() OR nb.user_id IS NULL)
  )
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
         grp.content AS group_content,
         m.bookmarked,
         m.note,
         m.wrong_count,
         m.mastered,
         m.last_source
    FROM merged m
    JOIN question_versions qv ON qv.id = m.qvid
    JOIN question_types qt ON qt.code = qv.type_code AND qt.exam_code = qv.exam_code
    JOIN exam_sections es ON es.exam_code = qt.exam_code AND es.code = qt.section_code
    JOIN interaction_kinds ik ON ik.code = qt.interaction_kind
    LEFT JOIN LATERAL (
      SELECT qgv.id AS group_version_id, qgv.content, qgi.position
        FROM question_group_items qgi
        JOIN question_group_versions qgv ON qgv.id = qgi.group_version_id
       WHERE qgi.question_version_id = qv.id
         AND qgv.owner_org_id IS NULL
         AND qgv.status IN ('PUBLISHED', 'ARCHIVED')
       ORDER BY qgv.version_no DESC
       LIMIT 1
    ) grp ON true
   WHERE e9x_current_user() IS NOT NULL
     AND qv.owner_org_id IS NULL
     AND qv.status IN ('PUBLISHED', 'ARCHIVED')
     AND (p_attempt_id IS NULL OR m.in_target_attempt)
     AND (p_exam IS NULL OR qt.exam_code = p_exam)
     AND (p_section IS NULL OR qt.section_code = p_section)
     AND (p_type IS NULL OR qt.code = p_type)
     AND (
       CASE COALESCE(UPPER(p_filter), 'WRONG')
         WHEN 'BOOKMARKED' THEN m.bookmarked
         WHEN 'MASTERED'   THEN (m.wrong_count > 0 AND m.mastered)
         WHEN 'ALL'        THEN (m.wrong_count > 0 OR m.bookmarked)
         ELSE                   (m.wrong_count > 0 AND NOT m.mastered)
       END
     )
   ORDER BY es.position ASC, grp.group_version_id ASC NULLS FIRST, grp.position ASC NULLS FIRST, m.sort_at DESC
   LIMIT LEAST(GREATEST(COALESCE(p_limit, 100), 1), 200)
$$;

REVOKE ALL ON FUNCTION practice_notebook_exercises(text, text, text, text, uuid, integer) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION practice_notebook_exercises(text, text, text, text, uuid, integer) TO e9x_app;

-- ============================================================================
-- 3. BULK EXAM & TOEIC PACK IMPORTER (ADMIN / AUTHOR / REVIEWER)
-- ============================================================================

CREATE OR REPLACE FUNCTION cms_can_import_exam_pack(p_org uuid, p_exam text) RETURNS boolean
  LANGUAGE sql STABLE SECURITY DEFINER SET search_path = pg_catalog, public, pg_temp AS $$
  SELECT COALESCE(
    e9x_current_user() IS NOT NULL
    AND (
      (e9x_workflow_in_context(p_org) AND e9x_workflow_has_role(p_org, p_exam, ARRAY['AUTHOR', 'REVIEWER']))
      OR (p_org IS NULL AND EXISTS (
        SELECT 1
          FROM role_grants rg
         WHERE rg.user_id = e9x_current_user()
           AND rg.org_id IS NULL
           AND (
             rg.role = 'SYS_ADMIN'
             OR (rg.role IN ('AUTHOR', 'REVIEWER') AND rg.exam_code = p_exam)
           )
      ))
    ),
    false
  )
$$;

REVOKE ALL ON FUNCTION cms_can_import_exam_pack(uuid, text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION cms_can_import_exam_pack(uuid, text) TO e9x_app;

CREATE OR REPLACE FUNCTION cms_register_imported_media(
  p_id uuid,
  p_org uuid,
  p_exam text,
  p_kind text,
  p_mime text,
  p_size bigint,
  p_duration bigint,
  p_filename text
) RETURNS uuid
  LANGUAGE plpgsql SECURITY DEFINER SET search_path = pg_catalog, public, pg_temp AS $$
DECLARE
  v_user uuid := e9x_current_user();
BEGIN
  IF NOT cms_can_import_exam_pack(p_org, p_exam) THEN
    RAISE EXCEPTION 'not authorized to import media for %', p_exam USING ERRCODE = '42501';
  END IF;

  INSERT INTO media_assets (
    id, owner_org_id, exam_code, kind, mime_type, size_bytes, duration_ms, original_filename, uploaded_by
  ) VALUES (
    p_id, p_org, p_exam, p_kind, p_mime, p_size, p_duration, p_filename, v_user
  );

  RETURN p_id;
END $$;

REVOKE ALL ON FUNCTION cms_register_imported_media(uuid, uuid, text, text, text, bigint, bigint, text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION cms_register_imported_media(uuid, uuid, text, text, text, bigint, bigint, text) TO e9x_app;

CREATE OR REPLACE FUNCTION cms_import_exam_pack(
  p_payload jsonb,
  p_publish boolean
)
  RETURNS TABLE (
    test_id uuid,
    test_version_id uuid,
    group_count integer,
    question_count integer,
    final_status text
  )
  LANGUAGE plpgsql SECURITY DEFINER SET search_path = pg_catalog, public, pg_temp AS $$
DECLARE
  v_user uuid := e9x_current_user();
  v_org uuid := e9x_current_org();
  v_exam text := UPPER(btrim(p_payload ->> 'examCode'));
  v_variant text := NULLIF(UPPER(btrim(COALESCE(p_payload ->> 'variant', ''))), '');
  v_title text := btrim(COALESCE(p_payload ->> 'title', ''));
  v_max_resumes smallint := COALESCE((p_payload ->> 'maxResumes')::smallint, 3);
  v_create_test boolean := COALESCE((p_payload ->> 'createExam')::boolean, true);
  v_test_id uuid := NULL;
  v_test_ver_id uuid := NULL;
  v_part jsonb;
  v_group jsonb;
  v_q jsonb;
  v_score jsonb;
  v_part_pos smallint := 0;
  v_grp_pos smallint := 0;
  v_q_pos smallint := 0;
  v_gid uuid;
  v_gvid uuid;
  v_qid uuid;
  v_qvid uuid;
  v_stid uuid;
  v_stvid uuid;
  v_group_cnt integer := 0;
  v_question_cnt integer := 0;
  v_qvid_list uuid[] := ARRAY[]::uuid[];
  v_gvid_list uuid[] := ARRAY[]::uuid[];
  v_stvid_list uuid[] := ARRAY[]::uuid[];
  v_target_status text := CASE WHEN COALESCE(p_publish, false) THEN 'PUBLISHED' ELSE 'DRAFT' END;
  v_id uuid;
BEGIN
  IF v_exam IS NULL OR v_exam = '' THEN
    RAISE EXCEPTION 'examCode is required' USING ERRCODE = '22023';
  END IF;
  IF NOT cms_can_import_exam_pack(v_org, v_exam) THEN
    RAISE EXCEPTION 'not authorized to import exam pack for %', v_exam USING ERRCODE = '42501';
  END IF;

  IF v_create_test THEN
    IF length(v_title) < 3 THEN
      RAISE EXCEPTION 'exam title is required when createExam is true' USING ERRCODE = '22023';
    END IF;
    v_test_id := gen_random_uuid();
    v_test_ver_id := gen_random_uuid();
    INSERT INTO tests (id, owner_org_id, exam_code, variant, created_by)
    VALUES (v_test_id, v_org, v_exam, v_variant, v_user);

    INSERT INTO test_versions (id, test_id, owner_org_id, exam_code, variant, version_no, status, title, max_resumes, created_by)
    VALUES (v_test_ver_id, v_test_id, v_org, v_exam, v_variant, 1, 'DRAFT', v_title, v_max_resumes, v_user);
  END IF;

  FOR v_part IN SELECT value FROM jsonb_array_elements(COALESCE(p_payload -> 'parts', '[]'::jsonb)) LOOP
    v_part_pos := v_part_pos + 1;
    IF v_create_test THEN
      INSERT INTO test_parts (test_version_id, position, section_code, duration_sec, owner_org_id, exam_code)
      VALUES (
        v_test_ver_id,
        v_part_pos,
        v_part ->> 'sectionCode',
        GREATEST(COALESCE((v_part ->> 'durationSec')::integer, 900), 60),
        v_org,
        v_exam
      );
    END IF;

    v_grp_pos := 0;
    FOR v_group IN SELECT value FROM jsonb_array_elements(COALESCE(v_part -> 'groups', '[]'::jsonb)) LOOP
      v_grp_pos := v_grp_pos + 1;
      v_group_cnt := v_group_cnt + 1;
      v_gid := gen_random_uuid();
      v_gvid := gen_random_uuid();
      v_gvid_list := array_append(v_gvid_list, v_gvid);

      INSERT INTO question_groups (id, owner_org_id, exam_code, created_by)
      VALUES (v_gid, v_org, v_exam, v_user);

      INSERT INTO question_group_versions (
        id, group_id, owner_org_id, exam_code, version_no, status, content, solution, created_by
      ) VALUES (
        v_gvid,
        v_gid,
        v_org,
        v_exam,
        1,
        'DRAFT',
        COALESCE(v_group -> 'content', '{}'::jsonb),
        COALESCE(v_group -> 'solution', '{}'::jsonb),
        v_user
      );

      v_q_pos := 0;
      FOR v_q IN SELECT value FROM jsonb_array_elements(COALESCE(v_group -> 'questions', '[]'::jsonb)) LOOP
        v_q_pos := v_q_pos + 1;
        v_question_cnt := v_question_cnt + 1;
        v_qid := gen_random_uuid();
        v_qvid := gen_random_uuid();
        v_qvid_list := array_append(v_qvid_list, v_qvid);

        INSERT INTO questions (id, owner_org_id, exam_code, type_code, group_id, created_by)
        VALUES (v_qid, v_org, v_exam, v_q ->> 'typeCode', v_gid, v_user);

        INSERT INTO question_versions (
          id, question_id, owner_org_id, exam_code, type_code, version_no, status,
          content, answer_key, explanation, points, created_by
        ) VALUES (
          v_qvid,
          v_qid,
          v_org,
          v_exam,
          v_q ->> 'typeCode',
          1,
          'DRAFT',
          v_q -> 'content',
          v_q -> 'answerKey',
          NULLIF(btrim(COALESCE(v_q ->> 'explanation', '')), ''),
          COALESCE((v_q ->> 'points')::numeric, 1),
          v_user
        );

        INSERT INTO question_group_items (group_version_id, position, question_version_id, owner_org_id, exam_code)
        VALUES (v_gvid, v_q_pos, v_qvid, v_org, v_exam);
      END LOOP;

      IF v_create_test THEN
        INSERT INTO test_part_groups (test_version_id, part_position, position, group_version_id, owner_org_id, exam_code)
        VALUES (v_test_ver_id, v_part_pos, v_grp_pos, v_gvid, v_org, v_exam);
      END IF;
    END LOOP;
  END LOOP;

  IF v_create_test AND jsonb_typeof(p_payload -> 'scoreOverrides') = 'array' THEN
    FOR v_score IN SELECT value FROM jsonb_array_elements(p_payload -> 'scoreOverrides') LOOP
      v_stid := gen_random_uuid();
      v_stvid := gen_random_uuid();
      v_stvid_list := array_append(v_stvid_list, v_stvid);

      INSERT INTO score_tables (id, owner_org_id, exam_code, skill, scope, test_id)
      VALUES (v_stid, v_org, v_exam, v_score ->> 'skill', 'TEST', v_test_id);

      INSERT INTO score_table_versions (id, score_table_id, owner_org_id, exam_code, version_no, status, entries)
      VALUES (v_stvid, v_stid, v_org, v_exam, 1, 'DRAFT', v_score -> 'entries');
    END LOOP;
  END IF;

  IF COALESCE(p_publish, false) THEN
    FOREACH v_id IN ARRAY v_qvid_list LOOP
      UPDATE question_versions SET status = 'IN_REVIEW' WHERE id = v_id;
      UPDATE question_versions SET status = 'PUBLISHED' WHERE id = v_id;
    END LOOP;
    FOREACH v_id IN ARRAY v_gvid_list LOOP
      UPDATE question_group_versions SET status = 'IN_REVIEW' WHERE id = v_id;
      UPDATE question_group_versions SET status = 'PUBLISHED' WHERE id = v_id;
    END LOOP;
    FOREACH v_id IN ARRAY v_stvid_list LOOP
      UPDATE score_table_versions SET status = 'IN_REVIEW' WHERE id = v_id;
      UPDATE score_table_versions SET status = 'PUBLISHED' WHERE id = v_id;
    END LOOP;
    IF v_test_ver_id IS NOT NULL THEN
      UPDATE test_versions SET status = 'IN_REVIEW' WHERE id = v_test_ver_id;
      UPDATE test_versions SET status = 'PUBLISHED' WHERE id = v_test_ver_id;
    END IF;
  END IF;

  RETURN QUERY SELECT v_test_id, v_test_ver_id, v_group_cnt, v_question_cnt, v_target_status;
END $$;

REVOKE ALL ON FUNCTION cms_import_exam_pack(jsonb, boolean) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION cms_import_exam_pack(jsonb, boolean) TO e9x_app;
