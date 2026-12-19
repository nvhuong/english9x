-- Expand catalog to 6 complete official English exam systems and 90 official question types:
--   1. TOEIC     (TOEIC Listening & Reading — ETS, 13 types)
--   2. TOEIC_SW  (TOEIC Speaking & Writing — ETS, 8 types)
--   3. IELTS     (IELTS Academic & General Training — Cambridge/IDP/BC, 27 types)
--   4. TOEFL     (TOEFL iBT New Format — ETS, 18 types)
--   5. VSTEP     (VSTEP B1-B2-C1 — Vietnam Ministry of Education & Training, 12 types)
--   6. APTIS     (Aptis ESOL General & Advanced — British Council, 12 types)

-- 1. Allow VSTEP_OVERALL and VSTEP_WRITING_WEIGHTED on score_tables.function
DO $$
DECLARE
  v_con text;
BEGIN
  SELECT c.conname INTO v_con
    FROM pg_constraint c
   WHERE c.conrelid = 'public.score_tables'::regclass
     AND c.contype = 'c'
     AND pg_get_constraintdef(c.oid) LIKE '%IELTS_OVERALL%';
  IF v_con IS NOT NULL THEN
    EXECUTE format('ALTER TABLE public.score_tables DROP CONSTRAINT %I', v_con);
  END IF;
END $$;

ALTER TABLE score_tables
  ADD CONSTRAINT score_tables_function_ck
  CHECK (function IN ('TABLE', 'IELTS_OVERALL', 'IELTS_WRITING_WEIGHTED', 'VSTEP_OVERALL', 'VSTEP_WRITING_WEIGHTED', 'SUM'));

-- 2. Register all 6 exam systems
INSERT INTO exams (code, name, score_skills, variants) VALUES
  ('TOEIC_SW', 'TOEIC Speaking & Writing', ARRAY['SPEAKING', 'WRITING', 'TOTAL'], ARRAY[]::text[]),
  ('TOEFL',    'TOEFL iBT',                ARRAY['READING', 'LISTENING', 'SPEAKING', 'WRITING', 'TOTAL'], ARRAY[]::text[]),
  ('VSTEP',    'VSTEP B1–B2–C1',           ARRAY['LISTENING', 'READING', 'WRITING', 'SPEAKING', 'OVERALL'], ARRAY['B1_C1']),
  ('APTIS',    'Aptis ESOL',               ARRAY['READING', 'LISTENING', 'WRITING', 'SPEAKING', 'TOTAL'], ARRAY['GENERAL', 'ADVANCED'])
ON CONFLICT (code) DO UPDATE
  SET name = EXCLUDED.name, score_skills = EXCLUDED.score_skills, variants = EXCLUDED.variants;

-- 3. Register sections for the 4 new exams
INSERT INTO exam_sections (exam_code, code, skill, position, item_count) VALUES
  ('TOEIC_SW', 'SPEAKING',  'SPEAKING',  1, 11),
  ('TOEIC_SW', 'WRITING',   'WRITING',   2, 8),

  ('TOEFL',    'READING',   'READING',   1, 20),
  ('TOEFL',    'LISTENING', 'LISTENING', 2, 28),
  ('TOEFL',    'SPEAKING',  'SPEAKING',  3, 4),
  ('TOEFL',    'WRITING',   'WRITING',   4, 2),

  ('VSTEP',    'LISTENING', 'LISTENING', 1, 35),
  ('VSTEP',    'READING',   'READING',   2, 40),
  ('VSTEP',    'WRITING',   'WRITING',   3, 2),
  ('VSTEP',    'SPEAKING',  'SPEAKING',  4, 3),

  ('APTIS',    'READING',   'READING',   1, 25),
  ('APTIS',    'LISTENING', 'LISTENING', 2, 25),
  ('APTIS',    'WRITING',   'WRITING',   3, 4),
  ('APTIS',    'SPEAKING',  'SPEAKING',  4, 4)
ON CONFLICT (exam_code, code) DO NOTHING;

