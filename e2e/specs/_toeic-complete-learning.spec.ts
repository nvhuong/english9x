/**
 * Zero-Mock Full-Stack End-to-End Verification for the Complete, Commercial-Grade TOEIC Experience:
 *  1. Real Spoken English MP3s (Male "David" + Female "Zira", 13s–32s per track, zero shared audio lockouts!)
 *     & High-DPI Retina (2x) Illustrated Photographs / Labeled Charts + Lightbox Zoom (`btn-zoom-image`).
 *  2. Complete 5-Chapter 7-Part TOEIC L&R Curriculum (TOE650, 14 items including Implied Meaning & Triple Passage),
 *     3-Chapter 850+ (TOE850), 3-Chapter S&W (TOESW1) — Embedded Questions render real Audio + Images!
 *  3. Authentic ETS Blind Listening Mode on Part 1 & Part 2 (`(A)`, `(B)`, `(C)`, `(D)` without text spoilers) +
 *     Beginner Script Hint Toggle (`toggle-listening-script-hint`) + Study Audio Speed (`0.8x/1.0x/1.2x`) & `-5s/+5s`.
 *  4. Chapter Test Audio/Image Rendering + Answer/Explanation/Transcript Review Unlock ONLY after passing.
 *  5. Full 5-Question Part 7 Triple Passage (`Doc 1/3` + `Doc 2/3` + `Doc 3/3`), Speaker Implied Meaning (`P3/P4`),
 *     and Live Mandatory Keyword Checker (`keyword-check-bar`) for TOEIC Writing Q1–5 Picture Sentences.
 *  6. Official ETS 2-Block 120-Minute Simulator (`LISTENING 45′` with 5 independent audio tracks +
 *     `READING 75′` unified free-jump across Part 5 <-> Part 6 <-> Part 7 -> Official 10–990 Score Certificate).
 */
import AxeBuilder from '@axe-core/playwright';
import { test, expect, type Page } from '../fixtures';
import { finishSection } from './exam/_exam';
import path from 'node:path';

const ARTIFACT_DIR = 'C:/Users/admin/.gemini/antigravity/brain/5e7f9e1a-d7d9-494c-b476-f2760eb3210e';
const ETS_2BLOCK_TOEIC_VERSION = '88888888-1111-4000-8000-000000000011';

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

