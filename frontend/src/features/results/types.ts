/** The JSON of /api/results (F38), exam attempt history, and AI unlock. */
export type Json = null | boolean | number | string | Json[] | { [key: string]: Json };

export type ScoreLabel = 'PRELIMINARY' | 'OFFICIAL' | 'PENDING';
export type AiGradingState = 'DONE' | 'AI_FAILED' | 'TEACHER_QUEUE' | 'AI_LOCKED' | null;

export interface SkillScore {
  skill: string;
  aggregate: boolean;
  score: number | null;
  raw: number | null;
  rawMax: number | null;
  label: ScoreLabel;
  source: 'AUTO' | 'AI' | 'TEACHER' | null;
}

export interface QuestionStimulus {
  title?: string | null;
  instructions?: string | null;
  passage?: string | null;
  audioUrl?: string | null;
  imageUrl?: string | null;
}

export interface QuestionResult {
  questionId: string | null;
  questionVersionId?: string | null;
  sectionCode: string;
  skill: string;
  typeCode: string;
  typeName: string;
  interactionKind?: string | null;
  scored: boolean;
  correct: boolean;
  earned: number;
  max: number;
  answer: Json | null;
  correctAnswer: Json | null;
  explanation: string | null;
  transcript: string | null;
  content?: { [key: string]: Json } | null;
  audioUrl?: string | null;
  imageUrl?: string | null;
  groupVersionId?: string | null;
  groupPosition?: number | null;
  stimulus?: QuestionStimulus | null;
  bookmarked?: boolean;
  sampleAnswer?: string | null;
  gradingNotes?: string | null;
  hasRecording?: boolean;
  recordingSizeBytes?: number | null;
}

export interface AiFeedback {
  questionId: string;
  band: number;
  result: Json;
}

export interface TeacherFeedback {
  criteria: Json;
  comment: string;
  band: number;
}

export interface ProductiveFeedback {
  skill: string;
  ai: AiFeedback[];
  teacher: TeacherFeedback | null;
}

export interface AttemptResult {
  attemptId: string;
  testVersionId?: string | null;
  state: 'SCORING' | 'READY';
  examCode: string;
  variant?: string | null;
  testTitle?: string | null;
  interrupted: boolean;
  submittedAt: string | null;
  aiStatus?: AiGradingState;
  hasActiveAi?: boolean;
  skills: SkillScore[];
  questions: QuestionResult[];
  feedback: ProductiveFeedback[];
}

export interface AttemptHistoryItem {
  attemptId: string;
  testVersionId: string | null;
  examCode: string;
  variant: string | null;
  testTitle: string | null;
  submittedAt: string;
  submitReason: string | null;
  interrupted: boolean;
  graded: boolean;
  aiStatus: AiGradingState;
  skills: SkillScore[];
}

export interface TypeRate {
  typeCode: string;
  typeName: string;
  correct: number;
  total: number;
  rate: number;
}

export interface LessonRef {
  courseId: string;
  courseTitle: string;
  lessonId: string;
  title: string;
}

export interface Recommendation {
  typeCode: string;
  typeName: string;
  rate: number;
  lessons: LessonRef[];
}

export interface Weakness {
  exam: string | null;
  attempts: number;
  types: TypeRate[];
  recommendations: Recommendation[];
}