-- 4. Insert 53 additional exam-accurate question types (37 -> 90 total types)
INSERT INTO question_types (code, exam_code, section_code, interaction_kind, name, excel_template_id) VALUES
  -- TOEIC L&R (+2 = 13)
  ('TOEIC_P3_GRAPHIC',                  'TOEIC', 'P3', 'MCQ_SINGLE', 'Part 3 Conversations with Graphic', 'TOEIC_P3_GRAPHIC'),
  ('TOEIC_P4_GRAPHIC',                  'TOEIC', 'P4', 'MCQ_SINGLE', 'Part 4 Talks with Graphic', 'TOEIC_P4_GRAPHIC'),

  -- TOEIC Speaking & Writing (+8 = 8)
  ('TOEIC_SW_S_READ_ALOUD',             'TOEIC_SW', 'SPEAKING', 'SPEAKING_RESPONSE', 'Speaking Q1-2: Read a Text Aloud', 'TOEIC_SW_S_READ_ALOUD'),
  ('TOEIC_SW_S_DESCRIBE_PICTURE',       'TOEIC_SW', 'SPEAKING', 'SPEAKING_RESPONSE', 'Speaking Q3-4: Describe a Picture', 'TOEIC_SW_S_DESCRIBE_PICTURE'),
  ('TOEIC_SW_S_RESPOND_QUESTIONS',      'TOEIC_SW', 'SPEAKING', 'SPEAKING_RESPONSE', 'Speaking Q5-7: Respond to Questions', 'TOEIC_SW_S_RESPOND_QUESTIONS'),
  ('TOEIC_SW_S_PROPOSE_USING_INFO',     'TOEIC_SW', 'SPEAKING', 'SPEAKING_RESPONSE', 'Speaking Q8-10: Respond Using Provided Information', 'TOEIC_SW_S_PROPOSE_USING_INFO'),
  ('TOEIC_SW_S_EXPRESS_OPINION',        'TOEIC_SW', 'SPEAKING', 'SPEAKING_RESPONSE', 'Speaking Q11: Express an Opinion', 'TOEIC_SW_S_EXPRESS_OPINION'),
  ('TOEIC_SW_W_PICTURE_SENTENCE',       'TOEIC_SW', 'WRITING',  'ESSAY',             'Writing Q1-5: Write a Sentence Based on a Picture', 'TOEIC_SW_W_PICTURE_SENTENCE'),
  ('TOEIC_SW_W_EMAIL_RESPONSE',         'TOEIC_SW', 'WRITING',  'ESSAY',             'Writing Q6-7: Respond to a Written Email Request', 'TOEIC_SW_W_EMAIL_RESPONSE'),
  ('TOEIC_SW_W_OPINION_ESSAY',          'TOEIC_SW', 'WRITING',  'ESSAY',             'Writing Q8: Write an Opinion Essay', 'TOEIC_SW_W_OPINION_ESSAY'),

  -- IELTS (+1 = 27)
  ('IELTS_R_SUMMARY_COMPLETION_FROM_LIST', 'IELTS', 'READING', 'MATCHING', 'Reading: summary completion from a word list (box)', 'IELTS_R_SUMMARY_COMPLETION_FROM_LIST'),

  -- TOEFL iBT (+18 = 18)
  ('TOEFL_R_FACTUAL_DETAIL',            'TOEFL', 'READING',   'MCQ_SINGLE',        'Reading: factual & negative factual information', 'TOEFL_R_FACTUAL_DETAIL'),
  ('TOEFL_R_VOCABULARY',                'TOEFL', 'READING',   'MCQ_SINGLE',        'Reading: vocabulary in context', 'TOEFL_R_VOCABULARY'),
  ('TOEFL_R_INFERENCE_PURPOSE',         'TOEFL', 'READING',   'MCQ_SINGLE',        'Reading: inference & rhetorical purpose', 'TOEFL_R_INFERENCE_PURPOSE'),
  ('TOEFL_R_SENTENCE_SIMPLIFICATION',   'TOEFL', 'READING',   'MCQ_SINGLE',        'Reading: sentence simplification', 'TOEFL_R_SENTENCE_SIMPLIFICATION'),
  ('TOEFL_R_INSERT_TEXT',               'TOEFL', 'READING',   'MCQ_SINGLE',        'Reading: insert text into passage', 'TOEFL_R_INSERT_TEXT'),
  ('TOEFL_R_PROSE_SUMMARY',             'TOEFL', 'READING',   'MCQ_MULTI',         'Reading: prose summary (choose 3 of 6)', 'TOEFL_R_PROSE_SUMMARY'),
  ('TOEFL_R_FILL_TABLE',                'TOEFL', 'READING',   'MATCHING',          'Reading: schematic table categorization', 'TOEFL_R_FILL_TABLE'),
  ('TOEFL_L_GIST',                      'TOEFL', 'LISTENING', 'MCQ_SINGLE',        'Listening: gist-content & gist-purpose', 'TOEFL_L_GIST'),
  ('TOEFL_L_DETAIL',                    'TOEFL', 'LISTENING', 'MCQ_MULTI',         'Listening: lecture details (multi-select)', 'TOEFL_L_DETAIL'),
  ('TOEFL_L_FUNCTION_ATTITUDE',         'TOEFL', 'LISTENING', 'MCQ_SINGLE',        'Listening: speaker stance & pragmatic function', 'TOEFL_L_FUNCTION_ATTITUDE'),
  ('TOEFL_L_ORGANIZATION_CONNECTING',   'TOEFL', 'LISTENING', 'MATCHING',          'Listening: connecting content & categorizing', 'TOEFL_L_ORGANIZATION_CONNECTING'),
  ('TOEFL_L_PROCESS_ORDERING',          'TOEFL', 'LISTENING', 'ORDERING',          'Listening: academic process & sequence ordering', 'TOEFL_L_PROCESS_ORDERING'),
  ('TOEFL_S_TASK1_INDEPENDENT',         'TOEFL', 'SPEAKING',  'SPEAKING_RESPONSE', 'Speaking Task 1: Independent choice', 'TOEFL_S_TASK1_INDEPENDENT'),
  ('TOEFL_S_TASK2_CAMPUS',              'TOEFL', 'SPEAKING',  'SPEAKING_RESPONSE', 'Speaking Task 2: Integrated campus announcement & dialogue', 'TOEFL_S_TASK2_CAMPUS'),
  ('TOEFL_S_TASK3_ACADEMIC_CONCEPT',    'TOEFL', 'SPEAKING',  'SPEAKING_RESPONSE', 'Speaking Task 3: Integrated academic concept & lecture', 'TOEFL_S_TASK3_ACADEMIC_CONCEPT'),
  ('TOEFL_S_TASK4_LECTURE_SUMMARY',     'TOEFL', 'SPEAKING',  'SPEAKING_RESPONSE', 'Speaking Task 4: Integrated academic lecture summary', 'TOEFL_S_TASK4_LECTURE_SUMMARY'),
  ('TOEFL_W_INTEGRATED',                'TOEFL', 'WRITING',   'ESSAY',             'Writing Task 1: Integrated reading & lecture essay', 'TOEFL_W_INTEGRATED'),
  ('TOEFL_W_ACADEMIC_DISCUSSION',       'TOEFL', 'WRITING',   'ESSAY',             'Writing Task 2: Writing for an Academic Discussion', 'TOEFL_W_ACADEMIC_DISCUSSION'),

  -- VSTEP B1-B2-C1 (+12 = 12)
  ('VSTEP_L_PART1_ANNOUNCEMENT',        'VSTEP', 'LISTENING', 'MCQ_SINGLE',        'Listening Part 1: Short announcements & instructions', 'VSTEP_L_PART1_ANNOUNCEMENT'),
  ('VSTEP_L_PART2_CONVERSATION',        'VSTEP', 'LISTENING', 'MCQ_SINGLE',        'Listening Part 2: Extended conversations', 'VSTEP_L_PART2_CONVERSATION'),
  ('VSTEP_L_PART3_LECTURE',             'VSTEP', 'LISTENING', 'MCQ_SINGLE',        'Listening Part 3: Academic talks & lectures', 'VSTEP_L_PART3_LECTURE'),
  ('VSTEP_R_MAIN_IDEA_DETAIL',          'VSTEP', 'READING',   'MCQ_SINGLE',        'Reading: main idea & factual detail', 'VSTEP_R_MAIN_IDEA_DETAIL'),
  ('VSTEP_R_VOCAB_REFERENCE',           'VSTEP', 'READING',   'MCQ_SINGLE',        'Reading: vocabulary in context & pronoun reference', 'VSTEP_R_VOCAB_REFERENCE'),
  ('VSTEP_R_INFERENCE_PURPOSE',         'VSTEP', 'READING',   'MCQ_SINGLE',        'Reading: author attitude, purpose & inference', 'VSTEP_R_INFERENCE_PURPOSE'),
  ('VSTEP_R_SENTENCE_INSERTION',        'VSTEP', 'READING',   'MCQ_SINGLE',        'Reading: insert sentence into [A]/[B]/[C]/[D]', 'VSTEP_R_SENTENCE_INSERTION'),
  ('VSTEP_W_TASK1_INTERACTION',         'VSTEP', 'WRITING',   'ESSAY',             'Writing Task 1: Formal/informal letter or email (120+ words)', 'VSTEP_W_TASK1_INTERACTION'),
  ('VSTEP_W_TASK2_ESSAY',               'VSTEP', 'WRITING',   'ESSAY',             'Writing Task 2: Argumentative/discussion essay (250+ words)', 'VSTEP_W_TASK2_ESSAY'),
  ('VSTEP_S_PART1_SOCIAL',              'VSTEP', 'SPEAKING',  'SPEAKING_RESPONSE', 'Speaking Part 1: Social Interaction (2 topics)', 'VSTEP_S_PART1_SOCIAL'),
  ('VSTEP_S_PART2_SOLUTION',            'VSTEP', 'SPEAKING',  'SPEAKING_RESPONSE', 'Speaking Part 2: Solution Discussion (3 options)', 'VSTEP_S_PART2_SOLUTION'),
  ('VSTEP_S_PART3_TOPIC_DEVELOPMENT',   'VSTEP', 'SPEAKING',  'SPEAKING_RESPONSE', 'Speaking Part 3: Topic Development (mind-map + follow-up)', 'VSTEP_S_PART3_TOPIC_DEVELOPMENT'),

  -- Aptis ESOL (+12 = 12)
  ('APTIS_R_GRAMMAR_VOCAB',             'APTIS', 'READING',   'MCQ_SINGLE',        'Core Grammar & Collocation multiple choice', 'APTIS_R_GRAMMAR_VOCAB'),
  ('APTIS_R_WORD_DEFINITION_MATCHING',  'APTIS', 'READING',   'MATCHING',          'Core Vocabulary: word-to-definition & synonym matching', 'APTIS_R_WORD_DEFINITION_MATCHING'),
  ('APTIS_R_SENTENCE_COMPREHENSION',    'APTIS', 'READING',   'GAP_SELECT',        'Reading Part 1: Short message gap selection', 'APTIS_R_SENTENCE_COMPREHENSION'),
  ('APTIS_R_TEXT_COHESION_ORDERING',    'APTIS', 'READING',   'ORDERING',          'Reading Part 2: Text cohesion sentence ordering', 'APTIS_R_TEXT_COHESION_ORDERING'),
  ('APTIS_R_OPINION_HEADING_MATCHING',  'APTIS', 'READING',   'MATCHING',          'Reading Part 3-4: Multi-speaker opinion & long-text heading matching', 'APTIS_R_OPINION_HEADING_MATCHING'),
  ('APTIS_L_SHORT_MONOLOGUE',           'APTIS', 'LISTENING', 'MCQ_SINGLE',        'Listening Part 1: Voicemail & short message recognition', 'APTIS_L_SHORT_MONOLOGUE'),
  ('APTIS_L_SPEAKER_MATCHING',          'APTIS', 'LISTENING', 'MATCHING',          'Listening Part 2: Multi-speaker monologue matching', 'APTIS_L_SPEAKER_MATCHING'),
  ('APTIS_L_OPINION_INFERENCE',         'APTIS', 'LISTENING', 'MCQ_SINGLE',        'Listening Part 3-4: Opinion & extended lecture inference', 'APTIS_L_OPINION_INFERENCE'),
  ('APTIS_W_SHORT_TEXT_CHAT',           'APTIS', 'WRITING',   'ESSAY',             'Writing Part 1-3: Club form & interactive chat responses', 'APTIS_W_SHORT_TEXT_CHAT'),
  ('APTIS_W_DUAL_REGISTER_EMAIL',       'APTIS', 'WRITING',   'ESSAY',             'Writing Part 4: Informal friend email + Formal manager email', 'APTIS_W_DUAL_REGISTER_EMAIL'),
  ('APTIS_S_PERSONAL_PICTURE',          'APTIS', 'SPEAKING',  'SPEAKING_RESPONSE', 'Speaking Part 1-2: Personal questions & picture description', 'APTIS_S_PERSONAL_PICTURE'),
  ('APTIS_S_LONG_TURN_POSTER',          'APTIS', 'SPEAKING',  'SPEAKING_RESPONSE', 'Speaking Part 3-4: Picture comparison & 2-minute topic long turn', 'APTIS_S_LONG_TURN_POSTER')