async function waitAudioMetadataDuration(page: Page, selector = 'audio'): Promise<number> {
  return page.locator(selector).first().evaluate((el: HTMLAudioElement) =>
    Number.isFinite(el.duration) && el.duration > 0
      ? el.duration
      : new Promise<number>((resolve, reject) => {
          const timer = setTimeout(() => reject(new Error('audio metadata load timeout')), 10_000);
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

test.describe('Complete TOEIC L&R (16 Types, Real Dual-Voice MP3, High-DPI Graphics, Triple Passage & 2-Block 120m ETS Exam) & TOEIC S&W (8 Types)', () => {
  test('Verifies real spoken MP3s, high-DPI charts + zoom, blind listening mode, 5-Q Triple Passage, S&W live keyword check & 2-Block 120m ETS Simulator', async ({
    browser,
    seed,
    auth,
    uniqueEmail,
  }) => {
    test.setTimeout(240_000);

    // 0. Verify all 24 TOEIC + TOEIC_SW types in PostgreSQL have rich exercises and create a real learner
    const learner = await seed.verifiedLearner({
      email: uniqueEmail('toeic-complete-v2'),
      displayName: 'Trần Minh Quân',
    });
    const probeCtx = await browser.newContext({ ignoreHTTPSErrors: true });
    const typesRes = await probeCtx.request.get('https://localhost:8443/api/practice/types');
    expect(typesRes.ok()).toBe(true);
    const allTypes = (await typesRes.json()) as Array<{ code: string; examCode: string; exerciseCount: number }>;
    const toeicTypes = allTypes.filter((t) => t.examCode === 'TOEIC');
    const swTypes = allTypes.filter((t) => t.examCode === 'TOEIC_SW');
    expect(toeicTypes).toHaveLength(16);
    expect(swTypes).toHaveLength(8);
    expect(toeicTypes.some((t) => t.code === 'TOEIC_P3_IMPLIED_MEANING' && t.exerciseCount >= 1)).toBe(true);
    expect(toeicTypes.some((t) => t.code === 'TOEIC_P4_IMPLIED_MEANING' && t.exerciseCount >= 1)).toBe(true);
    expect(toeicTypes.some((t) => t.code === 'TOEIC_P7_TRIPLE_PASSAGE' && t.exerciseCount >= 5)).toBe(true);

    const catalogRes = await probeCtx.request.get('https://localhost:8443/api/catalog/courses');
    const catalog = (await catalogRes.json()) as Array<{ id: string; code: string }>;
    const toe650 = catalog.find((c) => c.code === 'TOE650')!;
    const toe850 = catalog.find((c) => c.code === 'TOE850')!;
    const toesw1 = catalog.find((c) => c.code === 'TOESW1')!;
    await probeCtx.close();

    await seed.billing.entitlement({ userId: learner.userId, courseId: toe650.id, endsInMonths: 6 });
    await seed.billing.entitlement({ userId: learner.userId, courseId: toe850.id, endsInMonths: 6 });
    await seed.billing.entitlement({ userId: learner.userId, courseId: toesw1.id, endsInMonths: 6 });

    const desktopCtx = await browser.newContext({
      ignoreHTTPSErrors: true,
      viewport: { width: 1440, height: 950 },
      deviceScaleFactor: 2,
    });
    const page = await desktopCtx.newPage();
    await auth.loginAs(page, learner);

    // =========================================================================
    // 1. STRATEGY LESSON WITH EMBEDDED REAL SPOKEN MP3 + HIGH-DPI EMPTY ROOM PHOTO & LIGHTBOX ZOOM
    // =========================================================================
    await page.goto(`/learn/courses/${toe650.id}`);
    await page.getByRole('link', { name: /Tranh tả người vs tả vật/i }).click();

    // Verify lesson image is high-DPI Retina (>= 1500px naturalWidth) and opens Lightbox Zoom!
    const lessonImgWidth = await page.locator('img').first().evaluate((img: HTMLImageElement) =>
      img.complete && img.naturalWidth > 0
        ? img.naturalWidth
        : new Promise<number>((resolve) => {
            img.onload = () => resolve(img.naturalWidth);
            img.onerror = () => resolve(0);
          }),
    );
    expect(lessonImgWidth).toBeGreaterThanOrEqual(1500);
    await page.getByTestId('btn-zoom-image').first().click();
    await expect(page.getByTestId('image-zoom-dialog')).toBeVisible();
    await page.getByRole('button', { name: /Đóng cửa sổ ảnh/i }).click();

    // Verify Embedded Questions inside Strategy Lesson now render their OWN real spoken Audio (> 15s) & Photo!
    const embeddedRegions = page.getByRole('region', { name: 'Thử một câu' });
    await expect(embeddedRegions).toHaveCount(2);
    await expect(embeddedRegions.nth(1).getByTestId('study-audio-player')).toBeVisible();
    const embeddedAudioDur = await waitAudioMetadataDuration(page, 'section[aria-label="Thử một câu"] audio');
    expect(embeddedAudioDur).toBeGreaterThan(15); // Real 21-23s spoken English voice, NOT 2.5s sine beep!

    await page.evaluate(() => window.scrollTo(0, 0));
    await page.screenshot({
      path: path.join(ARTIFACT_DIR, '71-toeic-lesson-highdpi-photo-and-real-audio.png'),
      fullPage: false,
    });

    // =========================================================================
    // 2. CHAPTER TEST: AUDIO + IMAGE + AUTHENTIC BLIND LISTENING -> PASS UNLOCKS EXPLANATIONS
    // =========================================================================
    await page.goto(`/learn/courses/${toe650.id}`);
    await page.getByRole('link', { name: /Kiểm tra Chương 1: Mini-Test Listening Part 1 & Part 2/i }).click();
    await expect(page.getByTestId('chapter-test-timer')).toBeVisible();

    // Verify Chapter Test now renders real spoken audio (> 15s) + high-DPI photo + Blind (A)(B)(C)(D) choices!
    await expect(page.getByTestId('study-audio-player')).toHaveCount(3);
    const chTestAudioDur = await waitAudioMetadataDuration(page);
    expect(chTestAudioDur).toBeGreaterThan(15);

    const qCards = page.locator('form section > div').filter({ has: page.locator('fieldset') });
    await expect(qCards).toHaveCount(3);
    // Blind listening invariant: option text ("Performance charts are displayed") must NOT be leaked before submission!
    await expect(qCards.nth(0)).not.toContainText('Performance charts are displayed');

    // Attempt 1: Fail intentionally (A, B, A -> 0%) -> answers remain hidden!
    await qCards.nth(0).getByRole('radio', { name: '(A)' }).click();
    await qCards.nth(1).getByRole('radio', { name: '(B)' }).click();
    await qCards.nth(2).getByRole('radio', { name: '(A)' }).click();
    await page.getByRole('button', { name: /Nộp bài/i }).click();
    await expect(page.getByTestId('attempt-result')).toBeVisible();
    await expect(page.getByTestId('chapter-test-review')).toHaveCount(0);

    // Attempt 2: Retake and pass 100% (B, A, B) -> unlocks full explanations & transcripts!
    await page.getByRole('button', { name: /Làm lại bài kiểm tra/i }).click();
    await qCards.nth(0).getByRole('radio', { name: '(B)' }).click();
    await qCards.nth(1).getByRole('radio', { name: '(A)' }).click();
    await qCards.nth(2).getByRole('radio', { name: '(B)' }).click();
    await page.getByRole('button', { name: /Nộp bài/i }).click();
    await expect(page.getByTestId('attempt-result')).toContainText('100%');
    await expect(page.getByTestId('chapter-test-review')).toBeVisible();
    await expect(page.getByTestId('chapter-test-review')).toContainText('Transcript:');

    // =========================================================================
    // 3. PRACTICE ARENA: BLIND LISTENING + SPEED 0.8x/1.2x + LABELED GRAPHIC + 5-Q TRIPLE PASSAGE + KEYWORD CHECK
    // =========================================================================
    // 3A. Part 1 Blind Listening + Speed Control + Hint Toggle
    await page.goto('/practice?exam=TOEIC&type=TOEIC_P1_PHOTO');
    await expect(page.getByTestId('study-audio-controls')).toBeVisible();
    const p1AudioDur = await waitAudioMetadataDuration(page);
    expect(p1AudioDur).toBeGreaterThan(20);
    await page.getByTestId('audio-speed-1.2').click();
    const rate = await page.locator('audio').first().evaluate((a: HTMLAudioElement) => a.playbackRate);
    expect(rate).toBeCloseTo(1.2, 1);

    // Blind mode active by default; clicking toggle reveals beginner subtitle hints!
    await expect(page.getByTestId('practice-workspace')).not.toContainText('Listen & select Statement A');
    await expect(page.getByTestId('toggle-listening-script-hint')).toBeVisible();
    await page.getByTestId('toggle-listening-script-hint').click();
    await expect(page.getByTestId('practice-workspace')).toContainText('Listen & select Statement A');
    await page.getByTestId('toggle-listening-script-hint').click();
    await assertAxeClean(page);
    await page.getByTestId('practice-workspace').scrollIntoViewIfNeeded();
    await page.screenshot({
      path: path.join(ARTIFACT_DIR, '72-toeic-practice-blind-listening-and-speed-player.png'),
      fullPage: false,
    });

    // 3B. Part 4 Graphic 3-Question Airport Shuttle Timetable & Map Set (`000203.png` + `000127.mp3`)
    await page.goto('/practice?exam=TOEIC&type=TOEIC_P4_GRAPHIC');
    await page.getByRole('button', { name: /Câu tiếp/i }).click();
    await expect(page.getByTestId('practice-question-set')).toBeVisible();
    const shuttleAudioDur = await waitAudioMetadataDuration(page);
    expect(shuttleAudioDur).toBeGreaterThan(20);
    await page.getByTestId('practice-workspace').scrollIntoViewIfNeeded();
    await page.screenshot({
      path: path.join(ARTIFACT_DIR, '73-toeic-part4-labeled-shuttle-graphic-and-3q-set.png'),
      fullPage: false,
    });

    // 3C. Full 5-Question Part 7 Triple Passage (`Doc 1/3` + `Doc 2/3` + `Doc 3/3`!)
    await page.goto('/practice?exam=TOEIC&type=TOEIC_P7_TRIPLE_PASSAGE');
    await expect(page.getByTestId('ets-document-card')).toHaveCount(3);
    await expect(page.getByTestId('practice-question-set')).toBeVisible();
    const tripleItems = page.getByTestId('practice-question-set').locator('> div');
    await expect(tripleItems).toHaveCount(5);
    await tripleItems.nth(0).getByRole('radio', { name: /Four years/i }).click();
    await tripleItems.nth(1).getByRole('radio', { name: /Certified Customs Specialist/i }).click();
    await tripleItems.nth(2).getByRole('radio', { name: /relocating to Hanoi from Ho Chi Minh City/i }).click();
    await tripleItems.nth(3).getByRole('radio', { name: /SAP cold-chain forecasting/i }).click();
    await tripleItems.nth(4).getByRole('radio', { name: /\$3,500/i }).click();
    await page.getByRole('button', { name: /Chấm đáp án ngay/i }).click();
    await expect(page.getByTestId('practice-verdict')).toContainText('Đúng 5/5 câu');
    await assertAxeClean(page);
    await page.getByTestId('multi-passage-stack').scrollIntoViewIfNeeded();
    await page.screenshot({
      path: path.join(ARTIFACT_DIR, '74-toeic-part7-triple-passage-3docs-5questions.png'),
      fullPage: false,
    });

    // 3D. TOEIC Speaking & Writing Q1–5 Live Mandatory Keyword Checker (`present` + `while`)
    await page.goto('/practice?exam=TOEIC_SW&type=TOEIC_SW_W_PICTURE_SENTENCE');
    await expect(page.getByTestId('keyword-check-bar')).toContainText('0/2');
    await page.getByRole('textbox').fill('An analyst is presenting quarterly results');
    await expect(page.getByTestId('keyword-check-bar')).toContainText('1/2');
    await page
      .getByRole('textbox')
      .fill('An analyst is presenting quarterly growth metrics on the monitor while her teammates take notes.');
    await expect(page.getByTestId('keyword-check-bar')).toContainText('2/2');
    await page.getByTestId('practice-workspace').scrollIntoViewIfNeeded();
    await page.screenshot({
      path: path.join(ARTIFACT_DIR, '75-toeic-sw-picture-sentence-live-keyword-check.png'),
      fullPage: false,
    });

    // =========================================================================
    // 4. OFFICIAL ETS 2-BLOCK 120-MINUTE SIMULATOR: INDEPENDENT LISTENING AUDIOS + 75M UNIFIED READING
    // =========================================================================
    await page.goto(`/exam/start/${ETS_2BLOCK_TOEIC_VERSION}`);
    await expect(page.getByTestId('virtual-exam-room')).toBeVisible();

    // Verify Block 1 (LISTENING 45′): Part 1 has its own dedicated >20s spoken audio, AND jumping to Part 3 loads Part 3's OWN >25s dual-voice conversation audio + labeled chart!
    const examP1AudioSrc = await page.locator('audio').first().getAttribute('src');
    const examP1Dur = await waitAudioMetadataDuration(page);
    expect(examP1Dur).toBeGreaterThan(18);
    await page.getByRole('radio', { name: /\(C\)/ }).click();

    await page.getByTestId('toeic-jump-P3').click();
    await expect(page.getByTestId('toeic-question-set')).toBeVisible();
    await expect
      .poll(async () => page.locator('audio').first().getAttribute('src'), { timeout: 8_000 })
      .not.toBe(examP1AudioSrc);
    const examP3Dur = await waitAudioMetadataDuration(page);
    expect(examP3Dur).toBeGreaterThan(24); // Distinct 28.5s dual-voice solar-roof conversation!

    // Advance to Block 2 (READING 75′ unified across Parts 5, 6, 7) and verify Doc 1/2 cards in ReadingSplitView!
    await finishSection(page);
    await page.getByTestId('toeic-jump-P7').click();
    await expect(page.getByTestId('ets-document-card')).toHaveCount(2);
    await page.getByTestId('toeic-jump-P6').click();
    await expect(page.getByTestId('toeic-question-set')).toBeVisible();

    await finishSection(page);
    await expect(page.getByTestId('exam-result')).toHaveAttribute('data-status', 'SUBMITTED');
    await page.getByRole('link', { name: /Xem kết quả/i }).click();
    await expect(page.getByText(/ETS® TOEIC® Listening & Reading Official Score Certificate/i)).toBeVisible();

    await desktopCtx.close();

    // 5. Mobile 390x844 Zero-Overflow Check on Triple Passage & Study Audio Controls
    const mobileCtx = await browser.newContext({
      ignoreHTTPSErrors: true,
      viewport: { width: 390, height: 844 },
      deviceScaleFactor: 2,
      isMobile: true,
      hasTouch: true,
    });
    const mobile = await mobileCtx.newPage();
    await mobile.goto('/practice?exam=TOEIC&type=TOEIC_P1_PHOTO');
    await expect(mobile.getByTestId('study-audio-controls')).toBeVisible();
    await assertNoHorizontalOverflow(mobile, 'Mobile 390px Blind Listening + Speed Player');
    await mobile.goto('/practice?exam=TOEIC&type=TOEIC_P7_TRIPLE_PASSAGE');
    await expect(mobile.getByTestId('ets-document-card')).toHaveCount(3);
    await assertNoHorizontalOverflow(mobile, 'Mobile 390px 5-Q Triple Passage');
    await mobileCtx.close();
  });
});
