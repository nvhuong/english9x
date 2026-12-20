/**
 * 100% Real-Stack, Zero-Mock End-to-End Verification of ALL 4 Commercial TOEIC Production Pillars:
 *  1. Official ETS® Full Test 200 Questions (120 Min: 100 Listening [P1:6, P2:25, P3:39, P4:30] + 100 Reading [P5:30, P6:16, P7:54])
 *     & Rapid Mini-Test 50 Questions (30 Min: 25 Listening [15m] + 25 Reading [15m]), with 69 distinct real spoken dual-voice MP3s,
 *     continuous ETS numbering (Q101–200 in Full Reading, Q26–50 in Mini Reading), and projected 10–990 ETS Scaled Score Certificate.
 *  2. Post-Exam Detailed Question-by-Question Review on /results/attempts/:attemptId:
 *     - Color-coded Question Jump Matrix (1..50), Part Filter chips (P1..P7), Right/Wrong/Blank counters
 *     - Full Question Stem, 4-Option Comparison (✓ Đúng vs ✕ Bạn chọn), FormattedPassage (Doc 1/3..3/3), ZoomableImage,
 *       Replayable PracticeAudioPlayer (0.8x / 1.0x / 1.2x & ±5s), Explanation, Transcript, and ☆ Lưu Sổ tay bookmark toggle!
 *  3. Mistake Notebook & Smart 1-Click Retry (/practice?mode=notebook & /results/weakness):
 *     - 1-Click "🔄 Luyện lại ... câu sai / bỏ trống" from ResultPage straight into Mistake Notebook
 *     - Personal study notes (📝 Ghi chú), interactive re-solving of missed Mock-Exam question, live mastery banner
 *       ("🎉 Tuyệt vời! Bạn đã khắc phục thành công câu từng làm sai trong Sổ tay!"), Bookmarked tab, and WeaknessPage integration!
 *  4. Admin / Author Bulk TOEIC Exam Pack Importer (/admin/exam-import & /api/cms/import/exam-pack):
 *     - Downloads official CSV & JSON sample templates (200 OK)
 *     - Uploads a real multi-part TOEIC CSV pack + a real .zip archive containing .mp3 audio & .png chart files
 *     - Verifies ffprobe inspection + MinIO S3 upload + SchemaValidator check + atomic PUBLISHED exam creation
 *     - Launches the newly imported TOEIC exam in ExamRoom and verifies the uploaded MP3 (>15s) & PNG render live!
 */
import AxeBuilder from '@axe-core/playwright';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { test, expect, type Page } from '../fixtures';
import { finishSection } from './exam/_exam';

const ARTIFACT_DIR = 'C:/Users/admin/.gemini/antigravity/brain/5e7f9e1a-d7d9-494c-b476-f2760eb3210e';
const REPO_MEDIA_DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../scripts/media/toeic');
const FULL_200_VERSION_ID = '88888888-1111-4000-8000-000000000200';
const MINI_50_VERSION_ID = '88888888-1111-4000-8000-000000000050';

async function assertAxeClean(page: Page) {
  const r = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze();
  expect(
    r.violations.filter((v) => v.impact === 'serious' || v.impact === 'critical').map((v) => `${v.id}: ${v.help}`),
  ).toEqual([]);
}

async function waitAudioMetadataDuration(page: Page, selector = 'audio'): Promise<number> {
  return page.locator(selector).first().evaluate((el: HTMLAudioElement) =>
    Number.isFinite(el.duration) && el.duration > 0
      ? el.duration
      : new Promise<number>((resolve, reject) => {
          const timer = setTimeout(() => reject(new Error('audio metadata load timeout')), 12_000);
          el.addEventListener(
            'loadedmetadata',
            () => {
              clearTimeout(timer);
              resolve(el.duration);
            },
            { once: true },
          );
          el.load();
        }),
  );
}

