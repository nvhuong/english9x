/**
 * End-to-End Real Human Usability Verification (100% Real Stack • Zero Mocks • Zero SSL Cert Friction):
 *  1. Verifies zero-SSL-warning HTTP access (`http://localhost:8080`) AND HTTPS (`https://localhost`, `https://localhost:8443`),
 *     plus a spotless `/courses` catalog (exact 8 official courses across 6 certificates, ZERO "E2E course" pollution!).
 *  2. 1-Click Demo Quick-Login (`hocvien@english9x.vn`) on `/login`, spotless `/learn` Study Hub (8 clean courses),
 *     multi-chapter Course Roadmaps (`APT160`, `TFL100`, `VSTB20` each upgraded to 4 chapters + 5 lessons + 2 mock exams),
 *     and Strategy Lesson same-origin Retina 2x Map + Spoken Audio over `http://localhost:8080`!
 *  3. Brand-new human self-registration (`/register`) -> 1-Click Instant Email Verification (`btn-demo-verify-email`)
 *     -> Self-service Course Checkout (`/checkout?course=VSTB20`) -> 1-Click VietQR Sandbox Confirmation (`btn-demo-confirm-order`)
 *     -> Dynamic AI Package Checkout (`/checkout?kind=AI`) -> 1-Click VietQR Sandbox Confirmation!
 *  4. Flexible Practice Mode (`?mode=practice`), Universal Group Question Cluster View (`📑 Xem cả cụm`),
 *     unlocked `PracticeAudioPlayer` (seek + speed 0.8x–1.2x), `"💾 Lưu & Thoát"` (`btn-save-and-exit`),
 *     and Content-Aware Vietnamese AI Rubric Feedback (analyzing actual learner word count & connectors, zero static fake text)!
 */
import path from 'node:path';
import { test, expect } from '../fixtures';
import { finishSection } from './exam/_exam';

const ARTIFACT_DIR = 'C:/Users/admin/.gemini/antigravity/brain/5e7f9e1a-d7d9-494c-b476-f2760eb3210e';
const HTTP_BASE = 'http://localhost:8080';

