import { useAuthStore } from '../../app/stores/auth';
import type { InteractionKind, Json, JsonObject } from '../exam/types';

export interface PracticeTypeSummary {
  code: string;
  examCode: 'TOEIC' | 'IELTS' | string;
  sectionCode: string;
  skill: 'LISTENING' | 'READING' | 'WRITING' | 'SPEAKING' | string;
  sectionPosition: number;
  interactionKind: InteractionKind;
  autoScored: boolean;
  name: string;
  exerciseCount: number;
}

export interface PracticeStimulus {
  title?: string | null;
  instructions?: string | null;
  passage?: string | null;
  audioUrl?: string | null;
  imageUrl?: string | null;
}

export interface PracticeExerciseView {
  versionId: string;
  questionId: string;
  examCode: 'TOEIC' | 'IELTS' | string;
  sectionCode: string;
  skill: 'LISTENING' | 'READING' | 'WRITING' | 'SPEAKING' | string;
  typeCode: string;
  typeName: string;
  interactionKind: InteractionKind;
  autoScored: boolean;
  points: number;
  content: JsonObject;
  audioUrl?: string | null;
  imageUrl?: string | null;
  stimulus?: PracticeStimulus | null;
  groupVersionId?: string | null;
  groupPosition?: number | null;
}

export interface PracticeCheckResult {
  correct: boolean;
  earned: number;
  maxPoints: number;
  autoScored: boolean;
  correctAnswer: string;
  explanation?: string | null;
  transcript?: string | null;
  sampleAnswer?: string | null;
  wordCount?: number | null;
}

export interface PracticeAiGradeResult {
  band: number;
  model: string;
  result: JsonObject;
}

export class AiPackageRequiredError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'AiPackageRequiredError';
  }
}

export async function aiGradePracticeExercise(questionVersionId: string, text: string): Promise<PracticeAiGradeResult> {
  const tok = useAuthStore.getState().accessToken;
  if (!tok) {
    throw new AiPackageRequiredError('Hãy đăng nhập và kích hoạt Gói AI gắn theo tài khoản để dùng AI chấm bài.');
  }
  const res = await fetch('/api/practice/ai-grade', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Accept: 'application/json',
      Authorization: `Bearer ${tok}`,
    },
    body: JSON.stringify({ questionVersionId, text }),
  });
  if (res.status === 401 || res.status === 403) {
    throw new AiPackageRequiredError('Bạn cần mua Gói AI (gắn theo tài khoản, áp dụng toàn bộ khoá học) để dùng AI chấm Writing & Speaking.');
  }
  if (!res.ok) {
    throw new Error(`Không chấm được bài bằng AI (${res.status})`);
  }
  return (await res.json()) as PracticeAiGradeResult;
}

export async function fetchPracticeTypes(signal?: AbortSignal): Promise<PracticeTypeSummary[]> {
  const res = await fetch('/api/practice/types', {
    method: 'GET',
    headers: { Accept: 'application/json' },
    signal,
  });
  if (!res.ok) {
    throw new Error(`Failed to load practice types (${res.status})`);
  }
  return (await res.json()) as PracticeTypeSummary[];
}

export interface PracticeFilterParams {
  examCode?: string;
  skill?: string;
  typeCode?: string;
  autoScoredOnly?: boolean;
  limit?: number;
}

export async function fetchPracticeExercises(params: PracticeFilterParams = {}, signal?: AbortSignal): Promise<PracticeExerciseView[]> {
  const qs = new URLSearchParams();
  if (params.examCode) qs.set('examCode', params.examCode);
  if (params.skill) qs.set('skill', params.skill);
  if (params.typeCode) qs.set('typeCode', params.typeCode);
  if (params.autoScoredOnly) qs.set('autoScoredOnly', 'true');
  if (params.limit) qs.set('limit', String(params.limit));
  const query = qs.toString();
  const res = await fetch(`/api/practice/exercises${query ? `?${query}` : ''}`, {
    method: 'GET',
    headers: { Accept: 'application/json' },
    signal,
  });
  if (!res.ok) {
    throw new Error(`Failed to load practice exercises (${res.status})`);
  }
  return (await res.json()) as PracticeExerciseView[];
}

export async function checkPracticeExercise(questionVersionId: string, answer: Json): Promise<PracticeCheckResult> {
  const res = await fetch('/api/practice/check', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
    body: JSON.stringify({ questionVersionId, answer }),
  });
  if (!res.ok) {
    throw new Error(`Failed to check practice answer (${res.status})`);
  }
  return (await res.json()) as PracticeCheckResult;
}

export interface MockExamSectionSummary {
  position: number;
  sectionCode: string;
  skill: string;
  durationSec: number;
  questionCount: number;
}

export interface MockExamSummary {
  testId: string;
  testVersionId: string;
  examCode: string;
  variant?: string | null;
  title: string;
  maxResumes: number;
  totalDurationSec: number;
  totalQuestions: number;
  sections: MockExamSectionSummary[];
  entitled: boolean;
  activeAttemptId?: string | null;
}

export async function fetchMockExams(examCode?: string, signal?: AbortSignal): Promise<MockExamSummary[]> {
  const qs = new URLSearchParams();
  if (examCode) qs.set('examCode', examCode);
  const url = `/api/practice/mock-exams${qs.toString() ? `?${qs.toString()}` : ''}`;
  const tok = useAuthStore.getState().accessToken;
  const headers: Record<string, string> = { Accept: 'application/json' };
  if (tok) headers.Authorization = `Bearer ${tok}`;
  let res = await fetch(url, { method: 'GET', headers, signal });
  if (res.status === 401 && tok) {
    res = await fetch(url, { method: 'GET', headers: { Accept: 'application/json' }, signal });
  }
  if (!res.ok) {
    throw new Error(`Failed to load virtual mock exams (${res.status})`);
  }
  return (await res.json()) as MockExamSummary[];
}