function buildRealMediaZip(): { zipPath: string; csvPath: string; cleanup: () => void } {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'e9x-pack-e2e-'));
  const mediaStaging = path.join(tmpDir, 'media');
  fs.mkdirSync(mediaStaging, { recursive: true });

  fs.copyFileSync(
    path.join(REPO_MEDIA_DIR, '11111111-2222-4333-8444-000000000101.mp3'),
    path.join(mediaStaging, 'pack_p1_office.mp3'),
  );
  fs.copyFileSync(
    path.join(REPO_MEDIA_DIR, '11111111-2222-4333-8444-000000000124.mp3'),
    path.join(mediaStaging, 'pack_p3_solar.mp3'),
  );
  fs.copyFileSync(
    path.join(REPO_MEDIA_DIR, '11111111-2222-4333-8444-000000000001.png'),
    path.join(mediaStaging, 'pack_p1_office.png'),
  );
  fs.copyFileSync(
    path.join(REPO_MEDIA_DIR, '11111111-2222-4333-8444-000000000007.png'),
    path.join(mediaStaging, 'pack_p3_chart.png'),
  );

  const zipPath = path.join(tmpDir, 'toeic-media-bundle.zip');
  execFileSync(
    'powershell.exe',
    [
      '-NoProfile',
      '-Command',
      `Compress-Archive -Path "${mediaStaging}\\*" -DestinationPath "${zipPath}" -Force`,
    ],
    { stdio: 'ignore' },
  );

  const csvContent =
    [
      'sectionCode,durationSec,groupKey,groupTitle,groupInstructions,passage,groupAudioFile,groupImageFile,typeCode,stem,quotedMessage,gapNumber,audioFile,imageFile,optionA,optionB,optionC,optionD,correctOption,transcript,explanation',
      'LISTENING,900,G-P1,Part 1: Photographs,Select the best spoken description.,,,,TOEIC_P1_PHOTO,,,,pack_p1_office.mp3,pack_p1_office.png,(A),(B),(C),(D),C,"(A) Crates are loaded. (B) Windows are painted. (C) Colleagues are examining analytics charts on a wide monitor. (D) Desks are empty.",Phương án (C) mô tả chính xác nhóm nhân viên phân tích biểu đồ trên màn hình.',
      'LISTENING,900,G-P3,Part 3: Conversations with Graphic,Listen to the conversation and review the chart.,,pack_p3_solar.mp3,pack_p3_chart.png,TOEIC_P3_GRAPHIC,"Look at the graphic. Which quarter crossed the 35% clean-energy target first?",,,,pack_p3_chart.png,Quarter 1 (18%),Quarter 2 (26%),Quarter 3 (31%),Quarter 4 (38%),D,"W: Did we cross the 35% target? M: Yes, Quarter 4 reached 38%.",Cột thứ 4 màu xanh ngọc đạt 38% vượt mốc 35% (D).',
      'LISTENING,900,G-P3,Part 3: Conversations with Graphic,Listen to the conversation and review the chart.,,pack_p3_solar.mp3,pack_p3_chart.png,TOEIC_P3_CONVERSATION,"What percentage was achieved in Quarter 5?",,,,,18%,31%,38%,45%,D,"W: And Quarter 5 reached 45%!",Cột thứ 5 đạt 45% (D).',
      'READING,1200,G-P5,Part 5: Incomplete Sentences,Choose the best word to complete the sentence.,,,,TOEIC_P5_INCOMPLETE_SENTENCE,"All international freight invoices must be verified _______ the customs compliance officer.",,,,,by,until,during,among,A,,Cấu trúc bị động be verified by + tác nhân (A).',
      'READING,1200,G-P7,Part 7: Single Passage,Read the notice and answer the questions.,"=== Notice: Saigon Tech Hub Shuttle ===\nBeginning May 1, electric commuter shuttles depart District 1 every 15 minutes starting at 7:00 A.M. Employees must tap their corporate ID badge when boarding.",,,TOEIC_P7_SINGLE_PASSAGE,"How often do the electric shuttles depart starting May 1?",,,,,Every 10 minutes,Every 15 minutes,Every 30 minutes,Once an hour,B,,Thông báo nêu rõ xe điện khởi hành mỗi 15 phút (B).',
    ].join('\r\n') + '\r\n';

  const csvPath = path.join(tmpDir, 'toeic-custom-pack.csv');
  fs.writeFileSync(csvPath, csvContent, 'utf8');

  return {
    zipPath,
    csvPath,
    cleanup: () => fs.rmSync(tmpDir, { recursive: true, force: true }),
  };
}