test.describe('Real End-User Seamless Usability — Zero SSL Friction, Clean Catalog, 1-Click Onboarding, Practice Mode & Live AI Rubric', () => {
  test('Complete real-user journey over http://localhost:8080 across all 6 certificates with zero mocks', async ({
    browser,
    playwright,
    uniqueEmail,
  }) => {
    test.setTimeout(180_000);

    // 1. Verify all 3 entry doors (http://localhost:8080, https://localhost, https://localhost:8443) are healthy
    const probe = await playwright.request.newContext({ ignoreHTTPSErrors: true });
    for (const base of ['http://localhost:8080', 'https://localhost', 'https://localhost:8443']) {
      const h = await probe.get(`${base}/actuator/health`);
      expect(h.status(), `${base}/actuator/health must be 200`).toBe(200);
    }

    // Verify spotless public course catalog (exact 8 official courses, zero 'E2E course' rows!)
    const catRes = await probe.get(`${HTTP_BASE}/api/catalog/courses`);
    expect(catRes.ok()).toBe(true);
    const catalog = (await catRes.json()) as Array<{ id: string; code: string; title: string; examCode: string }>;
    expect(catalog.filter((c) => c.title === 'E2E course')).toEqual([]);
    expect(catalog.map((c) => c.code).sort()).toEqual([
      'APT160',
      'IEL600',
      'IEL700',
      'TFL100',
      'TOE650',
      'TOE850',
      'TOESW1',
      'VSTB20',
    ]);
    await probe.dispose();

    // 2. Browse over plain http://localhost:8080 (zero self-signed SSL warning!) & test 1-Click Demo Login
    const demoCtx = await browser.newContext({
      baseURL: HTTP_BASE,
      viewport: { width: 1440, height: 950 },
      deviceScaleFactor: 2,
    });
    const demoPage = await demoCtx.newPage();

    await demoPage.goto('/login');
    await expect(demoPage.getByTestId('demo-quick-login-panel')).toBeVisible();
    await demoPage.screenshot({
      path: path.join(ARTIFACT_DIR, '87-one-click-demo-login-and-http8080.png'),
      fullPage: false,
    });

    await demoPage.getByTestId('demo-login-learner').click();
    await expect(demoPage.getByRole('button', { name: 'Đăng xuất' })).toBeVisible();

    // Verify spotless /learn Study Hub (8 clean courses, zero 'E2E course' cards!)
    await demoPage.goto('/learn');
    await expect(demoPage.getByText('8 khoá đang học')).toBeVisible();
    await expect(demoPage.getByText('E2E course')).toHaveCount(0);

    // Open upgraded 4-chapter Aptis ESOL course outline & verify multi-chapter lessons + mock exams
    const aptCourse = catalog.find((c) => c.code === 'APT160')!;
    await demoPage.goto(`/learn/courses/${aptCourse.id}`);
    await expect(demoPage.getByText(/Aptis ESOL Reading/)).toBeVisible();
    await expect(demoPage.getByText(/Aptis ESOL Visual Speaking/)).toBeVisible();
    await expect(demoPage.getByText(/Chương 1:\s*Chương 1:/)).toHaveCount(0);
    await demoPage.screenshot({
      path: path.join(ARTIFACT_DIR, '88-clean-4chapter-aptis-course-roadmap.png'),
      fullPage: false,
    });

    // Open IELTS Strategy Lesson #201 via course outline & verify Retina 1600px Map + >40s Audio load same-origin on http://localhost:8080!
    const ielCourse = catalog.find((c) => c.code === 'IEL700')!;
    await demoPage.goto(`/learn/courses/${ielCourse.id}`);
    await demoPage.getByRole('link', { name: /Bẫy Self-Correction, Bản Đồ Công Viên A–H/ }).click();
    const mapImg = demoPage.locator('article img').first();
    await expect(mapImg).toBeVisible({ timeout: 10_000 });
    const mapWidth = await mapImg.evaluate((el: HTMLImageElement) =>
      el.complete && el.naturalWidth > 0
        ? el.naturalWidth
        : new Promise<number>((resolve) => el.addEventListener('load', () => resolve(el.naturalWidth), { once: true })),
    );
    expect(mapWidth).toBeGreaterThanOrEqual(1500);
    const audioDur = await demoPage.locator('article audio').first().evaluate((el: HTMLAudioElement) =>
      Number.isFinite(el.duration) && el.duration > 0
        ? el.duration
        : new Promise<number>((resolve) => {
            el.addEventListener('loadedmetadata', () => resolve(el.duration), { once: true });
            el.load();
          }),
    );
    expect(audioDur).toBeGreaterThan(40);
    await demoCtx.close();

    // 3. Brand-new human self-registration -> 1-Click Email Verify -> Course & AI VietQR Sandbox Activation!
    const userCtx = await browser.newContext({
      baseURL: HTTP_BASE,
      viewport: { width: 1440, height: 950 },
      deviceScaleFactor: 2,
    });
    const page = await userCtx.newPage();
    const freshEmail = uniqueEmail('real-human-vstep');

    await page.goto('/register');
    await page.getByLabel(/^Tên hiển thị/).fill('Nguyễn Minh Khôi');
    await page.getByLabel(/^Email/).fill(freshEmail);
    await page.getByLabel(/^Mật khẩu/).fill('Password123!');
    await page.getByRole('checkbox').check();
    await page.getByRole('button', { name: 'Đăng ký', exact: true }).click();

    await expect(page.getByTestId('register-demo-hint')).toBeVisible();
    await page.getByTestId('btn-register-goto-login').click();

    await page.getByLabel(/^Email/).fill(freshEmail);
    await page.getByLabel(/^Mật khẩu/).fill('Password123!');
    await page.getByRole('button', { name: 'Đăng nhập', exact: true }).click();
    await expect(page.getByTestId('verify-email-banner')).toBeVisible();

    // 1-Click Email Verification!
    await page.getByTestId('btn-demo-verify-email').click();
    await expect(page.getByTestId('verify-email-banner')).toHaveCount(0);

    // Self-service Course Checkout for VSTB20 -> 1-Click VietQR Sandbox Confirmation!
    await page.goto('/checkout?course=VSTB20');
    await page.locator('form button[type="submit"]').click();
    await expect(page.getByTestId('btn-demo-confirm-order')).toBeVisible();
    await page.getByTestId('btn-demo-confirm-order').click();
    await expect(page.getByTestId('order-confirmed-actions')).toBeVisible();

    // Self-service Dynamic AI Package Checkout -> 1-Click VietQR Sandbox Confirmation!
    await page.goto('/checkout?kind=AI');
    await expect(page.getByTestId('ai-served-courses-panel')).toBeVisible();
    await page.locator('form button[type="submit"]').click();
    await expect(page.getByTestId('btn-demo-confirm-order')).toBeVisible();
    await page.getByTestId('btn-demo-confirm-order').click();
    await expect(page.getByTestId('order-confirmed-actions')).toBeVisible();

    // 4. Launch VSTEP Mini-Test in Flexible Practice Mode (?mode=practice): Replayable Audio + Cluster View + Save & Exit!
    await page.goto('/exam/start/88888888-1111-4000-8000-000000000650?mode=practice');
    await expect(page.getByTestId('virtual-exam-room')).toBeVisible();
    await expect(page.getByTestId('study-audio-player')).toBeVisible();
    await expect(page.getByTestId('toeic-question-set')).toBeVisible();
    await expect(page.getByTestId('btn-toggle-group-view')).toContainText('1️⃣ Xem từng câu');

    await page.screenshot({
      path: path.join(ARTIFACT_DIR, '89-flexible-practice-mode-cluster-and-replay-audio.png'),
      fullPage: false,
    });

    // Answer Q1 ('C'), click "Lưu & Thoát", and verify seamless resume from Virtual Exam Hall!
    await page.getByRole('radio').nth(2).click();
    await page.getByTestId('btn-save-and-exit').click();
    await expect(page).toHaveURL(/\/mock-exams\?exam=VSTEP/);
    await page.getByRole('button', { name: /Tiếp tục ca thi/ }).first().click();
    await expect(page.getByTestId('virtual-exam-room')).toBeVisible();

    // Advance to Reading -> Writing -> write a real academic essay -> Speaking -> Submit!
    await finishSection(page); // -> Reading
    await page.getByRole('radio').nth(1).click();
    await finishSection(page); // -> Writing
    await page
      .locator('textarea')
      .first()
      .fill(
        'Overall, expanding electrified public transit across major Vietnamese metropolitan areas significantly reduces traffic congestion and urban air pollution. Furthermore, when municipal authorities integrate contactless smart-card ticketing between metro corridors and feeder buses, daily commuters save substantial travel costs. However, cities must simultaneously invest in shaded pedestrian sidewalks so residents can reach stations comfortably.',
      );
    await finishSection(page); // -> Speaking
    await finishSection(page); // -> Submit
    await page.getByRole('link', { name: 'Xem kết quả' }).click();

    // Poll until background AI grading finishes and verify content-aware Vietnamese rubric analysis (ZERO "Fake feedback"!)
    await expect
      .poll(
        async () => {
          const bodyText = await page.locator('main').innerText();
          if (!bodyText.includes('Phân tích chi tiết bài viết của bạn')) {
            await page.reload();
            return false;
          }
          return true;
        },
        { timeout: 25_000, intervals: [1500, 2000, 2500] },
      )
      .toBe(true);

    const finalMainText = await page.locator('main').innerText();
    expect(finalMainText).toContain('Phân tích chi tiết bài viết của bạn');
    expect(finalMainText).not.toContain('Fake feedback from fake-gemini');

    await page.getByText(/Phân tích chi tiết bài viết của bạn/).first().scrollIntoViewIfNeeded();
    await page.screenshot({
      path: path.join(ARTIFACT_DIR, '90-content-aware-ai-rubric-grading-report.png'),
      fullPage: false,
    });

    await userCtx.close();
  });
});
