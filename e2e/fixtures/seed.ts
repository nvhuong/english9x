import { env, json, request } from '../helpers/env';
import { notImplemented } from './notImplemented';

export interface SeededLearner { email: string; password: string; userId: string; verified: boolean }
export interface SeededTest { testId: string; title: string }
export interface SeededCenter {
  orgId: string;
  admin: { email: string; password: string };
  teachers: Array<{ email: string; password: string }>;
  learners: Array<{ email: string; password: string }>;
}
export interface UserInfo { count: number; userId?: string; hasPassword?: boolean; emailVerified?: boolean; hasConsent?: boolean; displayName?: string | null; identities?: number }

const seedHeaders = (): Record<string, string> => ({ 'content-type': 'application/json', 'x-e2e-seed-secret': env.seedSecret });

/** POST /api/test/seed/<name>: the backend route exists only under the Spring profile `e2e` and needs the shared secret header. */
async function post<T>(name: string, body?: unknown): Promise<T> {
  return json<T>(`${env.baseURL}/api/test/seed/${name}`, {
    method: 'POST',
    headers: seedHeaders(),
    body: body === undefined ? undefined : JSON.stringify(body),
  });
}

/**
 * Test-data factory. Every function returns data under unique emails/ids so parallel tests do not collide.
 * Functions whose modules are not built yet throw NotImplementedError naming the task that fills them in.
 */
