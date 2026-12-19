-- V202612190006__configurable_plan_course_rules.sql
-- Configurable duration-to-course-quota rules (SYS_ADMIN configurable) + All-Courses (12+ months) support:
--   Default rules:
--     * 1 - 3 months  -> at most 3 courses
--     * 4 - 6 months  -> at most 5 simultaneous courses
--     * 12+ months    -> ALL courses (all_courses = true)

-- 1. Configurable rule table (readable by e9x_app so Checkout displays live tiers; writable ONLY by SYS_ADMIN)
CREATE TABLE IF NOT EXISTS plan_course_rules (
  id          uuid        PRIMARY KEY DEFAULT gen_random_uuid(),
  min_months  integer     NOT NULL CHECK (min_months BETWEEN 1 AND 60),
  max_months  integer     CHECK (max_months IS NULL OR (max_months BETWEEN min_months AND 60)),
  all_courses boolean     NOT NULL DEFAULT false,
  max_courses integer,
  updated_at  timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT plan_course_rules_quota_ck CHECK (
    (all_courses = true  AND max_courses IS NULL) OR
    (all_courses = false AND max_courses BETWEEN 1 AND 50)
  ),
  CONSTRAINT plan_course_rules_min_months_uq UNIQUE (min_months)
);

ALTER TABLE plan_course_rules ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS plan_course_rules_select ON plan_course_rules;
CREATE POLICY plan_course_rules_select ON plan_course_rules FOR SELECT TO e9x_app
  USING (true);

DROP POLICY IF EXISTS plan_course_rules_insert ON plan_course_rules;
CREATE POLICY plan_course_rules_insert ON plan_course_rules FOR INSERT TO e9x_app
  WITH CHECK (e9x_is_sys_admin());

DROP POLICY IF EXISTS plan_course_rules_update ON plan_course_rules;
CREATE POLICY plan_course_rules_update ON plan_course_rules FOR UPDATE TO e9x_app
  USING (e9x_is_sys_admin())
  WITH CHECK (e9x_is_sys_admin());

DROP POLICY IF EXISTS plan_course_rules_delete ON plan_course_rules;
CREATE POLICY plan_course_rules_delete ON plan_course_rules FOR DELETE TO e9x_app
  USING (e9x_is_sys_admin());

REVOKE ALL ON plan_course_rules FROM PUBLIC;
GRANT SELECT, INSERT, UPDATE, DELETE ON plan_course_rules TO e9x_app;

INSERT INTO plan_course_rules (min_months, max_months, all_courses, max_courses)
VALUES
  (1,  3,    false, 3),
  (4,  6,    false, 5),
  (12, NULL, true,  NULL)
ON CONFLICT (min_months) DO NOTHING;

-- 2. Extend plans with all_courses (for 12+ month All-Access packages)
ALTER TABLE plans ADD COLUMN IF NOT EXISTS all_courses boolean NOT NULL DEFAULT false;

ALTER TABLE plans DROP CONSTRAINT IF EXISTS plans_kind_max_courses_ck;
ALTER TABLE plans ADD CONSTRAINT plans_kind_max_courses_ck CHECK (
     (kind = 'COURSE' AND all_courses = false AND max_courses BETWEEN 1 AND 50)
  OR (kind = 'COURSE' AND all_courses = true  AND max_courses = 0)
  OR (kind = 'AI'     AND all_courses = false AND max_courses = 0)
);

GRANT UPDATE (name, price_vnd, months, max_courses, kind, all_courses, active, updated_at) ON plans TO e9x_app;

-- 3. Lock all_courses onto orders at order placement time
ALTER TABLE orders ADD COLUMN IF NOT EXISTS all_courses boolean NOT NULL DEFAULT false;
GRANT INSERT (all_courses) ON orders TO e9x_app;

-- 4. When a new English9x course (owner_org_id IS NULL) becomes PUBLISHED, automatically grant an entitlement
--    to any learner holding an active CONFIRMED all_courses order so 12+ month "Toàn bộ khoá học" covers future courses too.
CREATE OR REPLACE FUNCTION grant_all_courses_entitlements_on_publish()
  RETURNS trigger
  LANGUAGE plpgsql
  SECURITY DEFINER
  SET search_path = pg_catalog, public, pg_temp AS $$
BEGIN
  IF NEW.owner_org_id IS NULL AND NEW.status = 'PUBLISHED'
     AND (TG_OP = 'INSERT' OR OLD.status IS DISTINCT FROM 'PUBLISHED') THEN
    INSERT INTO entitlements (user_id, course_id, valid_from, valid_until, source_order_id)
    SELECT o.user_id,
           NEW.id,
           now(),
           active_win.max_until,
           o.id
      FROM orders o
      JOIN LATERAL (
        SELECT max(e.valid_until) AS max_until
          FROM entitlements e
         WHERE e.source_order_id = o.id
           AND e.user_id = o.user_id
           AND e.valid_until > now()
      ) active_win ON active_win.max_until IS NOT NULL
     WHERE o.status = 'CONFIRMED'
       AND o.plan_kind = 'COURSE'
       AND o.all_courses = true
       AND NOT EXISTS (
         SELECT 1 FROM entitlements ex
          WHERE ex.user_id = o.user_id
            AND ex.course_id = NEW.id
            AND ex.source_order_id = o.id
       );
  END IF;
  RETURN NEW;
END $$;

DROP TRIGGER IF EXISTS trg_courses_grant_all_courses ON courses;
CREATE TRIGGER trg_courses_grant_all_courses
  AFTER INSERT OR UPDATE OF status ON courses
  FOR EACH ROW
  EXECUTE FUNCTION grant_all_courses_entitlements_on_publish();
