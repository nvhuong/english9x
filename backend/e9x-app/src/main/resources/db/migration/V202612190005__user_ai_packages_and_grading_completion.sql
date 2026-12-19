-- V202612190005__user_ai_packages_and_grading_completion.sql
-- User-scoped AI packages (bound to user_id, independent of course_id, applying across all courses of the user)
-- + AI_LOCKED grading state (auto-unlockable once the user activates an AI package) + exam attempt history title lookup.

-- 1. Distinguish Course plans ('COURSE': max_courses 1..50) from User-scoped AI plans ('AI': max_courses = 0)
ALTER TABLE plans ADD COLUMN IF NOT EXISTS kind text NOT NULL DEFAULT 'COURSE' CHECK (kind IN ('COURSE', 'AI'));

DO $$
DECLARE
  c record;
BEGIN
  FOR c IN
    SELECT conname
      FROM pg_constraint
     WHERE conrelid = 'plans'::regclass
       AND contype = 'c'
       AND pg_get_constraintdef(oid) LIKE '%max_courses%'
  LOOP
    EXECUTE format('ALTER TABLE plans DROP CONSTRAINT %I', c.conname);
  END LOOP;
END $$;

ALTER TABLE plans ADD CONSTRAINT plans_kind_max_courses_ck
  CHECK ((kind = 'COURSE' AND max_courses BETWEEN 1 AND 50)
      OR (kind = 'AI'     AND max_courses = 0));

GRANT UPDATE (name, price_vnd, months, max_courses, kind, active, updated_at) ON plans TO e9x_app;

-- 2. Lock plan_kind on orders when placed (just like amount_vnd and plan_months)
ALTER TABLE orders ADD COLUMN IF NOT EXISTS plan_kind text NOT NULL DEFAULT 'COURSE'
  CHECK (plan_kind IN ('COURSE', 'AI'));

GRANT INSERT (plan_kind) ON orders TO e9x_app;

-- 3. User-scoped AI Entitlements (bound directly to user_id, NOT course_id; applies to ALL courses & exams of the user)
CREATE TABLE IF NOT EXISTS ai_entitlements (
  id              uuid        PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id         uuid        NOT NULL REFERENCES users(id),
  valid_from      timestamptz NOT NULL,
  valid_until     timestamptz NOT NULL,
  source_order_id uuid,
  created_at      timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT ai_entitlements_window_ck CHECK (valid_until > valid_from)
);
CREATE INDEX IF NOT EXISTS ai_entitlements_user_idx ON ai_entitlements (user_id, valid_until DESC);

ALTER TABLE ai_entitlements ENABLE ROW LEVEL SECURITY;

CREATE POLICY ai_entitlements_select_own ON ai_entitlements FOR SELECT TO e9x_app
  USING (user_id = e9x_current_user() OR e9x_is_sys_admin());

CREATE POLICY ai_entitlements_insert_order ON ai_entitlements FOR INSERT TO e9x_app
  WITH CHECK (source_order_id IS NOT NULL AND e9x_is_sys_admin());

CREATE POLICY ai_entitlements_update_order ON ai_entitlements FOR UPDATE TO e9x_app
  USING (source_order_id IS NOT NULL AND e9x_is_sys_admin())
  WITH CHECK (source_order_id IS NOT NULL AND e9x_is_sys_admin());

CREATE POLICY ai_entitlements_select_grader ON ai_entitlements FOR SELECT TO e9x_grader
  USING (user_id = e9x_current_user());

REVOKE ALL ON ai_entitlements FROM PUBLIC;
GRANT SELECT, INSERT ON ai_entitlements TO e9x_app;
GRANT UPDATE (valid_until) ON ai_entitlements TO e9x_app;
GRANT SELECT ON ai_entitlements TO e9x_grader;

-- 4. Allow ai_gradings to record AI_LOCKED when a personal attempt lacks a user-scoped AI package,
--    and allow transitioning AI_LOCKED -> DONE / AI_FAILED / TEACHER_QUEUE once the user purchases an AI package.
DO $$
DECLARE
  c record;
BEGIN
  FOR c IN
    SELECT conname
      FROM pg_constraint
     WHERE conrelid = 'ai_gradings'::regclass
       AND contype = 'c'
       AND pg_get_constraintdef(oid) LIKE '%state%'
  LOOP
    EXECUTE format('ALTER TABLE ai_gradings DROP CONSTRAINT %I', c.conname);
  END LOOP;
END $$;

ALTER TABLE ai_gradings ADD CONSTRAINT ai_gradings_state_ck
  CHECK (state IN ('DONE', 'AI_FAILED', 'TEACHER_QUEUE', 'AI_LOCKED'));

DROP POLICY IF EXISTS ai_gradings_update_grader ON ai_gradings;
CREATE POLICY ai_gradings_update_grader ON ai_gradings FOR UPDATE TO e9x_grader
  USING (user_id = e9x_current_user() AND owner_org_id IS NOT DISTINCT FROM e9x_current_org() AND state IN ('AI_FAILED', 'AI_LOCKED'))
  WITH CHECK (user_id = e9x_current_user() AND owner_org_id IS NOT DISTINCT FROM e9x_current_org());

