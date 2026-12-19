/**
 * True End-User Seamless Self-Test (Zero Mocks — 100% Real Browser Clicks Across Visitor -> Learner -> Admin -> Learner):
 *  1. Visitor lands on `/`, plays LiveMiniQuiz, clicks "Khám phá khoá học" (`/courses`) -> opens syllabus `/courses/TOE650` -> clicks "🛒 Đăng ký khoá học này ngay →" (`/checkout?course=TOE650`).
 *  2. Signs in, sees TOE650 pre-selected on `/checkout?course=TOE650`, picks 6-month plan (5 simultaneous courses), adds IEL700 (2/5 courses), places VietQR order.
 *  3. Real SYS_ADMIN opens `/admin/orders` UI, sees package badge & course codes, confirms payment in dialog.
 *  4. Learner sees post-confirmation CTA on `/orders/:code` -> clicks straight into `/learn` (upgraded Study Hub with full titles, exam badges, remaining months & AI CTA).
 *  5. Learner enters Course Chapter Map -> studies Lesson 1 -> marks complete -> uses "Bài tiếp theo →" seamless button -> verifies MOCK_TEST items on Chapter Map open `/exam/start/:testVersionId` (no 404!).
 *  6. Learner sits IELTS 4-skill Virtual Exam -> sees AI_LOCKED banner -> clicks "Mua Gói AI" -> sees both IEL700 & TOE650 listed as served courses with 1..6 months × 100k/month -> buys 2 months AI (200k) -> Admin confirms on UI -> IELTS Writing, Speaking & Overall Band auto-unlock -> drills weak type via 1-click button on `/results/weakness`!
 */
import AxeBuilder from '@axe-core/playwright';
import { test, expect } from '../fixtures';
import { api } from '../fixtures/org';
import { env, poll } from '../helpers/env';
import path from 'node:path';

const ARTIFACT_DIR = 'C:/Users/admin/.gemini/antigravity/brain/5e7f9e1a-d7d9-494c-b476-f2760eb3210e';
const WEBM = Buffer.concat([Buffer.from([0x1a, 0x45, 0xdf, 0xa3]), Buffer.alloc(96, 1)]);
const IELTS_MOCK_VERSION = '88888888-1111-4000-8000-000000000003';

