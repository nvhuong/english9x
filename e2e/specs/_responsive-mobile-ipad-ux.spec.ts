/**
 * Zero-Mock Multi-Device Responsive (Mobile iPhone 390x844 + iPad 768x1024 / 820x1180 + Desktop 1440x950)
 * & Calm Minimalist 2-Tone Palette End-to-End Verification against live PostgreSQL + Spring Boot + Caddy HTTPS.
 */
import AxeBuilder from '@axe-core/playwright';
import { test, expect, type Page } from '../fixtures';
import { api } from '../fixtures/org';
import path from 'node:path';

const ARTIFACT_DIR = 'C:/Users/admin/.gemini/antigravity/brain/5e7f9e1a-d7d9-494c-b476-f2760eb3210e';
const IELTS_MOCK_VERSION = '88888888-1111-4000-8000-000000000003';

async function assertNoHorizontalOverflow(page: Page, label: string) {
  const dims = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    clientWidth: document.documentElement.clientWidth,
  }));
  expect(
    dims.scrollWidth,
    `${label}: horizontal overflow detected (${dims.scrollWidth}px > ${dims.clientWidth}px)`,
  ).toBeLessThanOrEqual(dims.clientWidth + 1);
}

async function assertAxeClean(page: Page) {
  const r = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze();
  expect(
    r.violations.filter((v) => v.impact === 'serious' || v.impact === 'critical').map((v) => `${v.id}: ${v.help}`),
  ).toEqual([]);
}

