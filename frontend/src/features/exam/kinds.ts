import type { InteractionKind, Json, JsonObject } from './types';

/** The interaction kind of each catalog question type (the exam DTO carries the type code only; this mirrors the V2026111000 catalog seed). */
const BY_TYPE: Record<string, InteractionKind> = {
  // 1. TOEIC Listening & Reading (16)
  TOEIC_P1_PHOTO: 'MCQ_SINGLE', TOEIC_P2_QUESTION_RESPONSE: 'MCQ_SINGLE',
  TOEIC_P3_CONVERSATION: 'MCQ_SINGLE', TOEIC_P3_GRAPHIC: 'MCQ_SINGLE', TOEIC_P3_IMPLIED_MEANING: 'MCQ_SINGLE',
  TOEIC_P4_TALK: 'MCQ_SINGLE', TOEIC_P4_GRAPHIC: 'MCQ_SINGLE', TOEIC_P4_IMPLIED_MEANING: 'MCQ_SINGLE',
  TOEIC_P5_INCOMPLETE_SENTENCE: 'MCQ_SINGLE',
  TOEIC_P6_TEXT_COMPLETION: 'GAP_SELECT', TOEIC_P6_SENTENCE_INSERTION: 'GAP_SELECT',
  TOEIC_P7_SINGLE_PASSAGE: 'MCQ_SINGLE', TOEIC_P7_MULTIPLE_PASSAGES: 'MCQ_SINGLE', TOEIC_P7_TRIPLE_PASSAGE: 'MCQ_SINGLE',
  TOEIC_P7_SENTENCE_INSERTION: 'MCQ_SINGLE', TOEIC_P7_TEXT_MESSAGE_CHAIN: 'MCQ_SINGLE',
  // 2. TOEIC Speaking & Writing (8)
  TOEIC_SW_S_READ_ALOUD: 'SPEAKING_RESPONSE', TOEIC_SW_S_DESCRIBE_PICTURE: 'SPEAKING_RESPONSE',
  TOEIC_SW_S_RESPOND_QUESTIONS: 'SPEAKING_RESPONSE', TOEIC_SW_S_PROPOSE_USING_INFO: 'SPEAKING_RESPONSE',
  TOEIC_SW_S_EXPRESS_OPINION: 'SPEAKING_RESPONSE',
  TOEIC_SW_W_PICTURE_SENTENCE: 'ESSAY', TOEIC_SW_W_EMAIL_RESPONSE: 'ESSAY', TOEIC_SW_W_OPINION_ESSAY: 'ESSAY',
  // 3. IELTS Academic & General (27)
  IELTS_L_MULTIPLE_CHOICE: 'MCQ_MULTI', IELTS_L_MULTIPLE_CHOICE_SINGLE: 'MCQ_SINGLE', IELTS_L_MATCHING: 'MATCHING',
  IELTS_L_PLAN_MAP_DIAGRAM_LABELLING: 'LABEL_DIAGRAM',
  IELTS_L_FORM_NOTE_TABLE_FLOW_CHART_SUMMARY_COMPLETION: 'GAP_TYPED', IELTS_L_SENTENCE_COMPLETION: 'GAP_TYPED',
  IELTS_L_SHORT_ANSWER: 'SHORT_ANSWER',
  IELTS_R_MULTIPLE_CHOICE: 'MCQ_MULTI', IELTS_R_MULTIPLE_CHOICE_SINGLE: 'MCQ_SINGLE', IELTS_R_FLOW_CHART_ORDERING: 'ORDERING',
  IELTS_R_IDENTIFYING_INFORMATION: 'TRUE_FALSE_NG', IELTS_R_IDENTIFYING_WRITERS_VIEWS: 'YES_NO_NG',
  IELTS_R_MATCHING_INFORMATION: 'MATCHING', IELTS_R_MATCHING_HEADINGS: 'MATCHING',
  IELTS_R_MATCHING_FEATURES: 'MATCHING', IELTS_R_MATCHING_SENTENCE_ENDINGS: 'MATCHING',
  IELTS_R_SUMMARY_COMPLETION_FROM_LIST: 'MATCHING',
  IELTS_R_SENTENCE_COMPLETION: 'GAP_TYPED', IELTS_R_SUMMARY_NOTE_TABLE_FLOW_CHART_COMPLETION: 'GAP_TYPED',
  IELTS_R_DIAGRAM_LABEL_COMPLETION: 'LABEL_DIAGRAM', IELTS_R_SHORT_ANSWER: 'SHORT_ANSWER',
  IELTS_W_AC_TASK1: 'ESSAY', IELTS_W_GT_TASK1: 'ESSAY', IELTS_W_TASK2: 'ESSAY',
  IELTS_S_PART1: 'SPEAKING_RESPONSE', IELTS_S_PART2: 'SPEAKING_RESPONSE', IELTS_S_PART3: 'SPEAKING_RESPONSE',
  // 4. TOEFL iBT (18)
  TOEFL_R_FACTUAL_DETAIL: 'MCQ_SINGLE', TOEFL_R_VOCABULARY: 'MCQ_SINGLE', TOEFL_R_INFERENCE_PURPOSE: 'MCQ_SINGLE',
  TOEFL_R_SENTENCE_SIMPLIFICATION: 'MCQ_SINGLE', TOEFL_R_INSERT_TEXT: 'MCQ_SINGLE',
  TOEFL_R_PROSE_SUMMARY: 'MCQ_MULTI', TOEFL_R_FILL_TABLE: 'MATCHING',
  TOEFL_L_GIST: 'MCQ_SINGLE', TOEFL_L_DETAIL: 'MCQ_MULTI', TOEFL_L_FUNCTION_ATTITUDE: 'MCQ_SINGLE',
  TOEFL_L_ORGANIZATION_CONNECTING: 'MATCHING', TOEFL_L_PROCESS_ORDERING: 'ORDERING',
  TOEFL_S_TASK1_INDEPENDENT: 'SPEAKING_RESPONSE', TOEFL_S_TASK2_CAMPUS: 'SPEAKING_RESPONSE',
  TOEFL_S_TASK3_ACADEMIC_CONCEPT: 'SPEAKING_RESPONSE', TOEFL_S_TASK4_LECTURE_SUMMARY: 'SPEAKING_RESPONSE',
  TOEFL_W_INTEGRATED: 'ESSAY', TOEFL_W_ACADEMIC_DISCUSSION: 'ESSAY',
  // 5. VSTEP B1-B2-C1 (12)
  VSTEP_L_PART1_ANNOUNCEMENT: 'MCQ_SINGLE', VSTEP_L_PART2_CONVERSATION: 'MCQ_SINGLE', VSTEP_L_PART3_LECTURE: 'MCQ_SINGLE',
  VSTEP_R_MAIN_IDEA_DETAIL: 'MCQ_SINGLE', VSTEP_R_VOCAB_REFERENCE: 'MCQ_SINGLE',
  VSTEP_R_INFERENCE_PURPOSE: 'MCQ_SINGLE', VSTEP_R_SENTENCE_INSERTION: 'MCQ_SINGLE',
  VSTEP_W_TASK1_INTERACTION: 'ESSAY', VSTEP_W_TASK2_ESSAY: 'ESSAY',
  VSTEP_S_PART1_SOCIAL: 'SPEAKING_RESPONSE', VSTEP_S_PART2_SOLUTION: 'SPEAKING_RESPONSE', VSTEP_S_PART3_TOPIC_DEVELOPMENT: 'SPEAKING_RESPONSE',
  // 6. Aptis ESOL (12)
  APTIS_R_GRAMMAR_VOCAB: 'MCQ_SINGLE', APTIS_R_WORD_DEFINITION_MATCHING: 'MATCHING',
  APTIS_R_SENTENCE_COMPREHENSION: 'GAP_SELECT', APTIS_R_TEXT_COHESION_ORDERING: 'ORDERING',
  APTIS_R_OPINION_HEADING_MATCHING: 'MATCHING',
  APTIS_L_SHORT_MONOLOGUE: 'MCQ_SINGLE', APTIS_L_SPEAKER_MATCHING: 'MATCHING', APTIS_L_OPINION_INFERENCE: 'MCQ_SINGLE',
  APTIS_W_SHORT_TEXT_CHAT: 'ESSAY', APTIS_W_DUAL_REGISTER_EMAIL: 'ESSAY',
  APTIS_S_PERSONAL_PICTURE: 'SPEAKING_RESPONSE', APTIS_S_LONG_TURN_POSTER: 'SPEAKING_RESPONSE',
};

