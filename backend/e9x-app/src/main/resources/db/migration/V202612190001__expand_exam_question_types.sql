-- Expand catalog with 6 exam-specific question types across TOEIC (new-format ETS L&R) and IELTS (single-answer MCQ & process ordering),
-- bringing the catalog from 31 to 37 question types and activating all 12/12 interaction kinds (including ORDERING).

INSERT INTO question_types (code, exam_code, section_code, interaction_kind, name, excel_template_id) VALUES
  ('TOEIC_P6_SENTENCE_INSERTION',     'TOEIC', 'P6', 'GAP_SELECT', 'Part 6 Sentence Insertion', 'TOEIC_P6_SENTENCE_INSERTION'),
  ('TOEIC_P7_SENTENCE_INSERTION',     'TOEIC', 'P7', 'MCQ_SINGLE', 'Part 7 Sentence Insertion', 'TOEIC_P7_SENTENCE_INSERTION'),
  ('TOEIC_P7_TEXT_MESSAGE_CHAIN',     'TOEIC', 'P7', 'MCQ_SINGLE', 'Part 7 Text Message Chain', 'TOEIC_P7_TEXT_MESSAGE_CHAIN'),

  ('IELTS_L_MULTIPLE_CHOICE_SINGLE',  'IELTS', 'LISTENING', 'MCQ_SINGLE', 'Listening: multiple choice (single answer)', 'IELTS_L_MULTIPLE_CHOICE_SINGLE'),
  ('IELTS_R_MULTIPLE_CHOICE_SINGLE',  'IELTS', 'READING', 'MCQ_SINGLE', 'Reading: multiple choice (single answer)', 'IELTS_R_MULTIPLE_CHOICE_SINGLE'),
  ('IELTS_R_FLOW_CHART_ORDERING',     'IELTS', 'READING', 'ORDERING', 'Reading: process & flow-chart ordering', 'IELTS_R_FLOW_CHART_ORDERING')
ON CONFLICT (code) DO NOTHING;
