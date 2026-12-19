-- Complete TOEIC upgrade:
--   1. Authorize signed media links (/api/media/{id}/url) for audioMediaId & imageMediaId referenced inside
--      `embedded-question` blocks of any strategy_lesson_version in a learner's entitled course.
--   2. Add 3 official ETS New-Format TOEIC Question Types:
--        - TOEIC_P3_IMPLIED_MEANING (Part 3 Conversations: Speaker Implied Meaning with quoted utterance)
--        - TOEIC_P4_IMPLIED_MEANING (Part 4 Short Talks: Speaker Implied Meaning with quoted utterance)
--        - TOEIC_P7_TRIPLE_PASSAGE  (Part 7 Reading: Triple Passages 5-Question Cross-Reference)
--      bringing TOEIC L&R to 16 types (24 TOEIC + TOEIC_SW types, 93 total platform types).

CREATE OR REPLACE FUNCTION course_ids_with_media(p_media uuid) RETURNS SETOF uuid
  LANGUAGE sql STABLE SECURITY DEFINER SET search_path = pg_catalog, public, pg_temp AS $$
  SELECT DISTINCT v.course_id
    FROM course_versions v JOIN course_lessons l ON l.course_version_id = v.id
   WHERE v.status IN ('PUBLISHED', 'ARCHIVED')
     AND ((l.kind = 'LESSON' AND EXISTS (
             SELECT 1 FROM strategy_lesson_versions s
              WHERE s.id = l.ref_id
                AND (position(p_media::text IN s.blocks::text) > 0
                     OR EXISTS (
                       SELECT 1 FROM jsonb_array_elements(s.blocks) b
                         JOIN question_versions q ON q.id::text = (b ->> 'questionVersionId')
                        WHERE b ->> 'type' = 'embedded-question'
                          AND position(p_media::text IN q.content::text) > 0
                     ))))
          OR (l.kind <> 'LESSON' AND EXISTS (
                SELECT 1 FROM test_part_groups pg
                  JOIN question_group_versions g ON g.id = pg.group_version_id
                 WHERE pg.test_version_id = l.ref_id
                   AND (position(p_media::text IN g.content::text) > 0
                        OR EXISTS (SELECT 1 FROM question_group_items i JOIN question_versions q ON q.id = i.question_version_id
                                    WHERE i.group_version_id = g.id AND position(p_media::text IN q.content::text) > 0)))))
$$;

INSERT INTO question_types (code, exam_code, section_code, interaction_kind, name, excel_template_id) VALUES
  ('TOEIC_P3_IMPLIED_MEANING', 'TOEIC', 'P3', 'MCQ_SINGLE', 'Part 3 Conversations: Speaker Implied Meaning', 'TOEIC_P3_IMPLIED_MEANING'),
  ('TOEIC_P4_IMPLIED_MEANING', 'TOEIC', 'P4', 'MCQ_SINGLE', 'Part 4 Talks: Speaker Implied Meaning', 'TOEIC_P4_IMPLIED_MEANING'),
  ('TOEIC_P7_TRIPLE_PASSAGE',  'TOEIC', 'P7', 'MCQ_SINGLE', 'Part 7 Reading: Triple Passages (5-Question Cross-Reference)', 'TOEIC_P7_TRIPLE_PASSAGE')
ON CONFLICT (code) DO NOTHING;