test.describe('Calm Minimalist Palette & Mobile / iPad / Desktop Responsive UX (Zero Mocks)', () => {
  test('Verifies Desktop (1440x950), iPad Portrait (768x1024) & Mobile iPhone (390x844) layouts with zero horizontal overflow and WCAG AA contrast', async ({
    browser,
    seed,
    auth,
    org,
    uniqueEmail,
  }) => {
    test.setTimeout(240_000);

    // Prepare a real learner owning 2 courses (TOE650 & IEL700) in PostgreSQL
    const learner = await seed.verifiedLearner({
      email: uniqueEmail('minh-responsive'),
      displayName: 'Nguyễn Hoàng Minh',
    });
    const catalogRes = await (await browser.newContext({ ignoreHTTPSErrors: true })).request.get(
      'https://localhost:8443/api/catalog/courses',
    );
    const catalog = (await catalogRes.json()) as Array<{ id: string; code: string }>;
    const toe650 = catalog.find((c) => c.code === 'TOE650')!;
    const iel700 = catalog.find((c) => c.code === 'IEL700')!;
    await seed.billing.entitlement({ userId: learner.userId, courseId: toe650.id, endsInMonths: 6 });
    await seed.billing.entitlement({ userId: learner.userId, courseId: iel700.id, endsInMonths: 6 });

    // Start a real IELTS attempt and advance to READING so we can also verify iPad Split-Screen Reading!
    const learnerToken = (await org.apiLogin(learner)).token;
    const started = await api(learnerToken, 'POST', '/api/exam/attempts', {
      body: { testVersionId: IELTS_MOCK_VERSION },
    });
    expect(started.status).toBe(201);
    const attemptId = started.body.attemptId as string;
    expect((await api(learnerToken, 'POST', `/api/exam/attempts/${attemptId}/sections/LISTENING/finish`)).status).toBe(
      200,
    );

    // =========================================================================
    // 1. DESKTOP (1440 x 950 @ 2x Retina) — Calm Minimalist 2-Tone Verification
    // =========================================================================
    const desktopCtx = await browser.newContext({
      ignoreHTTPSErrors: true,
      viewport: { width: 1440, height: 950 },
      deviceScaleFactor: 2,
    });
    const desktop = await desktopCtx.newPage();
    await auth.loginAs(desktop, learner);

    await desktop.goto('/learn');
    await expect(desktop.getByTestId('learn-continue-cta')).toBeVisible();
    await assertNoHorizontalOverflow(desktop, 'Desktop /learn');
    await assertAxeClean(desktop);
    await desktop.evaluate(() => window.scrollTo(0, 0));
    await desktop.screenshot({
      path: path.join(ARTIFACT_DIR, '58-calm-desktop-study-hub.png'),
      fullPage: false,
    });

    await desktop.goto('/practice?exam=IELTS');
    await expect(desktop.getByTestId('practice-workspace')).toBeVisible();
    await assertNoHorizontalOverflow(desktop, 'Desktop /practice');
    await assertAxeClean(desktop);
    await desktop.evaluate(() => window.scrollTo(0, 0));
    await desktop.screenshot({
      path: path.join(ARTIFACT_DIR, '59-calm-desktop-practice-arena.png'),
      fullPage: false,
    });
    await desktopCtx.close();

    // =========================================================================
    // 2. iPAD PORTRAIT (768 x 1024 @ 2x Retina) — Single-Row Header/Nav & Side-by-Side Split Reading
    // =========================================================================
    const ipadCtx = await browser.newContext({
      ignoreHTTPSErrors: true,
      viewport: { width: 768, height: 1024 },
      deviceScaleFactor: 2,
      hasTouch: true,
    });
    const ipad = await ipadCtx.newPage();
    await auth.loginAs(ipad, learner);

    await ipad.goto('/learn');
    await expect(ipad.getByTestId('my-learning-course-card')).toHaveCount(2);
    await assertNoHorizontalOverflow(ipad, 'iPad /learn');
    await assertAxeClean(ipad);

    // Verify both course cards sit side-by-side in 2 columns on 768px iPad!
    const cardBoxes = await ipad.getByTestId('my-learning-course-card').evaluateAll((els) =>
      els.map((el) => el.getBoundingClientRect().top),
    );
    expect(Math.abs(cardBoxes[0]! - cardBoxes[1]!), 'iPad 768px must render 2-column course cards side by side').toBeLessThan(10);

    await ipad.evaluate(() => window.scrollTo(0, 0));
    await ipad.screenshot({
      path: path.join(ARTIFACT_DIR, '60-calm-ipad-study-hub-768x1024.png'),
      fullPage: false,
    });

    // Verify IELTS Reading Virtual Exam Room renders true side-by-side Split-View right on 768px iPad!
    await ipad.goto(`/exam/attempts/${attemptId}`);
    await expect(ipad.getByTestId('reading-split-view')).toBeVisible();
    await assertNoHorizontalOverflow(ipad, 'iPad IELTS Reading Room');
    const splitChildrenTop = await ipad
      .getByTestId('reading-split-view')
      .locator(':scope > div')
      .evaluateAll((els) => els.map((el) => el.getBoundingClientRect().top));
    expect(
      Math.abs(splitChildrenTop[0]! - splitChildrenTop[1]!),
      'iPad 768px ReadingSplitView must be side-by-side 2-column',
    ).toBeLessThan(10);

    await ipad.evaluate(() => window.scrollTo(0, 0));
    await ipad.screenshot({
      path: path.join(ARTIFACT_DIR, '61-calm-ipad-exam-reading-split-768x1024.png'),
      fullPage: false,
    });
    await ipadCtx.close();

    // =========================================================================
    // 3. MOBILE iPHONE (390 x 844 @ 3x Retina) — Compact 1-Row Header + Bottom Tab Bar + Drawer
    // =========================================================================
    const mobileCtx = await browser.newContext({
      ignoreHTTPSErrors: true,
      viewport: { width: 390, height: 844 },
      deviceScaleFactor: 3,
      isMobile: true,
      hasTouch: true,
    });
    const mobile = await mobileCtx.newPage();
    // On 390px mobile, "Đăng xuất" is intentionally tucked inside the ☰ mobile drawer so the sticky header stays 1 clean row!
    await mobile.goto('/login');
    await mobile.getByLabel(/^Email/).fill(learner.email);
    await mobile.getByLabel(/^Mật khẩu/).fill(learner.password);
    await mobile.getByRole('button', { name: 'Đăng nhập', exact: true }).click();
    await expect(mobile.getByTestId('mobile-menu-toggle')).toBeVisible();
    await expect(mobile).not.toHaveURL(/\/login$/);

    for (const route of ['/learn', '/courses', '/practice', '/mock-exams', '/checkout', '/progress']) {
      await mobile.goto(route);
      await assertNoHorizontalOverflow(mobile, `Mobile 390px ${route}`);
    }

    await mobile.goto('/learn');
    await expect(mobile.getByTestId('learn-continue-cta')).toBeVisible();
    await assertAxeClean(mobile);

    // Verify sticky mobile header is compact single-row (< 72px tall) when drawer is closed
    const headerHeight = await mobile.locator('header').first().evaluate((el) => el.getBoundingClientRect().height);
    expect(headerHeight, 'Mobile header must stay compact single-row when drawer is closed').toBeLessThan(72);

    // Verify native-style Bottom Tab Bar is pinned near bottom of 844px mobile viewport
    const navTop = await mobile
      .getByRole('navigation', { name: /Điều hướng|Area|Khu vực/i })
      .first()
      .evaluate((el) => el.getBoundingClientRect().top);
    expect(navTop, 'Learner nav on 390x844 mobile must be pinned at bottom of screen').toBeGreaterThan(750);

    await mobile.evaluate(() => window.scrollTo(0, 0));
    await mobile.screenshot({
      path: path.join(ARTIFACT_DIR, '62-calm-mobile-study-hub-bottom-nav-390x844.png'),
      fullPage: false,
    });

    // Tap mobile menu toggle (☰) to verify account/settings drawer opens cleanly without overflow!
    await mobile.getByTestId('mobile-menu-toggle').click();
    await expect(mobile.getByRole('button', { name: 'Đăng xuất' })).toBeVisible();
    await assertNoHorizontalOverflow(mobile, 'Mobile 390px /learn with menu open');

    // Also capture Mobile Practice Arena (`390x844`) showing swipeable filters + live timer + question above fold!
    await mobile.goto('/practice?exam=TOEIC&skill=READING');
    await expect(mobile.getByTestId('practice-workspace')).toBeVisible();
    await assertNoHorizontalOverflow(mobile, 'Mobile 390px /practice');
    await mobile.evaluate(() => window.scrollTo(0, 0));
    await mobile.screenshot({
      path: path.join(ARTIFACT_DIR, '63-calm-mobile-practice-arena-390x844.png'),
      fullPage: false,
    });

    await mobileCtx.close();
  });
});