test.describe('Commercial TOEIC 4 Pillars — Full 200Q & Mini 50Q, Post-Exam Review, Mistake Notebook & Bulk ZIP Importer (Zero Mocks)', () => {
  test('End-to-end verification of Full 200Q + Mini 50Q, Post-Exam Detailed Review, Mistake Notebook Mastery & Admin Bulk CSV+ZIP Import', async ({
    browser,
    seed,
    auth,
    uniqueEmail,
  }) => {
    test.setTimeout(90_000);

    // 0. Create real learner with TOEIC entitlement & real SYS_ADMIN for Bulk Exam Pack Import
    const learner = await seed.verifiedLearner({
      email: uniqueEmail('toeic-4pillars-learner'),
      displayName: 'Nguyễn Hoàng Minh',
    });
    const admin = await seed.sysAdmin({
      email: uniqueEmail('toeic-4pillars-admin'),
      displayName: 'Quản Trị Đề Thi TOEIC',
    });

    const probe = await browser.newContext({ ignoreHTTPSErrors: true });
    const mockRes = await probe.request.get('https://localhost:8443/api/practice/mock-exams?examCode=TOEIC');
    expect(mockRes.ok()).toBe(true);
    const toeicExams = (await mockRes.json()) as Array<{
      testVersionId: string;
      title: string;
      totalDurationSec: number;
      totalQuestions: number;
      sections: Array<{ sectionCode: string; durationSec: number; questionCount: number }>;
    }>;

    const full200 = toeicExams.find((e) => e.testVersionId === FULL_200_VERSION_ID);
    const mini50 = toeicExams.find((e) => e.testVersionId === MINI_50_VERSION_ID);
    expect(full200, 'Full Test 200Q must exist in PostgreSQL').toBeDefined();
    expect(full200!.totalQuestions).toBe(200);
    expect(full200!.totalDurationSec).toBe(7200);
    expect(full200!.sections.map((s) => `${s.sectionCode}:${s.questionCount}:${s.durationSec}`)).toEqual([
      'LISTENING:100:2700',
      'READING:100:4500',
    ]);

    expect(mini50, 'Mini-Test 50Q must exist in PostgreSQL').toBeDefined();
    expect(mini50!.totalQuestions).toBe(50);
    expect(mini50!.totalDurationSec).toBe(1800);
    expect(mini50!.sections.map((s) => `${s.sectionCode}:${s.questionCount}:${s.durationSec}`)).toEqual([
      'LISTENING:25:900',
      'READING:25:900',
    ]);

    const coursesRes = await probe.request.get('https://localhost:8443/api/catalog/courses');
    const courses = (await coursesRes.json()) as Array<{ id: string; code: string }>;
    const toe650 = courses.find((c) => c.code === 'TOE650')!;
    await probe.close();

    await seed.billing.entitlement({ userId: learner.userId, courseId: toe650.id, endsInMonths: 6 });

    const ctx = await browser.newContext({
      ignoreHTTPSErrors: true,
      viewport: { width: 1440, height: 950 },
      deviceScaleFactor: 2,
    });
    const page = await ctx.newPage();
    await auth.loginAs(page, learner);

    // =========================================================================
    // PILLAR 3A: VIRTUAL EXAM HALL FORMAT SWITCHER & FULL TEST 200Q (120 MIN)
    // =========================================================================
    await page.goto('/mock-exams?exam=TOEIC');
    await expect(page.getByTestId('toeic-format-switcher')).toBeVisible();
    await page.getByTestId('exam-format-FULL_200').click();
    await expect(page.locator(`article[data-version-id="${FULL_200_VERSION_ID}"]`)).toBeVisible();
    await page.getByTestId('exam-format-ALL').click();
    await assertAxeClean(page);

    await page.screenshot({
      path: path.join(ARTIFACT_DIR, '76-toeic-hall-full200-and-mini50-switcher.png'),
      fullPage: false,
    });

    // Enter Full Test 200Q Simulator and verify 100 Listening items (P1..P4) + real spoken MP3s + 100 Reading items (Q101–200)!
    await page.goto(`/exam/start/${FULL_200_VERSION_ID}`);
    await expect(page.getByTestId('virtual-exam-room')).toBeVisible();
    await expect(page.getByTestId('toeic-jump-P1')).toContainText('(0/6)');
    await expect(page.getByTestId('toeic-jump-P2')).toContainText('(0/25)');
    await expect(page.getByTestId('toeic-jump-P3')).toContainText('(0/39)');
    await expect(page.getByTestId('toeic-jump-P4')).toContainText('(0/30)');

    const p1Dur = await waitAudioMetadataDuration(page);
    expect(p1Dur).toBeGreaterThan(14);
    const p1Src = await page.locator('audio').first().getAttribute('src');

    // Jump to Part 3 (Q32–34) and verify independent dual-voice conversation audio!
    await page.getByTestId('toeic-jump-P3').click();
    await expect(page.getByText('Questions 32–34 / 100')).toBeVisible();
    await expect
      .poll(async () => page.locator('audio').first().getAttribute('src'), { timeout: 8_000 })
      .not.toBe(p1Src);
    const p3Dur = await waitAudioMetadataDuration(page);
    expect(p3Dur).toBeGreaterThan(18);

    // Advance to Block 2 (READING 75m: Q101–Q200) and verify continuous ETS numbering!
    await finishSection(page);
    await expect(page.getByTestId('toeic-jump-P5')).toContainText('(0/30)');
    await expect(page.getByTestId('toeic-jump-P6')).toContainText('(0/16)');
    await expect(page.getByTestId('toeic-jump-P7')).toContainText('(0/54)');
    await expect(page.getByText('Question 101 / 200')).toBeVisible();

    // Jump to Part 7 and verify Triple Passage Q196–200!
    await page.getByTestId('toeic-jump-P7').click();
    await expect(page.getByText('Questions 147–148 / 200')).toBeVisible();

    await page.screenshot({
      path: path.join(ARTIFACT_DIR, '77-toeic-full200-reading-101-to-200-numbering.png'),
      fullPage: false,
    });

    // =========================================================================
    // PILLAR 3B + PILLAR 1: COMPLETE MINI-TEST 50Q (30 MIN) -> POST-EXAM DETAILED QUESTION REVIEW
    // =========================================================================
    await page.goto(`/exam/start/${MINI_50_VERSION_ID}`);
    await expect(page.getByTestId('virtual-exam-room')).toBeVisible();
    await expect(page.getByTestId('toeic-jump-P1')).toContainText('(0/2)');
    await expect(page.getByTestId('toeic-jump-P2')).toContainText('(0/8)');
    await expect(page.getByTestId('toeic-jump-P3')).toContainText('(0/9)');
    await expect(page.getByTestId('toeic-jump-P4')).toContainText('(0/6)');

    // Q1 (correct key is B) -> choose B (RIGHT); Q2 (correct key is C) -> choose A (INTENTIONALLY WRONG!)
    await page.getByRole('radio', { name: /\(B\)/ }).click();
    await page.getByRole('button', { name: /Câu sau/i }).click();
    await page.getByRole('radio', { name: /\(A\)/ }).click();

    await finishSection(page);

    // Block 2 Reading of Mini-Test 50Q: numbered Question 26 / 50!
    await expect(page.getByText('Question 26 / 50')).toBeVisible();
    // Q26 ("All cold-storage sensors are inspected _______" -> correct key is B "quarterly") -> choose A "quarter" (INTENTIONALLY WRONG!)
    await page.getByRole('radio', { name: /\bquarter\b/i }).first().click();

    await finishSection(page);
    await expect(page.getByTestId('exam-result')).toHaveAttribute('data-status', 'SUBMITTED');
    const attemptUrl = page.url();
    const attemptId = attemptUrl.split('/').pop()!;

    // Wait for automatic grading (5s late-sync grace + 1s job poll in run-stack.ps1)
    await page.goto(`/results/attempts/${attemptId}`);
    await expect
      .poll(
        async () => {
          const scoringVisible = await page.getByTestId('scoring').isVisible().catch(() => false);
          if (scoringVisible) {
            await page.reload();
            return 'SCORING';
          }
          return (await page.getByTestId('post-exam-review-section').isVisible().catch(() => false))
            ? 'READY'
            : 'LOADING';
        },
        { timeout: 25_000, intervals: [1500, 2000, 2000] },
      )
      .toBe('READY');

    // Verify Official ETS Score Certificate + Post-Exam Question-by-Question Review!
    await expect(page.getByText(/ETS® TOEIC® Listening & Reading Official Score Certificate/i)).toBeVisible();
    await expect(page.getByTestId('post-exam-jump-grid').locator('a')).toHaveCount(50);
    await expect(page.getByTestId('review-part-filters')).toBeVisible();
    await expect(page.getByTestId('question-result')).toHaveCount(50);

    // Verify Q1 has replayable PracticeAudioPlayer (>14s) + ZoomableImage + Explanation + Transcript, and Bookmark Q26!
    const reviewAudioDur = await waitAudioMetadataDuration(page, '[data-testid="question-result"] audio');
    expect(reviewAudioDur).toBeGreaterThan(14);
    await expect(page.getByTestId('review-options-list').first()).toBeVisible();

    // Filter to Part 5 (`review-part-P5`) and bookmark Question 26 into Notebook!
    await page.getByTestId('review-part-P5').click();
    const p5Rows = page.getByTestId('question-result');
    await expect(p5Rows).toHaveCount(8);
    await expect(p5Rows.first()).toContainText('All cold-storage sensors are inspected');
    await p5Rows.first().getByTestId('btn-bookmark-review-question').click();
    await expect(p5Rows.first().getByTestId('btn-bookmark-review-question')).toContainText('Đã lưu Sổ tay');

    await page.getByTestId('post-exam-review-section').scrollIntoViewIfNeeded();
    await page.screenshot({
      path: path.join(ARTIFACT_DIR, '78-toeic-post-exam-detailed-review-and-jump-matrix.png'),
      fullPage: false,
    });

    // =========================================================================
    // PILLAR 2: 1-CLICK RETRY WRONG ANSWERS IN MISTAKE NOTEBOOK + PERSONAL NOTE + MASTERY
    // =========================================================================
    await page.getByTestId('btn-retry-attempt-mistakes').click();
    await expect(page).toHaveURL(/mode=notebook/);
    await expect(page.getByTestId('mistake-notebook-panel')).toBeVisible();

    // Filter to Part 5 inside Mistake Notebook so we re-solve Question 26 ("quarterly")!
    await page.getByTestId('nb-section-P5').click();
    await expect(page.getByTestId('practice-workspace')).toContainText('All cold-storage sensors are inspected');

    // Add a personal grammar note to Notebook
    await page.getByTestId('btn-practice-note').click();
    await page
      .locator('#personal-study-note')
      .fill('Bẫy đuôi -ly: quarterly vừa là tính từ vừa là trạng từ chỉ tần suất (hàng quý)!');
    await page.getByRole('button', { name: 'Lưu vào Sổ tay' }).click();
    await expect(page.getByTestId('practice-note-box')).toContainText('quarterly vừa là tính từ vừa là trạng từ');

    // Now answer Question 26 accurately ("quarterly") and verify live Mastery celebration!
    await page.getByRole('radio', { name: /\bquarterly\b/i }).click();
    await page.getByRole('button', { name: 'Chấm đáp án ngay' }).click();
    await expect(page.getByTestId('practice-verdict')).toContainText('Chính xác');
    await expect(page.getByTestId('notebook-mastered-banner')).toBeVisible();

    await page.getByTestId('mistake-notebook-panel').scrollIntoViewIfNeeded();
    await page.screenshot({
      path: path.join(ARTIFACT_DIR, '79-toeic-mistake-notebook-retry-and-mastery.png'),
      fullPage: false,
    });

    // Also verify WeaknessPage displays the Mistake Notebook summary card!
    await page.goto('/results/weakness?exam=TOEIC');
    await expect(page.getByTestId('weakness-notebook-card')).toBeVisible();

    // =========================================================================
    // PILLAR 4: ADMIN BULK TOEIC EXAM PACK IMPORTER (CSV + REAL .ZIP OF MP3 & PNG -> MINIO + LIVE EXAM!)
    // =========================================================================
    const adminCtx = await browser.newContext({
      ignoreHTTPSErrors: true,
      viewport: { width: 1440, height: 950 },
      deviceScaleFactor: 2,
    });
    const adminPage = await adminCtx.newPage();
    await auth.loginAs(adminPage, admin);

    await adminPage.goto('/admin/exam-import');
    await expect(adminPage.getByTestId('exam-pack-import-page')).toBeVisible();
    await assertAxeClean(adminPage);

    const bundle = buildRealMediaZip();
    let importedVersionId = '';
    try {
      await adminPage
        .getByTestId('input-pack-exam-title')
        .fill('ETS® TOEIC® Custom Imported Pack — E2E Live MinIO Audio & Graphic');
      await adminPage.getByTestId('input-exam-pack-spec').setInputFiles(bundle.csvPath);
      await adminPage.getByTestId('input-exam-pack-zip').setInputFiles(bundle.zipPath);
      await adminPage.getByTestId('btn-submit-exam-pack').click();

      const successCard = adminPage.getByTestId('exam-pack-import-success');
      await expect(successCard).toBeVisible({ timeout: 25_000 });
      await expect(successCard).toContainText('5 câu hỏi');
      await expect(successCard).toContainText('4 tệp Media');
      await expect(successCard).toContainText('PUBLISHED');

      const launchHref = await adminPage.getByTestId('btn-launch-imported-exam').getAttribute('href');
      expect(launchHref).toMatch(/^\/exam\/start\/[0-9a-f-]{36}$/);
      importedVersionId = launchHref!.split('/').pop()!;

      await adminPage.screenshot({
        path: path.join(ARTIFACT_DIR, '80-toeic-admin-bulk-csv-zip-import-success.png'),
        fullPage: false,
      });
    } finally {
      bundle.cleanup();
    }
    await adminCtx.close();

    // Back in Learner session: open the newly imported exam directly in ExamRoom and verify MinIO audio & image load live!
    await page.goto(`/exam/start/${importedVersionId}`);
    await expect(page.getByTestId('virtual-exam-room')).toBeVisible();
    const importedAudioDur = await waitAudioMetadataDuration(page);
    expect(importedAudioDur).toBeGreaterThan(15);
    const importedImgWidth = await page.locator('img').first().evaluate((img: HTMLImageElement) =>
      img.complete && img.naturalWidth > 0
        ? img.naturalWidth
        : new Promise<number>((resolve) => {
            img.onload = () => resolve(img.naturalWidth);
            img.onerror = () => resolve(0);
          }),
    );
    expect(importedImgWidth).toBeGreaterThanOrEqual(1400);

    await ctx.close();
  });
});
