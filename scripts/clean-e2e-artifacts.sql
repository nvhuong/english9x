-- ==============================================================================
-- English9x: Purges synthetic Playwright E2E test pollution from local PostgreSQL
-- while keeping 100% of official 6-certificate courses, lessons, 93-type Practice
-- Bank, 20 official Full/Mini/Chapter exams, real media (11111111-*), and human
-- / demo accounts (@english9x.vn, @vinastar.edu.vn, and any real registered user).
-- ==============================================================================
BEGIN;
SET LOCAL session_replication_role = replica;

-- 1. Identify E2E synthetic users, courses, tests, questions, groups & media
CREATE TEMP TABLE _e2e_users ON COMMIT DROP AS
SELECT id FROM users
WHERE email LIKE '%@e2e.english9x.test'
   OR email LIKE '%@example.test'
   OR email LIKE 'e2e-%';

CREATE TEMP TABLE _e2e_courses ON COMMIT DROP AS
SELECT id FROM courses
WHERE (owner_org_id IS NULL AND code NOT IN ('TOE650', 'TOE850', 'TOESW1', 'IEL600', 'IEL700', 'TFL100', 'VSTB20', 'APT160'))
   OR EXISTS (
        SELECT 1 FROM course_versions cv
        WHERE cv.course_id = courses.id
          AND (cv.created_by IN (SELECT id FROM _e2e_users) OR cv.title = 'E2E course')
      );

CREATE TEMP TABLE _e2e_tests ON COMMIT DROP AS
SELECT t.id AS test_id
FROM tests t
WHERE (
        t.owner_org_id IS NULL
        AND t.id::text !~ '^(88888888|66668888)-'
        AND NOT EXISTS (
          SELECT 1 FROM test_versions tv
          WHERE tv.test_id = t.id
            AND tv.title IN ('TOEIC Mini-Test 2026: Trọng Điểm Part 5', 'IELTS Academic Mock Test: Reading & Writing')
        )
      )
   OR t.created_by IN (SELECT id FROM _e2e_users);

CREATE TEMP TABLE _e2e_test_versions ON COMMIT DROP AS
SELECT id FROM test_versions WHERE test_id IN (SELECT test_id FROM _e2e_tests);

CREATE TEMP TABLE _e2e_questions ON COMMIT DROP AS
SELECT q.id FROM questions q
WHERE q.created_by IN (SELECT id FROM _e2e_users)
   OR (
        q.owner_org_id IS NULL
        AND q.id::text !~ '^(2222|3333|4444|5555|6666|7777|8888)'
        AND NOT EXISTS (
          SELECT 1 FROM test_part_groups tpg
          JOIN question_group_items qgi ON qgi.group_version_id = tpg.group_version_id
          JOIN question_versions qv ON qv.id = qgi.question_version_id
          WHERE qv.question_id = q.id
            AND tpg.test_version_id NOT IN (SELECT id FROM _e2e_test_versions)
        )
        AND q.created_by NOT IN (
          SELECT id FROM users WHERE email IN ('author@english9x.vn', 'admin@english9x.vn')
        )
      )
   OR EXISTS (
        SELECT 1 FROM test_part_groups tpg
        JOIN question_group_items qgi ON qgi.group_version_id = tpg.group_version_id
        JOIN question_versions qv ON qv.id = qgi.question_version_id
        WHERE qv.question_id = q.id
          AND tpg.test_version_id IN (SELECT id FROM _e2e_test_versions)
          AND q.id::text !~ '^(2222|3333|4444|5555|6666|7777|8888)'
      );

CREATE TEMP TABLE _e2e_groups ON COMMIT DROP AS
SELECT g.id FROM question_groups g
WHERE g.created_by IN (SELECT id FROM _e2e_users)
   OR (
        g.owner_org_id IS NULL
        AND g.id::text !~ '^(2222|3333|4444|5555|6666|7777|8888)'
        AND EXISTS (
          SELECT 1 FROM question_group_versions gv
          JOIN test_part_groups tpg ON tpg.group_version_id = gv.id
          WHERE gv.group_id = g.id
            AND tpg.test_version_id IN (SELECT id FROM _e2e_test_versions)
        )
      );