export const seed = {
  /** Real today: proves the e2e profile is active and reports which DB login the seed code writes as. */
  ping: () => post<{ status: 'ok'; seedLogin: string }>('ping'),

  /**
   * A learner with a known password who can sign in (P1.4). Verified by default; `verified: false` leaves the mailbox
   * unconfirmed. Not the real sign-up path (use auth.registerLearner for that): it exists so other features can start
   * from "a signed-in-able person" without going through the form.
   */
  verifiedLearner: (opts: { email?: string; password?: string; displayName?: string; verified?: boolean; locale?: 'vi' | 'en' } = {}) =>
    post<{ userId: string; email: string; password: string; verified: boolean }>('learner', opts).then((r): SeededLearner => r),

  /** What the database holds for an address: number of accounts, whether it has a password, verified, consent, name, linked identities. */
  userInfo: (email: string) => post<UserInfo>('user-info', { email }),

  /**
   * Calls the guard billing uses before checkout (identity.api.UserDirectory#requireVerified) as that user.
   * Resolves to 200 when the email is verified and 403 when it is not. TODO(P5.1): the real checkout takes over.
   */
  requireVerified: async (userId: string): Promise<number> =>
    (await request(`${env.baseURL}/api/test/seed/require-verified`, { method: 'POST', headers: seedHeaders(), body: JSON.stringify({ userId }) })).status,

  /**
   * A verified learner who holds an active plan on `courses` published courses (order-sourced entitlements of 30 days, as the confirmation of
   * an order in P5.2 will make them). The courses are real rows of the catalog's course table (billing seed, P5.1); the lesson pages come with P3.1.
   */
  learnerWithPlan: async (opts: { courses: number | string[]; examCode?: 'IELTS' | 'TOEIC'; withAi?: boolean } = { courses: 1 }): Promise<SeededLearner & { courseIds: string[] }> => {
    const learner = await seed.verifiedLearner();
    const n = Array.isArray(opts.courses) ? opts.courses.length : opts.courses;
    const courseIds: string[] = [];
    for (let i = 0; i < n; i++) {
      const course = await seed.billing.course(opts.examCode);
      await seed.billing.entitlement({ userId: learner.userId, courseId: course.courseId, endsInDays: 30 });
      courseIds.push(course.courseId);
    }
    if (opts.withAi !== false) {
      await seed.billing.aiEntitlement({ userId: learner.userId, endsInDays: 30 });
    }
    return { ...learner, courseIds };
  },

  /** Billing fixtures (P5.1): courses, entitlements with any dates, aged orders, the real jobs on demand, the real access gate asked as a person. */
  billing: {
    course: (examCode?: string) => post<{ courseId: string; code: string }>('billing/course', examCode ? { examCode } : undefined),
    entitlement: (opts: { userId: string; courseId: string; startsInMonths?: number; endsInMonths?: number; startsInDays?: number; endsInDays?: number; endsInHours?: number; endsInSeconds?: number }) => post<{ entitlementId: string }>('billing/entitlement', opts),
    aiEntitlement: (opts: { userId: string; startsInDays?: number; endsInDays?: number; endsInHours?: number; endsInSeconds?: number }) => post<{ aiEntitlementId: string }>('billing/ai-entitlement', opts),
    agedOrder: (opts: { userId: string; planId: string; ageDays: number }) => post<{ orderId: string; code: string }>('billing/aged-order', opts),
    runJob: (type: 'expire_orders' | 'expire_entitlements' | 'plan_expiry_reminder') => post<{ queued: string }>('billing/run-job', { type }),
    gate: (opts: { userId: string; courseId: string; attemptStartedDaysAgo?: number }) => post<{ activeFor: boolean; canContinueAttempt?: boolean }>('billing/gate', opts),
  },

  /**
   * Automatic scoring (P4.1). Scoring converts only with a PUBLISHED score table and P2.1 seeds none, so a spec publishes one for its own test first
   * (`scaled[raw]` = the score for `raw` right answers; a TEST-scope table, so no other spec's table collides). `scores` reads what scoring wrote
   * until the results page (P4.4) shows it.
   */
  grading: {
    scoreTable: (opts: { testVersionId: string; skill: string; scaled: number[] }) => post<{ scoreTableId: string; versionId: string }>('grading/score-table', opts),
    scores: (attemptId: string) =>
      post<{
        scores: Array<{ skill: string; kind: string; source: string; raw: number | null; rawMax: number | null; scaled: number | null; scoreTableVersionId: string | null }>;
        graded: boolean;
        interrupted?: boolean;
        announced?: boolean;
      }>('grading/scores', { attemptId }),
    /** What the AI grading wrote (P4.2): `state` is null until it decided; one evaluation per graded response. */
    ai: (attemptId: string) =>
      post<{
        state: 'DONE' | 'AI_FAILED' | 'TEACHER_QUEUE' | 'AI_LOCKED' | null;
        evaluations: Array<{ section: string; model: string; inputTokens: number; outputTokens: number; costVnd: number; band: number; result: string }>;
      }>('grading/ai', { attemptId }),
    /** The grading mode of one test (a TEST-scope policy row, like the administrator's screen writes): TEACHER or BOTH put the attempts of that test in the teachers' queue (P4.3). */
    policy: (opts: { testVersionId: string; mode: 'AI' | 'TEACHER' | 'BOTH' }) => post<{ mode: string }>('grading/policy', opts),
    /** The teachers' queue item of an attempt (null until the policy or the AI put it there) and the teacher reviews written for it (with the AI band and the deviation). */
    queue: (attemptId: string) =>
      post<{
        item: { id: string; state: 'OPEN' | 'CLAIMED' | 'DONE'; reason: string; grading_org_id: string | null; claimed_by: string | null; version: number } | null;
        reviews: Array<{ skill: string; teacherId: string; band: number; aiBand: number | null; deviation: number | null; comment: string }>;
      }>('grading/queue', { attemptId }),
    /** The deadline of the claim on the attempt's item passes; the real release_expired_claim job (every few seconds in the E2E stack) then returns the item to the queue. With `dueInMinutes` the deadline instead moves to that many minutes from now: the claim stays and the same job warns the teacher (GRADING_CLAIM_DUE). */
    expireClaim: (attemptId: string, opts: { dueInMinutes?: number } = {}) => post<{ expired: boolean }>('grading/queue/expire', { attemptId, ...opts }),
  },

  /** Course fixtures (P3.1): the REAL lesson gate asked as a person, with the progress the test states (the learning module that owns the real progress is P3.2). */
  course: {
    gate: (opts: { userId: string; orgId: string | null; lessonId: string; completed?: Array<{ lessonId: string; score?: number | null }> }) =>
      post<{ access: 'ALLOWED' | 'NOT_ENTITLED' | 'LOCKED' }>('course/gate', opts),
  },

  /**
   * A published TOEIC L&R test (200 questions, parts P1-P7), made through the real CMS and review (P3.4). `parts[].questions[].answer` is the right answer
   * of each question, in the form the exam room sends it.
   */
  publishedToeicTest: async (): Promise<SeededTest & import('./exam').SeededExam> => (await import('./exam')).publishedToeicTest(),

  /** A published TOEIC test of two short timed parts (P2 Listening: 1 question; P5 Reading: 2 questions), same path as above. For F30 / F31. */
  publishedShortToeicTest: async (durations: { listening: number; reading: number }): Promise<SeededTest & import('./exam').SeededExam> =>
    (await import('./exam')).publishedShortToeicTest(durations),

  /** A published IELTS test of the given variant (Listening with audio, Reading with a passage, Writing, Speaking), same path as above. */
  publishedIeltsTest: async (opts: { variant: 'AC' | 'GT'; durationSec?: number; maxResumes?: number }): Promise<SeededTest & import('./exam').SeededExam> => (await import('./exam')).publishedIeltsTest(opts),

  /**
   * An organisation, created as the table owner (no SYS_ADMIN session needed to set the scene). To test the real creation
   * flow drive the admin screen instead (F05).
   */
  organization: (opts: { name?: string; type?: 'CENTER' | 'ENTERPRISE' } = {}) =>
    post<{ orgId: string; name: string; type: string }>('organization', opts),

  /** Makes a person a member of an organisation with the given roles (the membership row first, like every real path). */
  member: (opts: { orgId: string; userId: string; roles?: Array<{ role: string; examCode?: string | null }> }) =>
    post<{ status: string }>('membership', { ...opts, roles: (opts.roles ?? []).map((r) => ({ role: r.role, examCode: r.examCode ?? null })) }),

  /** An English9x-level role (no organisation): AUTHOR / REVIEWER / TEACHER of an exam, or SYS_ADMIN. */
  staffGrant: (opts: { userId: string; role: string; examCode?: string | null }) =>
    post<{ status: string }>('staff-grant', { ...opts, examCode: opts.examCode ?? null }),

  /** What the server's own Authz (used by the CMS and every module) answers for "role R, optionally for exam X" for that person in that context. */
  authz: (opts: { userId: string; orgId?: string | null; role: string; examCode?: string | null }) =>
    post<{ allowed: boolean; canReviewOwnVersion: boolean }>('authz', { orgId: null, examCode: null, ...opts }),

  /** A verified person who holds SYS_ADMIN, who can sign in through the real login screen. The operator's script does this in production. */
  sysAdmin: async (opts: { email?: string; password?: string; displayName?: string } = {}): Promise<SeededLearner> => {
    const learner = await seed.verifiedLearner({ displayName: 'Quản trị hệ thống', ...opts });
    await seed.staffGrant({ userId: learner.userId, role: 'SYS_ADMIN' });
    return learner;
  },

  /**
   * Publishes the event the review workflow publishes ('requested' | 'changes' | 'approved') through the real event registry, so the
   * real notification listeners, jobs, mail and Telegram take over. A stand-in for the CMS review screens (P2.9); `orgId` omitted =
   * an English9x review. 'requested' goes to the REVIEWERs of `examCode` in that context; the other two to `authorId`.
   */
  reviewEvent: (opts: { kind: 'requested' | 'changes' | 'approved'; authorId: string; examCode?: string; orgId?: string | null }) =>
    post<{ reviewId: string; kind: string }>('review-event', { examCode: 'IELTS', orgId: null, ...opts }),

  /**
   * Runs the REAL review workflow for a stand-in content version ("e2e_doc") until P2 brings real content: the author submits it and the
   * reviewer approves it (outcome 'approved'), sends it back ('changes') or it is left in review ('submitted'). Authz, RLS, the lifecycle
   * trigger, the events and the audit log all run for real; the people need an AUTHOR / REVIEWER grant for `examCode` in that context
   * (`seed.staffGrant` for the English9x context, `seed.member` for an organisation). The CMS review screens (P2.9) replace this.
   */
  reviewFlow: (opts: { authorId: string; reviewerId?: string; examCode?: string; orgId?: string | null; outcome?: 'submitted' | 'approved' | 'changes' }) =>
    post<{ reviewId: string; versionId: string; outcome: string }>('review-flow', { examCode: 'IELTS', orgId: null, outcome: 'approved', ...opts }),

  /**
   * The same REAL review (Authz, RLS, lifecycle trigger, events, audit) for a version the CMS made: `type` 'question', 'question_group', 'strategy_lesson', 'score_table' or 'grading_skill', the id of
   * the version. The author submits it (and must be its creator), the reviewer approves it (outcome 'approved'), sends it back ('changes'), or it is
   * left in review ('submitted'). A stand-in for the CMS review screens (P2.9).
   */
  reviewVersion: (opts: { type: 'question' | 'question_group' | 'strategy_lesson' | 'score_table' | 'grading_skill' | 'test' | 'course'; versionId: string; authorId: string; reviewerId?: string; orgId?: string | null; outcome?: 'submitted' | 'approved' | 'changes' }) =>
    post<{ reviewId: string; versionId: string; outcome: string }>('review-version', { orgId: null, outcome: 'approved', ...opts }),

  /** A centre with teachers and learners (classes, members). Needs the classroom module. */
  center: (_opts: { teachers: number; learners: number }): Promise<SeededCenter> =>
    notImplemented('seed.center', 'P6.1 (members and classes); organisations themselves exist since P1.5 (seed.organization, seed.member)'),
};