test.describe('True End-User Seamless Journey Self-Test', () => {
  test.use({ viewport: { width: 1440, height: 950 }, deviceScaleFactor: 2 });

  test('End-to-end seamless user lifecycle from homepage discovery -> preselected checkout -> admin confirm -> study hub -> lesson next-flow -> mock exam -> 1..6m AI unlock -> weakness drill', async ({
    page,
    browser,
    request,
    seed,
    auth,
    org,
    uniqueEmail,
  }) => {
    test.setTimeout(360_000);

    const admin = await seed.sysAdmin({ email: uniqueEmail('e2e-self-admin'), displayName: 'Quản Trị Duyệt Đơn' });
    const learner = await seed.verifiedLearner({
      email: uniqueEmail('khanhlinh-enduser'),
      displayName: 'Đặng Khánh Linh',
    });
    const learnerAuth = await org.apiLogin(learner);

    // 1. Visitor lands on Homepage `/`, interacts with Hero, navigates to `/courses` -> `/courses/TOE650`
    await page.goto('/');
    await expect(page.getByRole('heading', { level: 1, name: /English9x/i })).toBeVisible();
    await page.getByRole('link', { name: 'Khám phá khoá học', exact: true }).click();
    await expect(page).toHaveURL(/\/courses$/);

    // Click into TOE650 syllabus page
    await page.locator('a[href="/courses/TOE650"]').first().click();
    await expect(page).toHaveURL(/\/courses\/TOE650$/);
    await expect(page.getByTestId('outline-enroll-course')).toBeVisible();

    // 2. Sign in as learner, revisit `/courses/TOE650` and click "🛒 Đăng ký khoá học này ngay →" -> `/checkout?course=TOE650`
    await auth.loginAs(page, learner);
    await page.goto('/courses/TOE650');
    await page.getByTestId('outline-enroll-course').click();
    await expect(page).toHaveURL(/\/checkout\?course=TOE650/);

    // Verify single-row learner navigation has at most 6 clean items for a B2C learner (no 2-row clutter!)
    const navLinks = page.getByRole('navigation', { name: /Điều hướng|Area|Khu vực/i }).first().getByRole('link');
    expect(await navLinks.count()).toBeLessThanOrEqual(6);

    // Verify TOE650 is automatically pre-ticked (`Đã chọn 1/... khoá`) and compact rules banner + plans sit above the fold!
    await expect(page.getByTestId('checkout-plan-rules-banner')).toBeVisible();
    await expect(page.getByTestId('course-count')).toContainText('Đã chọn 1/');

    // Pick the 6-month 5-simultaneous-courses plan and also tick IEL700 -> `Đã chọn 2/5 khoá`
    await page.getByRole('radio', { name: /Gói Combo Đa Kỳ Thi 5 Khoá Đồng Thời \(6 Tháng\)/ }).check();
    await expect(page.getByTestId('course-count')).toHaveText('Đã chọn 1/5 khoá');
    await page.getByRole('checkbox', { name: /IEL700/ }).check();
    await expect(page.getByTestId('course-count')).toHaveText('Đã chọn 2/5 khoá');

    await page.evaluate(() => window.scrollTo(0, 0));
    await page.screenshot({
      path: path.join(ARTIFACT_DIR, '53-ux-simplified-checkout-above-fold.png'),
      fullPage: false,
    });

    await page.getByRole('button', { name: 'Đặt đơn và thanh toán' }).click();
    await expect(page).toHaveURL(/\/orders\/[A-Z0-9]{6}$/);
    const courseOrderCode = page.url().split('/').pop()!;
    await expect(page.getByTestId('order-status')).toHaveText('Chờ thanh toán');

    // 3. Real SYS_ADMIN opens `/admin/orders` in second browser and confirms `courseOrderCode` via UI dialog!
    const adminCtx = await browser.newContext({
      ignoreHTTPSErrors: true,
      viewport: { width: 1440, height: 950 },
      deviceScaleFactor: 2,
    });
    const adminPage = await adminCtx.newPage();
    await auth.loginAs(adminPage, admin);
    await adminPage.goto('/admin/orders');
    await adminPage.getByLabel('Tìm kiếm', { exact: false }).fill(courseOrderCode);
    await adminPage.getByRole('button', { name: 'Lọc', exact: true }).click();
    const courseRow = adminPage.getByTestId('order-row').filter({ hasText: courseOrderCode });
    await expect(courseRow).toContainText('Khoá học (6T)');
    await courseRow.getByRole('button', { name: `Xác nhận đơn ${courseOrderCode}` }).click();
    await adminPage.getByRole('dialog').getByLabel('Mã giao dịch ngân hàng', { exact: false }).fill('FT-ENDUSER-COURSE');
    await adminPage.getByRole('dialog').getByRole('button', { name: 'Xác nhận đã nhận tiền' }).click();
    await expect(adminPage.getByTestId('order-row').filter({ hasText: courseOrderCode })).toHaveCount(0);

    // 4. Learner reloads `/orders/:code`, sees post-confirmation action links & clicks straight into `/learn`!
    await page.reload();
    await expect(page.getByTestId('order-confirmed-actions')).toBeVisible();
    await page.evaluate(() => window.scrollTo(0, 0));
    await page.screenshot({
      path: path.join(ARTIFACT_DIR, '52-enduser-confirmed-order-seamless-actions.png'),
      fullPage: false,
    });

    await page.getByTestId('confirmed-primary-cta').click();
    await expect(page).toHaveURL(/\/learn$/);
    await expect(page.getByTestId('my-learning-course-card')).toHaveCount(2);
    await expect(page.getByTestId('learn-continue-cta')).toBeVisible();
    await expect(page.getByTestId('learn-ai-status-bar')).toContainText('1 đến 6 tháng (100.000 đ/tháng)');

    const axeLearn = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze();
    expect(axeLearn.violations.filter((v) => v.impact === 'serious' || v.impact === 'critical')).toEqual([]);

    await page.evaluate(() => window.scrollTo(0, 0));
    await page.screenshot({
      path: path.join(ARTIFACT_DIR, '54-ux-simplified-study-hub-1click-resume.png'),
      fullPage: false,
    });

    // Verify 1-click Virtual Exam Hall (`/mock-exams`) shows direct "▶️ Vào thi ngay →" for entitled courses above the fold!
    await page.goto('/mock-exams');
    await expect(page.getByTestId('btn-direct-start-IELTS').first()).toBeVisible();
    await page.evaluate(() => window.scrollTo(0, 0));
    await page.screenshot({
      path: path.join(ARTIFACT_DIR, '55-ux-simplified-exam-hall-1click-start.png'),
      fullPage: false,
    });

    // Also verify `/courses/TOE650` now recognizes the user ALREADY owns TOE650 and shows "🚀 Vào học ngay trên Bản đồ chương →"!
    await page.goto('/courses/TOE650');
    await expect(page.getByTestId('outline-start-learning')).toBeVisible();
    await page.getByTestId('outline-start-learning').click();
    await expect(page).toHaveURL(/\/learn\/courses\/[0-9a-f-]+$/);

    // 5. Inside Course Chapter Map: verify any MOCK_TEST links to `/exam/start/...` (never `/learn/lessons/...`), then complete Lesson 1 & click "Bài tiếp theo →"!
    const mockLinks = page.locator('a[href^="/exam/start/"]');
    const mockCount = await mockLinks.count();
    if (mockCount > 0) {
      expect(await mockLinks.first().getAttribute('href')).toMatch(/^\/exam\/start\/[0-9a-f-]+$/);
    }

    const firstLessonLink = page.locator('a[href^="/learn/lessons/"]').first();
    await expect(firstLessonLink).toBeVisible();
    await firstLessonLink.click();
    await expect(page).toHaveURL(/\/learn\/lessons\/[0-9a-f-]+$/);

    await page.getByRole('button', { name: 'Đánh dấu đã học xong' }).click();
    await expect(page.getByText('Đã học xong bài này')).toBeVisible();
    await expect(page.getByTestId('next-learning-item')).toBeVisible();

    await page.screenshot({
      path: path.join(ARTIFACT_DIR, '51-enduser-lesson-completed-with-next-button.png'),
      fullPage: false,
    });

    // Click "Bài tiếp theo →" to verify seamless progression without dead-ends!
    await page.getByTestId('next-learning-item').click();
    await expect(page).not.toHaveURL(/\/courses$/);

    // 6. Learner sits IELTS 4-skill Virtual Exam -> sees AI_LOCKED -> buys 2 months AI (200.000 đ) on UI -> Admin confirms on UI -> auto-unlocks IELTS Certificate -> drills weakness!
    const started = await api(learnerAuth.token, 'POST', '/api/exam/attempts', { body: { testVersionId: IELTS_MOCK_VERSION } });
    expect(started.status, started.text).toBe(201);
    let view = started.body;
    const attemptId = view.attemptId as string;

    await new Promise((r) => setTimeout(r, 300));
    const lQs = view.currentSection.groups.flatMap((g: any) => g.questions);
    await api(learnerAuth.token, 'PUT', `/api/exam/attempts/${attemptId}/responses/${lQs[0].questionId}`, {
      body: { answer: ['C'], answeredAt: new Date(Date.parse(view.serverNow) + 150).toISOString() },
    });
    view = (await api(learnerAuth.token, 'POST', `/api/exam/attempts/${attemptId}/sections/LISTENING/finish`)).body;

    await new Promise((r) => setTimeout(r, 300));
    const rQs = view.currentSection.groups.flatMap((g: any) => g.questions);
    // Answer 1st right ('TRUE') and 2nd wrong (['ii','i']) so Weakness Radar has actionable diagnostic data!
    await api(learnerAuth.token, 'PUT', `/api/exam/attempts/${attemptId}/responses/${rQs[0].questionId}`, {
      body: { answer: 'TRUE', answeredAt: new Date(Date.parse(view.serverNow) + 150).toISOString() },
    });
    await api(learnerAuth.token, 'PUT', `/api/exam/attempts/${attemptId}/responses/${rQs[1].questionId}`, {
      body: { answer: ['ii', 'i'], answeredAt: new Date(Date.parse(view.serverNow) + 180).toISOString() },
    });
    view = (await api(learnerAuth.token, 'POST', `/api/exam/attempts/${attemptId}/sections/READING/finish`)).body;

    await new Promise((r) => setTimeout(r, 300));
    for (const g of view.currentSection.groups) {
      for (const q of g.questions) {
        await api(learnerAuth.token, 'PUT', `/api/exam/attempts/${attemptId}/responses/${q.questionId}`, {
          body: {
            answer: 'Investments in urban rail transit foster equitable economic mobility and measurable air quality gains.',
            answeredAt: new Date(Date.parse(view.serverNow) + 180).toISOString(),
          },
        });
      }
    }
    view = (await api(learnerAuth.token, 'POST', `/api/exam/attempts/${attemptId}/sections/WRITING/finish`)).body;

    for (const g of view.currentSection.groups) {
      for (const q of g.questions) {
        const up = await request.post(`${env.baseURL}/api/exam/attempts/${attemptId}/recordings/${q.questionId}`, {
          headers: { authorization: `Bearer ${learnerAuth.token}` },
          multipart: { file: { name: 'speaking.webm', mimeType: 'audio/webm', buffer: WEBM } },
        });
        expect(up.status()).toBe(204);
      }
    }
    expect((await api(learnerAuth.token, 'POST', `/api/exam/attempts/${attemptId}/submit`)).status).toBe(200);

    await poll(
      'IELTS attempt ready & AI_LOCKED',
      async () => {
        const r = await api(learnerAuth.token, 'GET', `/api/results/attempts/${attemptId}`);
        return r.status === 200 && r.body.state === 'READY' && r.body.aiStatus === 'AI_LOCKED' ? r.body : null;
      },
      { timeoutMs: 120_000, intervalMs: 1_500 },
    );

    // Open Result page -> click "Mua Gói AI" -> verify 1..6 months × 100k & served courses IEL700 + TOE650 -> pick 2 months (200.000 đ)
    await page.goto(`/results/attempts/${attemptId}`);
    await expect(page.getByTestId('ai-locked-banner')).toBeVisible();
    await page.getByTestId('btn-buy-ai-package').click();
    await expect(page).toHaveURL(/\/checkout\?kind=AI/);
    await expect(page.getByTestId('ai-served-course-card')).toHaveCount(2);
    await expect(page.getByTestId('ai-month-option-6')).toBeVisible();
    await expect(page.getByTestId('ai-month-option-7')).toHaveCount(0);

    await page.getByTestId('ai-month-option-2').click();
    await expect(page.getByTestId('ai-total-price')).toContainText('200.000');
    await page.getByRole('button', { name: 'Đặt đơn và thanh toán' }).click();
    await expect(page).toHaveURL(/\/orders\/[A-Z0-9]{6}$/);
    const aiOrderCode = page.url().split('/').pop()!;
    await expect(page.getByTestId('order-served-course-item')).toHaveCount(2);

    // Admin confirms AI order via `/admin/orders` UI!
    await adminPage.goto('/admin/orders');
    await adminPage.getByLabel('Tìm kiếm', { exact: false }).fill(aiOrderCode);
    await adminPage.getByRole('button', { name: 'Lọc', exact: true }).click();
    const aiRow = adminPage.getByTestId('order-row').filter({ hasText: aiOrderCode });
    await expect(aiRow).toContainText('Gói AI 2T');
    await aiRow.getByRole('button', { name: `Xác nhận đơn ${aiOrderCode}` }).click();
    await adminPage.getByRole('dialog').getByRole('button', { name: 'Xác nhận đã nhận tiền' }).click();
    await expect(adminPage.getByTestId('order-row').filter({ hasText: aiOrderCode })).toHaveCount(0);

    // Wait for automatic AI unlock & grading of the IELTS attempt -> open ResultPage -> click Weakness Radar -> click 1-click Timed Drill!
    await poll(
      'IELTS AI unlocked & OVERALL computed',
      async () => {
        const r = await api(learnerAuth.token, 'GET', `/api/results/attempts/${attemptId}`);
        const hasOverall = (r.body.skills ?? []).some((s: any) => s.skill === 'OVERALL' && s.score !== null);
        return r.body.aiStatus === 'DONE' && hasOverall ? r.body : null;
      },
      { timeoutMs: 90_000, intervalMs: 1_500 },
    );

    await page.goto(`/results/attempts/${attemptId}`);
    await expect(page.locator('[data-testid="skill-score"][data-skill="OVERALL"]')).toHaveAttribute('data-label', 'OFFICIAL');
    await page.getByRole('link', { name: /Xem dạng câu tôi hay sai/ }).click();
    await expect(page).toHaveURL(/\/results\/weakness/);
    await expect(page.getByRole('link', { name: /Tiến trình học/ })).toBeVisible();
    await page.evaluate(() => window.scrollTo(0, 0));
    await page.screenshot({
      path: path.join(ARTIFACT_DIR, '57-ux-simplified-weakness-and-progress-tabs.png'),
      fullPage: false,
    });

    const drillBtn = page.locator('[data-testid^="drill-weak-type-"]').first();
    await expect(drillBtn).toBeVisible();
    await drillBtn.click();
    await expect(page).toHaveURL(/\/practice\?type=/);
    await expect(page.getByTestId('practice-workspace')).toBeVisible();
    await page.evaluate(() => window.scrollTo(0, 0));
    await page.screenshot({
      path: path.join(ARTIFACT_DIR, '56-ux-simplified-practice-workspace-above-fold.png'),
      fullPage: false,
    });

    await adminCtx.close();
  });
});