-- 2. Delete attempts & dependent evaluation records belonging to E2E users or E2E tests
CREATE TEMP TABLE _e2e_attempts ON COMMIT DROP AS
SELECT id FROM exam_attempts
WHERE user_id IN (SELECT id FROM _e2e_users)
   OR test_version_id IN (SELECT id FROM _e2e_test_versions);

DELETE FROM teacher_reviews WHERE queue_item_id IN (SELECT id FROM grading_queue_items WHERE attempt_id IN (SELECT id FROM _e2e_attempts));
DELETE FROM grading_queue_items WHERE attempt_id IN (SELECT id FROM _e2e_attempts) OR claimed_by IN (SELECT id FROM _e2e_users);
DELETE FROM ai_evaluations WHERE attempt_id IN (SELECT id FROM _e2e_attempts);
DELETE FROM ai_gradings WHERE attempt_id IN (SELECT id FROM _e2e_attempts) OR user_id IN (SELECT id FROM _e2e_users);
DELETE FROM attempt_gradings WHERE attempt_id IN (SELECT id FROM _e2e_attempts);
DELETE FROM speaking_recordings WHERE attempt_id IN (SELECT id FROM _e2e_attempts);
DELETE FROM responses WHERE attempt_id IN (SELECT id FROM _e2e_attempts);
DELETE FROM scores WHERE attempt_id IN (SELECT id FROM _e2e_attempts);
DELETE FROM attempt_questions WHERE attempt_id IN (SELECT id FROM _e2e_attempts);
DELETE FROM attempt_sections WHERE attempt_id IN (SELECT id FROM _e2e_attempts);
DELETE FROM exam_attempts WHERE id IN (SELECT id FROM _e2e_attempts);

-- Also clear old AI_FAILED rows on demo user from early pre-seed runs
DELETE FROM ai_gradings WHERE state = 'AI_FAILED';

-- 3. Delete E2E entitlements, orders, courses, tests, questions, groups & 1.5s synthetic media
DELETE FROM entitlements WHERE user_id IN (SELECT id FROM _e2e_users) OR course_id IN (SELECT id FROM _e2e_courses);
DELETE FROM ai_entitlements WHERE user_id IN (SELECT id FROM _e2e_users);
DELETE FROM order_items WHERE order_id IN (SELECT id FROM orders WHERE user_id IN (SELECT id FROM _e2e_users)) OR course_id IN (SELECT id FROM _e2e_courses);
DELETE FROM orders WHERE user_id IN (SELECT id FROM _e2e_users)
   OR (
        NOT EXISTS (SELECT 1 FROM order_items oi WHERE oi.order_id = orders.id)
        AND plan_id IN (SELECT id FROM plans WHERE kind = 'COURSE' AND all_courses = false)
      );

DELETE FROM course_lessons WHERE course_version_id IN (SELECT id FROM course_versions WHERE course_id IN (SELECT id FROM _e2e_courses));
DELETE FROM course_chapters WHERE course_version_id IN (SELECT id FROM course_versions WHERE course_id IN (SELECT id FROM _e2e_courses));
DELETE FROM course_versions WHERE course_id IN (SELECT id FROM _e2e_courses);
DELETE FROM courses WHERE id IN (SELECT id FROM _e2e_courses);

DELETE FROM grading_policies WHERE test_id IN (SELECT test_id FROM _e2e_tests);
DELETE FROM score_table_versions WHERE score_table_id IN (SELECT id FROM score_tables WHERE test_id IN (SELECT test_id FROM _e2e_tests));
DELETE FROM score_tables WHERE test_id IN (SELECT test_id FROM _e2e_tests);
DELETE FROM test_part_groups WHERE test_version_id IN (SELECT id FROM _e2e_test_versions);
DELETE FROM test_parts WHERE test_version_id IN (SELECT id FROM _e2e_test_versions);
DELETE FROM test_versions WHERE id IN (SELECT id FROM _e2e_test_versions);
DELETE FROM tests WHERE id IN (SELECT test_id FROM _e2e_tests);

DELETE FROM learner_question_notebook
WHERE user_id IN (SELECT id FROM _e2e_users)
   OR question_version_id IN (SELECT id FROM question_versions WHERE question_id IN (SELECT id FROM _e2e_questions));