ON CONFLICT (code) DO NOTHING;

-- 5. Seed aggregate score functions for the 4 new exams
WITH t AS (
  INSERT INTO score_tables (exam_code, skill, scope, function) VALUES
    ('TOEIC_SW', 'TOTAL',   'EXAM', 'SUM'),
    ('TOEFL',    'TOTAL',   'EXAM', 'SUM'),
    ('VSTEP',    'WRITING', 'EXAM', 'VSTEP_WRITING_WEIGHTED'),
    ('VSTEP',    'OVERALL', 'EXAM', 'VSTEP_OVERALL'),
    ('APTIS',    'TOTAL',   'EXAM', 'SUM')
  ON CONFLICT DO NOTHING
  RETURNING id, exam_code
)
INSERT INTO score_table_versions (score_table_id, exam_code, version_no, status, entries)
SELECT id, exam_code, 1, 'PUBLISHED', '[]'::jsonb FROM t;

-- 6. Order practice_bank_types and practice_bank_exercises consistently across all 6 exams
CREATE OR REPLACE FUNCTION practice_bank_types()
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
   ORDER BY CASE qt.exam_code
              WHEN 'TOEIC' THEN 1
              WHEN 'TOEIC_SW' THEN 2
              WHEN 'IELTS' THEN 3
              WHEN 'TOEFL' THEN 4
              WHEN 'VSTEP' THEN 5
              WHEN 'APTIS' THEN 6
              ELSE 9
            END ASC,
            es.position ASC,
            qt.code ASC
$$;

CREATE OR REPLACE FUNCTION practice_bank_exercises(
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
   ORDER BY CASE qt.exam_code
              WHEN 'TOEIC' THEN 1
              WHEN 'TOEIC_SW' THEN 2
              WHEN 'IELTS' THEN 3
              WHEN 'TOEFL' THEN 4
              WHEN 'VSTEP' THEN 5
              WHEN 'APTIS' THEN 6
              ELSE 9
            END ASC,
            es.position ASC,
            qt.code ASC,
            grp.position ASC NULLS LAST,
            qv.created_at ASC
   LIMIT LEAST(GREATEST(COALESCE(p_limit, 50), 1), 300)
$$;
