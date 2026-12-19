/**
 * Zero-Mock End-to-End Verification:
 *  1. 1 User buys MULTIPLE courses (IELTS + VSTEP + TOEFL + APTIS across multiple orders) WITHOUT an AI package.
 *  2. Sits IELTS & VSTEP Virtual Exams -> Listening & Reading auto-scored immediately, Writing & Speaking gated as AI_LOCKED (and Practice Arena AI Coach returns 403).
 *  3. Same user buys 1 USER-SCOPED AI PACKAGE on /checkout?kind=AI (NO course selection required; bound directly to user_id).
 *  4. Admin confirms VietQR payment -> single AI entitlement activates globally across ALL courses of that user:
 *     - Automatically unlocks & grades BOTH IELTS and VSTEP submitted exams (Writing + Speaking + Official OVERALL score + CEFR/VSTEP badge)!
 *     - Unlocks Practice Arena AI Pro Coach on TOEFL Writing (3rd course of the user)!
 *     - Displays live AI status & Exam Attempt History on /mock-exams, /progress, and /results/weakness!
 */
import AxeBuilder from '@axe-core/playwright';
import { test, expect } from '../fixtures';
import { api } from '../fixtures/org';
import { env, poll } from '../helpers/env';
import path from 'node:path';

const ARTIFACT_DIR = 'C:/Users/admin/.gemini/antigravity/brain/5e7f9e1a-d7d9-494c-b476-f2760eb3210e';
const WEBM = Buffer.concat([Buffer.from([0x1a, 0x45, 0xdf, 0xa3]), Buffer.alloc(96, 1)]);

const IELTS_MOCK_VERSION = '88888888-1111-4000-8000-000000000003';
const VSTEP_MOCK_VERSION = '88888888-1111-4000-8000-000000000005';

async function sit4SkillVirtualExam(
  request: import('@playwright/test').APIRequestContext,
  token: string,
  testVersionId: string,
  essayText: string,
): Promise<string> {
  const started = await api(token, 'POST', '/api/exam/attempts', { body: { testVersionId } });
  expect(started.status, started.text).toBe(201);
  let view = started.body;
  const attemptId = view.attemptId as string;

  // Answer Listening questions accurately for realistic Band 7.0+ / VSTEP B2-C1 Official Score Reports
  await new Promise((r) => setTimeout(r, 350));
  const lQuestions = view.currentSection.groups.flatMap((g: any) => g.questions);
  const lAnswers: unknown[] =
    testVersionId === IELTS_MOCK_VERSION ? [['C'], ['4', 'jacket'], ['A', 'C']] : ['C', 'A', 'A'];
  for (let idx = 0; idx < lQuestions.length && idx < lAnswers.length; idx++) {
    await api(token, 'PUT', `/api/exam/attempts/${attemptId}/responses/${lQuestions[idx].questionId}`, {
      body: { answer: lAnswers[idx], answeredAt: new Date(Date.parse(view.serverNow) + 150 + idx * 20).toISOString() },
    });
  }

  // Advance LISTENING -> READING
  const rRes = await api(token, 'POST', `/api/exam/attempts/${attemptId}/sections/LISTENING/finish`);
  expect(rRes.status, rRes.text).toBe(200);
  view = rRes.body;

  // Answer 3/4 Reading questions right and 1 intentionally wrong so Weakness Radar has live diagnostic stats!
  await new Promise((r) => setTimeout(r, 350));
  const rQuestions = view.currentSection.groups.flatMap((g: any) => g.questions);
  const rAnswers: unknown[] =
    testVersionId === IELTS_MOCK_VERSION
      ? ['TRUE', ['i', 'ii'], ['12'], ['A', 'B', 'C', 'D']]
      : ['B', 'A', 'A', 'C'];
  for (let idx = 0; idx < rQuestions.length && idx < rAnswers.length; idx++) {
    await api(token, 'PUT', `/api/exam/attempts/${attemptId}/responses/${rQuestions[idx].questionId}`, {
      body: { answer: rAnswers[idx], answeredAt: new Date(Date.parse(view.serverNow) + 150 + idx * 20).toISOString() },
    });
  }

  // Advance READING -> WRITING
  const wRes = await api(token, 'POST', `/api/exam/attempts/${attemptId}/sections/READING/finish`);
  expect(wRes.status, wRes.text).toBe(200);
  view = wRes.body;

  await new Promise((r) => setTimeout(r, 400));
  for (const g of view.currentSection.groups) {
    for (const q of g.questions) {
      const putW = await api(token, 'PUT', `/api/exam/attempts/${attemptId}/responses/${q.questionId}`, {
        body: { answer: essayText, answeredAt: new Date(Date.parse(view.serverNow) + 200).toISOString() },
      });
      expect(putW.status, putW.text).toBe(204);
    }
  }

  // Advance WRITING -> SPEAKING
  const sRes = await api(token, 'POST', `/api/exam/attempts/${attemptId}/sections/WRITING/finish`);
  expect(sRes.status, sRes.text).toBe(200);
  view = sRes.body;

  for (const g of view.currentSection.groups) {
    for (const q of g.questions) {
      let upStatus = 0;
      let upText = '';
      for (let tryNo = 0; tryNo < 3 && upStatus !== 204; tryNo++) {
        if (tryNo > 0) await new Promise((r) => setTimeout(r, 300));
        const up = await request.post(`${env.baseURL}/api/exam/attempts/${attemptId}/recordings/${q.questionId}`, {
          headers: { authorization: `Bearer ${token}` },
          multipart: { file: { name: 'speaking.webm', mimeType: 'audio/webm', buffer: WEBM } },
        });
        upStatus = up.status();
        upText = await up.text();
      }
      expect(upStatus, upText).toBe(204);
      await new Promise((r) => setTimeout(r, 150));
    }
  }

  const sub = await api(token, 'POST', `/api/exam/attempts/${attemptId}/submit`);
  expect(sub.status, sub.text).toBe(200);
  return attemptId;
}