DELETE FROM item_type_stats WHERE user_id IN (SELECT id FROM _e2e_users);
DELETE FROM question_group_items
WHERE group_version_id IN (SELECT id FROM question_group_versions WHERE group_id IN (SELECT id FROM _e2e_groups))
   OR question_version_id IN (SELECT id FROM question_versions WHERE question_id IN (SELECT id FROM _e2e_questions));
DELETE FROM question_versions WHERE question_id IN (SELECT id FROM _e2e_questions);
DELETE FROM questions WHERE id IN (SELECT id FROM _e2e_questions);
DELETE FROM question_group_versions WHERE group_id IN (SELECT id FROM _e2e_groups);
DELETE FROM question_groups WHERE id IN (SELECT id FROM _e2e_groups);

DELETE FROM media_assets
WHERE uploaded_by IN (SELECT id FROM _e2e_users)
   OR (owner_org_id IS NULL AND id::text !~ '^11111111-2222-4333-8444-');

-- 4. Delete E2E B2B organizations & E2E synthetic user accounts
CREATE TEMP TABLE _e2e_orgs ON COMMIT DROP AS
SELECT id FROM organizations
WHERE name NOT IN ('Trung Tâm Anh Ngữ VinaStar')
  AND NOT EXISTS (
    SELECT 1 FROM org_memberships om
    JOIN users u ON u.id = om.user_id
    WHERE om.org_id = organizations.id
      AND u.id NOT IN (SELECT id FROM _e2e_users)
  );

DELETE FROM attendance WHERE user_id IN (SELECT id FROM _e2e_users) OR session_id IN (SELECT id FROM class_sessions WHERE class_id IN (SELECT id FROM classes WHERE owner_org_id IN (SELECT id FROM _e2e_orgs)));
DELETE FROM class_sessions WHERE class_id IN (SELECT id FROM classes WHERE owner_org_id IN (SELECT id FROM _e2e_orgs));
DELETE FROM assignments WHERE class_id IN (SELECT id FROM classes WHERE owner_org_id IN (SELECT id FROM _e2e_orgs));
DELETE FROM class_members WHERE user_id IN (SELECT id FROM _e2e_users) OR class_id IN (SELECT id FROM classes WHERE owner_org_id IN (SELECT id FROM _e2e_orgs));
DELETE FROM classes WHERE owner_org_id IN (SELECT id FROM _e2e_orgs) OR teacher_id IN (SELECT id FROM _e2e_users);
DELETE FROM seat_assignments WHERE user_id IN (SELECT id FROM _e2e_users) OR license_id IN (SELECT id FROM org_licenses WHERE org_id IN (SELECT id FROM _e2e_orgs));
DELETE FROM org_license_courses WHERE license_id IN (SELECT id FROM org_licenses WHERE org_id IN (SELECT id FROM _e2e_orgs));
DELETE FROM org_licenses WHERE org_id IN (SELECT id FROM _e2e_orgs);
DELETE FROM org_grading_sides WHERE org_id IN (SELECT id FROM _e2e_orgs);
DELETE FROM invitations WHERE org_id IN (SELECT id FROM _e2e_orgs) OR invited_by IN (SELECT id FROM _e2e_users);
DELETE FROM role_grants WHERE user_id IN (SELECT id FROM _e2e_users) OR org_id IN (SELECT id FROM _e2e_orgs);
DELETE FROM org_memberships WHERE user_id IN (SELECT id FROM _e2e_users) OR org_id IN (SELECT id FROM _e2e_orgs);
DELETE FROM organizations WHERE id IN (SELECT id FROM _e2e_orgs);

DELETE FROM study_time_daily WHERE user_id IN (SELECT id FROM _e2e_users);
DELETE FROM notifications WHERE user_id IN (SELECT id FROM _e2e_users);
DELETE FROM telegram_links WHERE user_id IN (SELECT id FROM _e2e_users);
DELETE FROM refresh_tokens WHERE user_id IN (SELECT id FROM _e2e_users);
DELETE FROM email_verifications WHERE user_id IN (SELECT id FROM _e2e_users);
DELETE FROM password_resets WHERE user_id IN (SELECT id FROM _e2e_users);
DELETE FROM users WHERE id IN (SELECT id FROM _e2e_users);

COMMIT;
