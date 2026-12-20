import path from 'node:path';
import { expect, test } from '@playwright/test';
import { finishSection } from './exam/_exam';

const ARTIFACT_DIR = 'C:/Users/admin/.gemini/antigravity/brain/5e7f9e1a-d7d9-494c-b476-f2760eb3210e';
const HTTP_BASE = 'http://localhost:8080';

test.describe('Platform 360° Excellence — All 5 Personas, Live Dashboards, B2B Center, Teacher Queue, Saved-Exam Resume & Retake', () => {
  test.setTimeout(180_000);

  test('End-to-end verification across Admin, CMS Author, Teacher, B2B Center VinaStar & Learner over http://localhost:8080 (Zero Mocks)', async ({
    browser,
  }) => {
    const context = await browser.newContext({
      baseURL: HTTP_BASE,
      viewport: { width: 1440, height: 960 },
      deviceScaleFactor: 2,
    });
    const page = await context.newPage();

    // 1. Homepage Smart Band Goal Planner -> Exact Official Course Recommendation
    await page.goto('/');
    const recCard = page.getByTestId('planner-recommended-course');
    await expect(recCard).toBeVisible();
    await expect(recCard).toContainText(/TOE850|TOE650/);
    await page.getByRole('button', { name: /IELTS 4 Kỹ năng/i }).click();
    await expect(recCard).toContainText(/IEL700|IEL600/);

    // 2. 1-Click Quick-Login -> System Admin Command Center (/admin)
    await page.goto('/login');
    await page.getByTestId('demo-login-admin').click();
    await expect(page).toHaveURL(/\/admin$/);
    await expect(page.getByTestId('admin-command-dashboard')).toBeVisible();
    await expect(page.getByText('Trung Tâm Điều Hành Hệ Thống English9x')).toBeVisible();
    await expect(page.getByText('Hợp đồng Ghế Bản Quyền B2B (Org Licenses)')).toBeVisible();
    await page.screenshot({
      path: path.join(ARTIFACT_DIR, '91-admin-command-center-dashboard.png'),
      fullPage: false,
    });
    await page.getByRole('button', { name: 'Đăng xuất' }).click();

    // 3. 1-Click Quick-Login -> CMS & Grading Studio (/cms)
    await page.goto('/login');
    await page.getByTestId('demo-login-author').click();
    await expect(page).toHaveURL(/\/cms$/);
    await expect(page.getByTestId('cms-studio-dashboard')).toBeVisible();
    await expect(page.getByText('Import Gói Đề CSV/JSON + Media (.ZIP)')).toBeVisible();
    await page.getByRole('button', { name: 'Đăng xuất' }).click();

    // 4. 1-Click Quick-Login -> Teacher 6-Certificate Grading Queue (/cms/grading-queue)
    await page.goto('/login');
    await page.getByTestId('demo-login-teacher').click();
    await expect(page).toHaveURL(/\/cms\/grading-queue$/);
    await expect(page.getByTestId('queue-filter-IELTS')).toBeVisible();
    await expect(page.getByTestId('queue-filter-VSTEP')).toBeVisible();
    const queueItems = page.getByTestId('queue-item');
    await expect(queueItems.first()).toBeVisible();

    // Claim an open submission, inspect learner essay & rubric workstation, then release back to queue
    await page.getByTestId('queue-filter-IELTS').click();
    const firstItem = page.getByTestId('queue-item').first();
    await expect(firstItem).toBeVisible();
    const claimBtn = firstItem.getByRole('button', { name: 'Nhận bài' });
    if (await claimBtn.isVisible()) {
      await claimBtn.click();
    }
    const gradeLink = firstItem.getByRole('link', { name: 'Chấm bài' });
    await expect(gradeLink).toBeVisible();
    await gradeLink.click();
    await expect(page).toHaveURL(/\/cms\/grading-queue\/[0-9a-f-]+$/);
    await expect(page.getByText(/metropolitan rail transit|WRITING/i).first()).toBeVisible();
    await page.screenshot({
      path: path.join(ARTIFACT_DIR, '92-teacher-6cert-grading-workstation.png'),
      fullPage: false,
    });
    await page.goto('/cms/grading-queue');
    const releaseBtn = page.getByRole('button', { name: 'Trả lại hàng chờ' }).first();
    if (await releaseBtn.isVisible()) {
      await releaseBtn.click();
      await expect(page.getByRole('button', { name: 'Nhận bài' }).first()).toBeVisible();
    }
    await page.getByRole('button', { name: 'Đăng xuất' }).click();

    // 5. 1-Click Quick-Login -> B2B Center VinaStar Command Hub (/org)
    await page.goto('/login');
    await page.getByTestId('demo-login-b2b').click();
    await expect(page).toHaveURL(/\/org$/);
    await expect(page.getByTestId('org-center-dashboard')).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Trung Tâm Anh Ngữ VinaStar' })).toBeVisible();
    await expect(page.getByTestId('org-active-classes-panel')).toContainText('IELTS Academic 7.0+ Intensive — K26');
    await expect(page.getByTestId('org-active-classes-panel')).toContainText('TOEIC 650+ Cấp Tốc Doanh Nghiệp — K18');
    await page.screenshot({
      path: path.join(ARTIFACT_DIR, '93-b2b-vinastar-center-command-hub.png'),
      fullPage: false,
    });

    // Open live Class Report to verify attendance/assignment analytics work out-of-the-box
    await page.goto('/org/classes/99999999-0000-4000-8000-000000000201/report');
    await expect(page.getByText(/IELTS Academic 7.0\+ Intensive/i).first()).toBeVisible();
    await page.getByRole('button', { name: 'Đăng xuất' }).click();

    // 6. 1-Click Quick-Login -> Learner Classroom Strip, Save & Exit Quick-Resume Banner & 1-Click Retake
    await page.goto('/login');
    await page.getByTestId('demo-login-learner').click();
    await expect(page).toHaveURL(/\/learn$/);
    await expect(page.getByTestId('learn-classroom-quick-strip')).toBeVisible();

    // Check live Zoom Schedule & Classroom Assignments (auto-activates VinaStar classroom context!)
    await page.goto('/schedule');
    await expect(page.getByTestId('schedule-item').first()).toBeVisible();
    await expect(page.getByRole('link', { name: 'Vào buổi học' }).first()).toBeVisible();

    await page.goto('/assignments');
    await expect(page.getByTestId('my-assignment').first()).toBeVisible();

    // Switch back to Personal context so personal entitlements (all 8 courses) are active for mock exams
    const ctxSwitch = page.getByRole('combobox', { name: 'Ngữ cảnh' });
    if (await ctxSwitch.isVisible()) {
      await ctxSwitch.click();
      await page.getByRole('option', { name: 'Cá nhân' }).click();
    }

    // Start APTIS Mini-Test in Practice Mode, save & exit, verify top Quick-Resume banners on /mock-exams & /learn
    await page.goto('/mock-exams?exam=APTIS');
    await page.getByTestId('exam-format-MINI_50').click();
    await page.getByTestId('btn-practice-start-APTIS').first().click();
    await expect(page).toHaveURL(/\/exam\/attempts\/[0-9a-f-]+\?mode=practice/);

    const firstRadio = page.locator('input[type="radio"]').first();
    if (await firstRadio.isVisible()) {
      await firstRadio.check();
    }
    await page.getByTestId('btn-save-and-exit').click();
    await expect(page).toHaveURL(/\/mock-exams/);
    await expect(page.getByTestId('hall-active-attempts-banner')).toBeVisible();

    await page.goto('/learn');
    await expect(page.getByTestId('learn-saved-attempt-banner')).toBeVisible();
    await page.screenshot({
      path: path.join(ARTIFACT_DIR, '94-learner-saved-exam-resume-and-classroom-hub.png'),
      fullPage: false,
    });

    // Resume saved exam directly from /learn banner and submit all 4 sections cleanly, then verify 1-Click Retake buttons!
    await page.getByTestId('learn-saved-attempt-banner').getByRole('link', { name: /Tiếp tục làm bài ngay/ }).click();
    await expect(page.getByTestId('virtual-exam-room')).toBeVisible();

    await finishSection(page); // Reading -> Listening
    await finishSection(page); // Listening -> Writing
    await finishSection(page); // Writing -> Speaking
    await finishSection(page); // Speaking -> Submit
    await page.getByRole('link', { name: 'Xem kết quả' }).click();

    await expect(page).toHaveURL(/\/results\/attempts\/[0-9a-f-]+/, { timeout: 30_000 });
    await expect(page.getByTestId('btn-retake-strict')).toBeVisible();
    await expect(page.getByTestId('btn-retake-practice')).toBeVisible();
    await page.screenshot({
      path: path.join(ARTIFACT_DIR, '95-official-score-report-one-click-retake.png'),
      fullPage: false,
    });

    await context.close();
  });
});