test.describe('User-Scoped AI Package Across Multi-Course Learner + Official Score Reports', () => {
  test.use({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 2 });

  test('1 user buys 4 courses across 2 orders (no AI) -> AI locked on IELTS & VSTEP & Practice -> buys 1 user-scoped AI package (0 courses picked) -> unlocks AI globally across all courses', async ({
    page,
    request,
    seed,
    auth,
    org,
    uniqueEmail,
  }) => {
    test.setTimeout(360_000);

    const admin = await seed.sysAdmin({ email: uniqueEmail('ai-pkg-admin'), displayName: 'Admin Đối Soát VietQR' });
    const learner = await seed.verifiedLearner({
      email: uniqueEmail('genz-multicourse'),
      displayName: 'Nguyễn Minh Anh (4 Khoá + AI Pro)',
    });
    const adminAuth = await org.apiLogin(admin);
    const learnerAuth = await org.apiLogin(learner);

    // Fetch live catalog courses & plans from PostgreSQL
    const catalogRes = await api(learnerAuth.token, 'GET', '/api/catalog/courses');
    expect(catalogRes.status).toBe(200);
    const allCourses = (catalogRes.body as Array<{ id: string; code: string; title: string; examCode: string; shared: boolean }>).filter((c) => !c.shared);
    const ieltsCourse = allCourses.find((c) => c.code === 'IEL700') ?? allCourses.find((c) => c.examCode === 'IELTS')!;
    const vstepCourse = allCourses.find((c) => c.code === 'VSTB20') ?? allCourses.find((c) => c.examCode === 'VSTEP')!;
    const toeflCourse = allCourses.find((c) => c.code === 'TFL100') ?? allCourses.find((c) => c.examCode === 'TOEFL')!;
    const aptisCourse = allCourses.find((c) => c.code === 'APT160') ?? allCourses.find((c) => c.examCode === 'APTIS')!;
    expect(ieltsCourse && vstepCourse && toeflCourse && aptisCourse).toBeTruthy();

    const plansRes = await api(learnerAuth.token, 'GET', '/api/plans');
    expect(plansRes.status).toBe(200);
    const plans = plansRes.body as Array<{ id: string; name: string; kind: string; maxCourses: number }>;
    const combo3Plan = plans.find((p) => p.kind === 'COURSE' && (p as any).months >= 4 && p.maxCourses >= 3)!;
    const single1Plan = plans.find((p) => p.kind === 'COURSE' && p.maxCourses === 1)!;
    expect(combo3Plan && single1Plan).toBeTruthy();

    // 1. User places TWO course orders (3-course combo + 1 extra course = 4 active courses, ZERO AI package!)
    const ord1 = await api(learnerAuth.token, 'POST', '/api/orders', {
      body: { planId: combo3Plan.id, courseIds: [ieltsCourse.id, vstepCourse.id, toeflCourse.id] },
    });
    expect(ord1.status, ord1.text).toBe(201);
    expect((await api(adminAuth.token, 'POST', `/api/admin/orders/${ord1.body.orderCode}/confirm`, { body: { bankRef: 'FT-COMBO3' } })).status).toBe(200);

    const ord2 = await api(learnerAuth.token, 'POST', '/api/orders', {
      body: { planId: single1Plan.id, courseIds: [aptisCourse.id] },
    });
    expect(ord2.status, ord2.text).toBe(201);
    expect((await api(adminAuth.token, 'POST', `/api/admin/orders/${ord2.body.orderCode}/confirm`, { body: { bankRef: 'FT-EXTRA1' } })).status).toBe(200);

    // Verify user owns 4 active courses while AI package is FALSE
    const myEnts = await api(learnerAuth.token, 'GET', '/api/me/entitlements');
    expect(myEnts.body.filter((e: any) => e.active)).toHaveLength(4);
    const myAiBefore = await api(learnerAuth.token, 'GET', '/api/me/ai-entitlement');
    expect(myAiBefore.status).toBe(200);
    expect(myAiBefore.body.active).toBe(false);

    // Verify Practice Arena AI endpoint strictly rejects user without AI package (403 ai-package-required)
    const toeflWritingEx = await api(learnerAuth.token, 'GET', '/api/practice/exercises?examCode=TOEFL&skill=WRITING&limit=1');
    expect(toeflWritingEx.status).toBe(200);
    const practiceExId = toeflWritingEx.body[0].versionId as string;
    const deniedPracticeAi = await api(learnerAuth.token, 'POST', '/api/practice/ai-grade', {
      body: { questionVersionId: practiceExId, text: 'In academic discussions, data transparency fosters stronger peer review.' },
    });
    expect(deniedPracticeAi.status).toBe(403);
    expect(deniedPracticeAi.body.type).toBe('urn:e9x:problem:ai-package-required');

    // 2. Learner sits BOTH IELTS CDI Virtual Exam AND VSTEP Bộ GD&ĐT Virtual Exam WITHOUT an AI package
    const ieltsAttemptId = await sit4SkillVirtualExam(
      request,
      learnerAuth.token,
      IELTS_MOCK_VERSION,
      'In modern metropolises, public transit electrification significantly reduces carbon emissions while improving commuter equity across suburban districts.',
    );
    const vstepAttemptId = await sit4SkillVirtualExam(
      request,
      learnerAuth.token,
      VSTEP_MOCK_VERSION,
      'Dear Organising Committee, I am writing to request detailed information regarding the upcoming ASEAN Green Innovation Youth Forum and accommodation options.',
    );

    // Wait for real background worker to auto-score Listening/Reading and mark Writing/Speaking as AI_LOCKED
    await poll(
      'IELTS auto-graded & AI_LOCKED',
      async () => {
        const res = await api(learnerAuth.token, 'GET', `/api/results/attempts/${ieltsAttemptId}`);
        return res.status === 200 && res.body.state === 'READY' && res.body.aiStatus === 'AI_LOCKED' ? res.body : null;
      },
      { timeoutMs: 180_000, intervalMs: 1_500 },
    );
    await poll(
      'VSTEP auto-graded & AI_LOCKED',
      async () => {
        const res = await api(learnerAuth.token, 'GET', `/api/results/attempts/${vstepAttemptId}`);
        return res.status === 200 && res.body.state === 'READY' && res.body.aiStatus === 'AI_LOCKED' ? res.body : null;
      },
      { timeoutMs: 180_000, intervalMs: 1_500 },
    );

    // 3. Sign in via real UI and inspect the AI-Locked IELTS Result screen -> click CTA to buy User-Scoped AI Package!
    await auth.loginAs(page, learner);
    await page.goto(`/results/attempts/${ieltsAttemptId}`, { waitUntil: 'domcontentloaded' });
    await expect(page.getByTestId('ai-locked-banner')).toBeVisible();
    await expect(page.locator('[data-testid="skill-score"][data-skill="LISTENING"]')).toHaveAttribute('data-label', 'OFFICIAL');
    await expect(page.locator('[data-testid="skill-score"][data-skill="READING"]')).toHaveAttribute('data-label', 'OFFICIAL');
    await expect(page.locator('[data-testid="skill-score"][data-skill="WRITING"]')).toHaveAttribute('data-label', 'PENDING');

    // Axe WCAG 2.1 AA check on ResultPage with AI Locked banner
    const axeResult1 = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze();
    expect(axeResult1.violations.filter((v) => v.impact === 'serious' || v.impact === 'critical')).toEqual([]);

    await page.screenshot({ path: path.join(ARTIFACT_DIR, '36-result-ai-locked-before-purchase.png'), fullPage: false });

    // Click "Mua Gói AI Toàn Tài Khoản ->"
    await page.getByTestId('btn-buy-ai-package').click();
    await expect(page).toHaveURL(/\/checkout\?kind=AI/);

    // Select 3 months of User-Scoped AI Subscription (3 * 100k = 300.000 đ) — served courses shown, NO manual course picker!
    await expect(page.getByTestId('ai-package-global-scope')).toBeVisible();
    await expect(page.getByTestId('ai-served-courses-panel')).toBeVisible();
    await expect(page.getByTestId('ai-served-course-card')).toHaveCount(4);
    await expect(page.locator('[data-testid="course-count"]')).toHaveCount(0);
    await page.getByTestId('ai-month-option-3').click();
    await expect(page.getByTestId('ai-total-price')).toContainText('300');

    const axeCheckout = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze();
    expect(axeCheckout.violations.filter((v) => v.impact === 'serious' || v.impact === 'critical')).toEqual([]);

    await page.screenshot({ path: path.join(ARTIFACT_DIR, '37-checkout-user-ai-package-no-course-picker.png'), fullPage: false });

    // Place the VietQR order for the User-Scoped AI Package
    await page.getByRole('button', { name: 'Đặt đơn và thanh toán' }).click();
    await expect(page).toHaveURL(/\/orders\/[A-Z0-9]{6}$/);
    const aiOrderCode = page.url().split('/').pop()!;
    await expect(page.getByTestId('copy-value-note')).toHaveText(`E9X ${aiOrderCode} AIPRO`);

    // 4. Admin confirms the AI Package VietQR order -> activates ai_entitlements on user_id AND auto-unlocks BOTH IELTS & VSTEP!
    const confirmAi = await api(adminAuth.token, 'POST', `/api/admin/orders/${aiOrderCode}/confirm`, {
      body: { bankRef: 'FT-USER-AI-PRO' },
    });
    expect(confirmAi.status, confirmAi.text).toBe(200);

    const myAiAfter = await api(learnerAuth.token, 'GET', '/api/me/ai-entitlement');
    expect(myAiAfter.body.active).toBe(true);
    expect(myAiAfter.body.daysLeft).toBeGreaterThanOrEqual(85);

    // Wait for background worker to automatically finish AI grading on BOTH IELTS and VSTEP attempts!
    const gradedIelts = await poll(
      'IELTS automatically unlocked and AI-graded with OVERALL band',
      async () => {
        const res = await api(learnerAuth.token, 'GET', `/api/results/attempts/${ieltsAttemptId}`);
        const hasOverall = (res.body.skills ?? []).some((s: any) => s.skill === 'OVERALL' && s.score !== null);
        return res.body.aiStatus === 'DONE' && hasOverall ? res.body : null;
      },
      { timeoutMs: 90_000, intervalMs: 1_500 },
    );
    expect(gradedIelts.feedback.length).toBeGreaterThanOrEqual(2);

    const gradedVstep = await poll(
      'VSTEP automatically unlocked and AI-graded with OVERALL score',
      async () => {
        const res = await api(learnerAuth.token, 'GET', `/api/results/attempts/${vstepAttemptId}`);
        const hasOverall = (res.body.skills ?? []).some((s: any) => s.skill === 'OVERALL' && s.score !== null);
        return res.body.aiStatus === 'DONE' && hasOverall ? res.body : null;
      },
      { timeoutMs: 90_000, intervalMs: 1_500 },
    );
    expect(gradedVstep.feedback.length).toBeGreaterThanOrEqual(2);

    // 5. Capture Official IELTS Test Report Form & VSTEP Certificate with AI Criterion Breakdown + Speaking Transcript
    await page.goto(`/results/attempts/${ieltsAttemptId}`, { waitUntil: 'domcontentloaded' });
    await expect(page.getByTestId('certificate-level-badge')).toBeVisible();
    await expect(page.locator('[data-testid="skill-score"][data-skill="WRITING"]')).toHaveAttribute('data-label', 'OFFICIAL');
    await expect(page.locator('[data-testid="skill-score"][data-skill="SPEAKING"]')).toHaveAttribute('data-label', 'OFFICIAL');
    await expect(page.locator('[data-testid="skill-score"][data-skill="OVERALL"]')).toHaveAttribute('data-label', 'OFFICIAL');
    await expect(page.getByTestId('ai-locked-banner')).toHaveCount(0);
    await page.screenshot({ path: path.join(ARTIFACT_DIR, '38-ielts-official-certificate-ai-unlocked.png'), fullPage: false });

    await page.goto(`/results/attempts/${vstepAttemptId}`, { waitUntil: 'domcontentloaded' });
    await expect(page.getByTestId('certificate-level-badge')).toBeVisible();
    await expect(page.locator('[data-testid="skill-score"][data-skill="OVERALL"]')).toHaveAttribute('data-label', 'OFFICIAL');
    await page.screenshot({ path: path.join(ARTIFACT_DIR, '39-vstep-official-report-ai-unlocked.png'), fullPage: false });

    // 6. Verify Practice Arena AI Coach now works on TOEFL Writing (3rd course of the user!)
    await page.goto('/practice?exam=TOEFL&skill=WRITING', { waitUntil: 'domcontentloaded' });
    await expect(page.getByTestId('practice-workspace')).toBeVisible();
    await page.locator('textarea').first().fill(
      'In university seminars, open-access datasets enable researchers from developing institutions to replicate experiments and accelerate scientific discovery.',
    );
    await page.getByTestId('btn-practice-ai-grade').click();
    await expect(page.getByTestId('practice-ai-feedback')).toBeVisible({ timeout: 20_000 });
    await page.screenshot({ path: path.join(ARTIFACT_DIR, '40-practice-ai-coach-unlocked-globally.png'), fullPage: false });

    // 7. Verify Virtual Exam Hall (/mock-exams) shows active AI banner + Exam Attempt History across IELTS & VSTEP
    await page.goto('/mock-exams', { waitUntil: 'domcontentloaded' });
    await expect(page.getByTestId('hall-ai-package-banner')).toContainText('GÓI AI ĐANG HIỆU LỰC');
    await expect(page.getByTestId('exam-attempt-history')).toBeVisible();
    await expect(page.getByTestId('attempt-history-row')).toHaveCount(2);
    await page.screenshot({ path: path.join(ARTIFACT_DIR, '41-exam-hall-attempt-history-and-ai-active.png'), fullPage: false });

    // 8. Verify /progress shows all 4 owned courses across 2 orders + active Global AI Package card + Official Score Series!
    await page.goto('/progress', { waitUntil: 'domcontentloaded' });
    await expect(page.getByTestId('progress-ai-package-card')).toContainText('GÓI AI ĐANG BẬT');
    await expect(page.getByTestId('course-progress')).toHaveCount(4);
    await expect(page.getByTestId('score-series')).toBeVisible();
    await page.screenshot({ path: path.join(ARTIFACT_DIR, '42-progress-multi-courses-and-global-ai.png'), fullPage: false });

    // 9. Verify /results/weakness Smart Weakness Radar + 1-click Timed Drill link
    await page.goto('/results/weakness', { waitUntil: 'domcontentloaded' });
    await expect(page.getByTestId('weakness-table')).toBeVisible();
    await expect(page.locator('[data-testid^="drill-weak-type-"]').first()).toBeVisible();
    await page.screenshot({ path: path.join(ARTIFACT_DIR, '43-weakness-radar-1click-timed-drill.png'), fullPage: false });
  });
});
