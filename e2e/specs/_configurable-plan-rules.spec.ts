/**
 * Zero-Mock End-to-End Verification for Configurable Plan Course Rules:
 *  - SYS_ADMIN configures duration-to-course-quota rules on /admin/plans (`PUT /api/admin/plan-rules`) + audit log check.
 *  - Rule tiers:
 *      * 1–3 months  -> at most 3 courses (both per-plan and simultaneous active courses across orders!)
 *      * 4–6 months  -> at most 5 simultaneous courses
 *      * 12+ months  -> ALL courses (`allCourses = true`, unlocks 100% of published English9x courses without manual checkboxes!)
 */
import AxeBuilder from '@axe-core/playwright';
import { test, expect } from '../fixtures';
import { api } from '../fixtures/org';
import path from 'node:path';

const ARTIFACT_DIR = 'C:/Users/admin/.gemini/antigravity/brain/5e7f9e1a-d7d9-494c-b476-f2760eb3210e';

test.describe('Configurable Duration -> Simultaneous Course Quota Rules + 12m+ All-Courses', () => {
  test.use({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 2 });

  test('SYS_ADMIN reconfigures rules on /admin/plans, 1-3m caps at 3 courses, 4-6m caps at 5 simultaneous courses, and 12m+ unlocks all courses', async ({
    page,
    browser,
    seed,
    auth,
    org,
    uniqueEmail,
  }) => {
    test.setTimeout(240_000);

    const admin = await seed.sysAdmin({ email: uniqueEmail('rule-admin'), displayName: 'Admin Cấu Hình Rule' });
    const learnerTiered = await seed.verifiedLearner({
      email: uniqueEmail('learner-tiered'),
      displayName: 'Học Viên Nâng Bậc 3 -> 5 Khoá',
    });
    const learnerAll = await seed.verifiedLearner({
      email: uniqueEmail('learner-all12m'),
      displayName: 'Học Viên Gói 12 Tháng Toàn Bộ Khoá',
    });

    const a = await org.apiLogin(admin);
    const lTiered = await org.apiLogin(learnerTiered);
    const lAll = await org.apiLogin(learnerAll);

    // Non-admin cannot read/write /api/admin/plan-rules
    expect((await api(lTiered.token, 'GET', '/api/admin/plan-rules')).status).toBe(403);
    expect(
      (
        await api(lTiered.token, 'PUT', '/api/admin/plan-rules', {
          body: { rules: [{ minMonths: 1, maxMonths: null, allCourses: true, maxCourses: null }] },
        })
      ).status,
    ).toBe(403);

    // 1. Admin opens /admin/plans UI, inspects & tests live rule editing!
    await auth.loginAs(page, admin);
    await page.goto('/admin/plans');
    await expect(page.getByRole('heading', { level: 1, name: /Quản Trị Gói Cước & Quy Tắc Khoá Học Đồng Thời/ })).toBeVisible();
    await expect(page.getByTestId('active-rules-summary')).toContainText('1–3 tháng');
    await expect(page.getByTestId('active-rules-summary')).toContainText('Tối đa 3 khoá học đồng thời');
    await expect(page.getByTestId('active-rules-summary')).toContainText('4–6 tháng');
    await expect(page.getByTestId('active-rules-summary')).toContainText('Tối đa 5 khoá học đồng thời');
    await expect(page.getByTestId('active-rules-summary')).toContainText('12 tháng trở lên');
    await expect(page.getByTestId('active-rules-summary')).toContainText('Toàn bộ khoá học');

    const axeAdmin = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze();
    expect(
      axeAdmin.violations.filter((v) => v.impact === 'serious' || v.impact === 'critical').map((v) => `${v.id}: ${v.help}`),
    ).toEqual([]);

    // Verify backend rule validation rejects plans exceeding their duration tier
    const bad3m4c = await api(a.token, 'POST', '/api/admin/plans', {
      body: { name: 'Sai Rule 3T-4K', priceVnd: 600000, months: 3, maxCourses: 4, kind: 'COURSE', allCourses: false, active: false },
    });
    expect(bad3m4c.status).toBe(400);

    const bad6m6c = await api(a.token, 'POST', '/api/admin/plans', {
      body: { name: 'Sai Rule 6T-6K', priceVnd: 1200000, months: 6, maxCourses: 6, kind: 'COURSE', allCourses: false, active: false },
    });
    expect(bad6m6c.status).toBe(400);

    const bad6mAll = await api(a.token, 'POST', '/api/admin/plans', {
      body: { name: 'Sai Rule 6T-All', priceVnd: 1500000, months: 6, maxCourses: 0, kind: 'COURSE', allCourses: true, active: false },
    });
    expect(bad6mAll.status).toBe(400);

    // Live UI reconfiguration test: temporarily raise Tier 1 (1-3m) from 3 -> 4 courses via Admin UI, verify it takes effect, then restore 3!
    const tier0MaxInput = page.getByTestId('rule-row-0').getByLabel('Số khoá tối đa');
    await tier0MaxInput.fill('4');
    await page.getByRole('button', { name: 'Lưu cấu hình Rule' }).click();
    await expect(page.getByText('Đã lưu cấu hình Rule giới hạn khoá học đồng thời theo thời hạn!')).toBeVisible();
    await expect(page.getByTestId('active-rules-summary')).toContainText('Tối đa 4 khoá học đồng thời');

    // Under the updated rule (1-3m -> 4), creating an inactive 3-month 4-course plan now succeeds!
    const allowedNow = await api(a.token, 'POST', '/api/admin/plans', {
      body: { name: `Test Rule Động 3T-4K ${Date.now()}`, priceVnd: 850000, months: 3, maxCourses: 4, kind: 'COURSE', allCourses: false, active: false },
    });
    expect(allowedNow.status, allowedNow.text).toBe(201);

    // Restore exact policy (1-3m -> 3, 4-6m -> 5 simultaneous, 12m+ -> All courses) on the UI & capture Retina screenshot!
    await tier0MaxInput.fill('3');
    await page.getByRole('button', { name: 'Lưu cấu hình Rule' }).click();
    await expect(page.getByTestId('active-rules-summary')).toContainText('Tối đa 3 khoá học đồng thời');

    const auditRes = await api(a.token, 'GET', '/api/admin/audit-log?action=plan-rules.update&size=10');
    expect(auditRes.status).toBe(200);
    expect(auditRes.body.items.length).toBeGreaterThanOrEqual(2);

    await page.evaluate(() => window.scrollTo(0, 0));
    await page.screenshot({
      path: path.join(ARTIFACT_DIR, '44-admin-configurable-plan-rules.png'),
      fullPage: false,
    });

    // 2. Verify Simultaneous Active Courses Enforcement (1-3m max 3 -> 4-6m max 5 simultaneous)
    const catalogRes = await api(lTiered.token, 'GET', '/api/catalog/courses');
    expect(catalogRes.status).toBe(200);
    const courses = (catalogRes.body as Array<{ id: string; code: string; title: string; shared: boolean }>).filter((c) => !c.shared);
    expect(courses.length).toBeGreaterThanOrEqual(6);

    const plansRes = await api(lTiered.token, 'GET', '/api/plans');
    const plans = plansRes.body as Array<{ id: string; name: string; months: number; maxCourses: number; kind: string; allCourses: boolean }>;
    const plan3m3c = plans.find((p) => p.kind === 'COURSE' && p.months <= 3 && p.maxCourses === 3)!;
    const plan3m1c = plans.find((p) => p.kind === 'COURSE' && p.months <= 3 && p.maxCourses === 1)!;
    const plan6m5c = plans.find((p) => p.kind === 'COURSE' && p.months >= 4 && p.months <= 6 && p.maxCourses === 5)!;
    const plan12mAll = plans.find((p) => p.kind === 'COURSE' && p.months >= 12 && p.allCourses === true)!;
    expect(plan3m3c && plan3m1c && plan6m5c && plan12mAll).toBeTruthy();

    // Learner buys 3-month 3-course plan -> confirmed -> holds 3 active courses
    const ord3m = await api(lTiered.token, 'POST', '/api/orders', {
      body: { planId: plan3m3c.id, courseIds: [courses[0]!.id, courses[1]!.id, courses[2]!.id] },
    });
    expect(ord3m.status, ord3m.text).toBe(201);
    expect((await api(a.token, 'POST', `/api/admin/orders/${ord3m.body.orderCode}/confirm`, { body: { bankRef: 'FT-3M3C' } })).status).toBe(200);

    // Trying to add a 4th simultaneous course via another 1-3 month plan is REFUSED (422 simultaneous-courses-limit-exceeded)!
    const blocked4th = await api(lTiered.token, 'POST', '/api/orders', {
      body: { planId: plan3m1c.id, courseIds: [courses[3]!.id] },
    });
    expect(blocked4th.status).toBe(422);
    expect(blocked4th.body.type).toBe('urn:e9x:problem:simultaneous-courses-limit-exceeded');

    // Upgrading with the 6-month plan raises the learner's simultaneous cap to 5 courses -> adding courses[3] & courses[4] SUCCEEDS!
    const ord6m = await api(lTiered.token, 'POST', '/api/orders', {
      body: { planId: plan6m5c.id, courseIds: [courses[3]!.id, courses[4]!.id] },
    });
    expect(ord6m.status, ord6m.text).toBe(201);
    expect((await api(a.token, 'POST', `/api/admin/orders/${ord6m.body.orderCode}/confirm`, { body: { bankRef: 'FT-6M5C' } })).status).toBe(200);
    expect(((await api(lTiered.token, 'GET', '/api/me/entitlements')).body as any[]).filter((e) => e.active)).toHaveLength(5);

    // Trying to add a 6th simultaneous course while on the 4-6m tier is REFUSED (6 > 5)!
    const blocked6th = await api(lTiered.token, 'POST', '/api/orders', {
      body: { planId: plan3m1c.id, courseIds: [courses[5]!.id] },
    });
    expect(blocked6th.status).toBe(422);
    expect(blocked6th.body.type).toBe('urn:e9x:problem:simultaneous-courses-limit-exceeded');

    // 3. Learner B buys 12-month "Toàn bộ khoá học" (`allCourses = true`) on real /checkout UI -> unlocks 100% of published courses!
    const ctx = await browser.newContext({
      ignoreHTTPSErrors: true,
      viewport: { width: 1440, height: 900 },
      deviceScaleFactor: 2,
    });
    const learnerPage = await ctx.newPage();
    await auth.loginAs(learnerPage, learnerAll);
    await learnerPage.goto('/checkout?kind=COURSE');

    await expect(learnerPage.getByTestId('checkout-plan-rules-banner')).toBeVisible();
    await expect(learnerPage.getByTestId('checkout-plan-rules-banner')).toContainText('1–3 tháng');
    await expect(learnerPage.getByTestId('checkout-plan-rules-banner')).toContainText('4–6 tháng');
    await expect(learnerPage.getByTestId('checkout-plan-rules-banner')).toContainText('12 tháng trở lên');

    await learnerPage.getByRole('radio', { name: new RegExp(plan12mAll.name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')) }).check();
    await expect(learnerPage.getByTestId('all-courses-package-scope')).toBeVisible();
    await expect(learnerPage.getByTestId('course-count')).toHaveCount(0);

    await learnerPage.evaluate(() => window.scrollTo(0, 0));
    await learnerPage.screenshot({
      path: path.join(ARTIFACT_DIR, '45-checkout-rules-and-12m-all-courses.png'),
      fullPage: true,
    });

    await learnerPage.getByRole('button', { name: 'Đặt đơn và thanh toán' }).click();
    await expect(learnerPage).toHaveURL(/\/orders\/[A-Z0-9]{6}$/);
    const allOrderCode = learnerPage.url().split('/').pop()!;
    await expect(learnerPage.getByTestId('copy-value-note')).toHaveText(`E9X ${allOrderCode} ALL`);

    // Admin confirms 12-month All-Courses order -> Learner B automatically holds entitlements for EVERY published English9x course!
    const confAll = await api(a.token, 'POST', `/api/admin/orders/${allOrderCode}/confirm`, { body: { bankRef: 'FT-12M-ALL' } });
    expect(confAll.status, confAll.text).toBe(200);

    const allEnts = (await api(lAll.token, 'GET', '/api/me/entitlements')).body as Array<{ courseId: string; active: boolean }>;
    expect(allEnts.filter((e) => e.active).length).toBe(courses.length);

    await learnerPage.goto('/orders');
    await expect(learnerPage.getByTestId('my-order').filter({ hasText: allOrderCode })).toContainText('Toàn bộ khoá học');
    await expect(learnerPage.getByText(`${courses.length} khoá đang mở`)).toBeVisible();

    await learnerPage.screenshot({
      path: path.join(ARTIFACT_DIR, '46-my-orders-12m-all-courses-unlocked.png'),
      fullPage: false,
    });

    await ctx.close();
  });

  test('Learner with 2-month & 6-month packages already used 1 month (1m & 5m remaining) can choose 1..5 AI months at 100k/month and sees every served course', async ({
    page,
    seed,
    auth,
    org,
    uniqueEmail,
  }) => {
    test.setTimeout(180_000);

    const admin = await seed.sysAdmin({ email: uniqueEmail('ai5m-admin'), displayName: 'Admin Duyệt AI 100k' });
    const learner = await seed.verifiedLearner({
      email: uniqueEmail('learner-5m-left'),
      displayName: 'Trần Hoàng Nam (Còn 5 Tháng Học)',
    });
    const a = await org.apiLogin(admin);
    const l = await org.apiLogin(learner);

    // 1. Before owning any active course, learner cannot subscribe to AI (422 no-active-course-for-ai & UI prompt)
    const noCourseOrder = await api(l.token, 'POST', '/api/orders', { body: { aiMonths: 1, courseIds: [] } });
    expect(noCourseOrder.status).toBe(422);
    expect(noCourseOrder.body.type).toBe('urn:e9x:problem:no-active-course-for-ai');

    await auth.loginAs(page, learner);
    await page.goto('/checkout?kind=AI');
    await expect(page.getByTestId('ai-no-active-course')).toBeVisible();
    await expect(page.getByRole('button', { name: 'Đặt đơn và thanh toán' })).toBeDisabled();

    // 2. Seed exact scenario from requirement:
    //    - Package 1 (2 months, used 1 month -> 1 month left): TOE650
    //    - Package 2 (6 months, used 1 month -> 5 months left): IEL700 + VSTB20
    const catalogRes = await api(l.token, 'GET', '/api/catalog/courses');
    const allCourses = (catalogRes.body as Array<{ id: string; code: string; title: string; examCode: string; shared: boolean }>).filter((c) => !c.shared);
    const toeicCourse = allCourses.find((c) => c.code === 'TOE650') ?? allCourses[0]!;
    const ieltsCourse = allCourses.find((c) => c.code === 'IEL700') ?? allCourses[1]!;
    const vstepCourse = allCourses.find((c) => c.code === 'VSTB20') ?? allCourses[2]!;

    await seed.billing.entitlement({ userId: learner.userId, courseId: toeicCourse.id, startsInMonths: -1, endsInMonths: 1 });
    await seed.billing.entitlement({ userId: learner.userId, courseId: ieltsCourse.id, startsInMonths: -1, endsInMonths: 5 });
    await seed.billing.entitlement({ userId: learner.userId, courseId: vstepCourse.id, startsInMonths: -1, endsInMonths: 5 });

    // Verify GET /api/me/ai-entitlement reports maxSubscribableMonths = 5, monthlyPriceVnd = 100000, and all 3 served courses!
    const aiQuote = await api(l.token, 'GET', '/api/me/ai-entitlement');
    expect(aiQuote.status).toBe(200);
    expect(aiQuote.body.monthlyPriceVnd).toBe(100000);
    expect(aiQuote.body.maxSubscribableMonths).toBe(5);
    expect(aiQuote.body.servedCourses).toHaveLength(3);

    // Requesting 6 months (> 5 months remaining) is strictly rejected by Backend (422 ai-months-exceed-course-remaining)!
    const overMonths = await api(l.token, 'POST', '/api/orders', { body: { aiMonths: 6, courseIds: [] } });
    expect(overMonths.status).toBe(422);
    expect(overMonths.body.type).toBe('urn:e9x:problem:ai-months-exceed-course-remaining');

    // 3. Reload /checkout?kind=AI -> verify served courses panel + 1..5 month picker at 100.000 đ/tháng!
    await page.goto('/checkout?kind=AI');
    await expect(page.getByTestId('ai-served-courses-panel')).toBeVisible();
    await expect(page.getByTestId('ai-served-course-card')).toHaveCount(3);
    await expect(page.getByTestId('ai-served-courses-panel')).toContainText(toeicCourse.title);
    await expect(page.getByTestId('ai-served-courses-panel')).toContainText(ieltsCourse.title);
    await expect(page.getByTestId('ai-served-courses-panel')).toContainText(vstepCourse.title);
    await expect(page.getByTestId('ai-served-courses-panel')).toContainText('còn 1 tháng');
    await expect(page.getByTestId('ai-served-courses-panel')).toContainText('còn 5 tháng');

    // Exactly options 1..5 exist (100k..500k); option 6 does NOT exist
    for (let m = 1; m <= 5; m++) {
      await expect(page.getByTestId(`ai-month-option-${m}`)).toBeVisible();
    }
    await expect(page.getByTestId('ai-month-option-6')).toHaveCount(0);

    // Test interactive switching: 3 months -> 300.000 đ (3/5 months on IELTS, 100% on TOEIC), then 5 months -> 500.000 đ (100% on all)!
    await page.getByTestId('ai-month-option-3').click();
    await expect(page.getByTestId('ai-total-price')).toContainText('300.000');
    await expect(page.getByTestId('ai-served-courses-panel')).toContainText('3/5 tháng học tiếp theo');

    await page.getByTestId('ai-month-option-5').click();
    await expect(page.getByTestId('ai-total-price')).toContainText('500.000');
    await expect(page.getByTestId('ai-served-courses-panel')).toContainText('AI 5 tháng phục vụ trọn 100%');

    const axeAi = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze();
    expect(axeAi.violations.filter((v) => v.impact === 'serious' || v.impact === 'critical')).toEqual([]);

    await page.evaluate(() => window.scrollTo(0, 0));
    await page.screenshot({
      path: path.join(ARTIFACT_DIR, '47-ai-checkout-1-to-5-months-100k-served-courses.png'),
      fullPage: true,
    });

    // 4. Submit 5-month AI order (500.000 đ) -> verify VietQR order receipt shows 500.000 đ AND all 3 served courses!
    await page.getByRole('button', { name: 'Đặt đơn và thanh toán' }).click();
    await expect(page).toHaveURL(/\/orders\/[A-Z0-9]{6}$/);
    const aiCode = page.url().split('/').pop()!;
    await expect(page.getByTestId('copy-value-amount')).toHaveText('500000');
    await expect(page.getByTestId('copy-value-note')).toHaveText(`E9X ${aiCode} AIPRO`);
    await expect(page.getByTestId('order-ai-served-courses')).toBeVisible();
    await expect(page.getByTestId('order-served-course-item')).toHaveCount(3);
    await expect(page.getByTestId('order-ai-served-courses')).toContainText(ieltsCourse.title);
    await expect(page.getByTestId('order-ai-served-courses')).toContainText(toeicCourse.title);

    await page.screenshot({
      path: path.join(ARTIFACT_DIR, '48-ai-order-vietqr-500k-and-served-courses.png'),
      fullPage: false,
    });

    // 5. Admin confirms VietQR -> My Orders screen shows active AI + all 3 served courses!
    expect((await api(a.token, 'POST', `/api/admin/orders/${aiCode}/confirm`, { body: { bankRef: 'FT-AI-5M-500K' } })).status).toBe(200);
    await page.goto('/orders');
    await expect(page.getByTestId('my-ai-entitlement')).toContainText('Đang hiệu lực');
    await expect(page.getByTestId('my-ai-served-courses')).toContainText(ieltsCourse.title);
    await expect(page.getByTestId('my-ai-served-courses')).toContainText(vstepCourse.title);
    await expect(page.getByTestId('my-ai-served-courses')).toContainText(toeicCourse.title);

    await page.screenshot({
      path: path.join(ARTIFACT_DIR, '49-my-orders-active-ai-serving-courses.png'),
      fullPage: false,
    });
  });
});