/** Known code, else guessed from the shape of the content (a type added to the catalog later still renders). */
export function kindOfQuestion(typeCode: string, content: JsonObject): InteractionKind {
  const known = BY_TYPE[typeCode];
  if (known) return known;
  if (typeCode.includes('_S_')) return 'SPEAKING_RESPONSE';
  if ('prompt' in content) return 'ESSAY';
  if ('items' in content && 'choices' in content) return 'MATCHING';
  if ('items' in content && !('choices' in content)) return 'ORDERING';
  if ('statement' in content) return typeCode.includes('WRITERS') ? 'YES_NO_NG' : 'TRUE_FALSE_NG';
  if (typeof content.text === 'string' && content.text.includes('[[')) return 'GAP_TYPED';
  if (Array.isArray(content.options)) return typeof content.selectCount === 'number' ? 'MCQ_MULTI' : 'MCQ_SINGLE';
  return 'SHORT_ANSWER';
}

export const text = (v: Json | undefined): string => (typeof v === 'string' ? v : typeof v === 'number' ? String(v) : '');
export const objects = (v: Json | undefined): JsonObject[] => (Array.isArray(v) ? (v.filter((x) => x && typeof x === 'object' && !Array.isArray(x)) as JsonObject[]) : []);
export const stringsOf = (v: Json | undefined): string[] => (Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string') : []);
export interface Option { key: string; text: string }
export const optionsOf = (v: Json | undefined): Option[] => objects(v).map((o, i) => ({ key: text(o.key) || String(i + 1), text: text(o.text) }));

/** Gap numbers of a `... [[1]] ... [[2]]` text, in order. */
export const gapsOf = (source: string): string[] => [...source.matchAll(/\[\[(\d+)]]/g)].map((m) => m[1]!);

export function isAnswered(value: Json | undefined): boolean {
  if (value === undefined || value === null) return false;
  if (typeof value === 'string') return value.trim() !== '';
  if (Array.isArray(value)) return value.some((v) => typeof v === 'string' && v.trim() !== '');
  return true;
}

export function countWords(s: string): number {
  const t = s.trim();
  return t === '' ? 0 : t.split(/\s+/).length;
}