CREATE OR REPLACE FUNCTION ai_gradings_guard() RETURNS trigger LANGUAGE plpgsql SET search_path = pg_catalog, public, pg_temp AS $$
BEGIN
  IF TG_OP = 'DELETE' THEN
    RAISE EXCEPTION 'an AI grading record is never deleted' USING ERRCODE = '42501';
  END IF;
  IF NEW.attempt_id IS DISTINCT FROM OLD.attempt_id OR NEW.user_id IS DISTINCT FROM OLD.user_id OR NEW.owner_org_id IS DISTINCT FROM OLD.owner_org_id
     OR NEW.created_at IS DISTINCT FROM OLD.created_at THEN
    RAISE EXCEPTION 'an AI grading record identity is immutable' USING ERRCODE = '42501';
  END IF;
  IF NOT (
       (OLD.state = 'AI_FAILED' AND NEW.state = 'DONE')
    OR (OLD.state = 'AI_LOCKED' AND NEW.state IN ('DONE', 'AI_FAILED', 'TEACHER_QUEUE'))
  ) THEN
    RAISE EXCEPTION 'an AI grading record only moves from AI_FAILED to DONE or from AI_LOCKED to a terminal state' USING ERRCODE = '42501';
  END IF;
  RETURN NEW;
END $$;

-- 5. Narrow SECURITY DEFINER function for event listeners (when CurrentContextHolder is empty during OrderConfirmed)
--    to check whether p_user currently holds an active user-scoped AI package and list their AI_LOCKED attempts to unlock.
CREATE OR REPLACE FUNCTION ai_locked_attempts_to_unlock(p_user uuid, p_now timestamptz)
  RETURNS TABLE (r_attempt_id uuid, r_submitted_at timestamptz)
  LANGUAGE sql STABLE SECURITY DEFINER SET search_path = pg_catalog, public, pg_temp AS $$
  SELECT a.id, a.submitted_at
    FROM exam_attempts a
    JOIN ai_gradings g ON g.attempt_id = a.id
   WHERE a.user_id = p_user
     AND a.owner_org_id IS NULL
     AND a.status = 'SUBMITTED'
     AND a.submitted_at IS NOT NULL
     AND g.state = 'AI_LOCKED'
     AND EXISTS (
       SELECT 1 FROM ai_entitlements e
        WHERE e.user_id = p_user
          AND e.valid_from <= p_now
          AND p_now < e.valid_until
     )
   ORDER BY a.submitted_at DESC
$$;
REVOKE ALL ON FUNCTION ai_locked_attempts_to_unlock(uuid, timestamptz) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION ai_locked_attempts_to_unlock(uuid, timestamptz) TO e9x_app;

-- 6. Narrow SECURITY DEFINER function for the signed-in learner's Exam Attempt History (returns test title even after entitlement ends)
CREATE OR REPLACE FUNCTION results_my_attempt_titles(p_test_version_ids uuid[])
  RETURNS TABLE (r_test_version_id uuid, r_title text, r_variant text)
  LANGUAGE sql STABLE SECURITY DEFINER SET search_path = pg_catalog, public, pg_temp AS $$
  SELECT tv.id, tv.title, tv.variant
    FROM test_versions tv
   WHERE e9x_current_user() IS NOT NULL
     AND tv.id = ANY(p_test_version_ids)
     AND EXISTS (
       SELECT 1 FROM exam_attempts a
        WHERE a.test_version_id = tv.id
          AND a.user_id = e9x_current_user()
     )
$$;
REVOKE ALL ON FUNCTION results_my_attempt_titles(uuid[]) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION results_my_attempt_titles(uuid[]) TO e9x_app;

-- 7. Narrow SECURITY DEFINER function for Practice Arena AI Coach: returns English9x's PUBLISHED grading skill
--    ONLY when the signed-in user holds an active user-scoped ai_entitlements row!
CREATE OR REPLACE FUNCTION practice_published_grading_skill(p_type_code text, p_now timestamptz)
  RETURNS TABLE (
    r_version_id uuid,
    r_rubric text,
    r_criteria jsonb,
    r_prompt_template text,
    r_samples jsonb,
    r_result_schema jsonb
  )
  LANGUAGE sql STABLE SECURITY DEFINER SET search_path = pg_catalog, public, pg_temp AS $$
  SELECT v.id, v.rubric, v.criteria, v.prompt_template, v.samples, v.result_schema
    FROM grading_skill_versions v
    JOIN grading_skills s ON s.id = v.grading_skill_id
   WHERE e9x_current_user() IS NOT NULL
     AND s.owner_org_id IS NULL
     AND v.owner_org_id IS NULL
     AND s.question_type_code = p_type_code
     AND v.status = 'PUBLISHED'
     AND EXISTS (
       SELECT 1 FROM ai_entitlements e
        WHERE e.user_id = e9x_current_user()
          AND e.valid_from <= p_now
          AND p_now < e.valid_until
     )
   ORDER BY v.version_no DESC
   LIMIT 1
$$;
REVOKE ALL ON FUNCTION practice_published_grading_skill(text, timestamptz) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION practice_published_grading_skill(text, timestamptz) TO e9x_app;
