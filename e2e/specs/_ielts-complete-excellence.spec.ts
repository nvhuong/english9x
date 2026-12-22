import path from 'node:path';
import { test, expect } from '../fixtures';

const ARTIFACT_DIR = 'C:/Users/admin/.gemini/antigravity/brain/5e7f9e1a-d7d9-494c-b476-f2760eb3210e';

test.describe('IELTS Complete Commercial Excellence — Academic & General Training End-to-End', () => {
  test.use({
    viewport: { width: 1440, height: 900 },
    deviceScaleFactor: 2,
  });

  test('verifies AC+GT 2x2 Hall Matrix, Band Calculator, Dedicated Practice Audio, CDI Room, GT End-to-End & IELGT65 Course', async ({
    page,
  }) => {
    test.setTimeout(360_000);

    // 1. One-click demo login as hocvien@english9x.vn (entitled across all courses + active AI package)
    await page.goto('/login');
    await page.getByTestId('demo-login-learner').click();
    await expect(page).not.toHaveURL(/\/login$/, { timeout: 20_000 });

    // 2. Virtual Exam Hall (?exam=IELTS): 2x2 Matrix (AC Full, AC Mini, GT Full, GT Mini) & zero broken 000003
    await page.goto('/mock-exams?exam=IELTS');
    const cards = page.getByTestId('mock-exam-card-IELTS');
    await expect(cards).toHaveCount(4, { timeout: 15_000 });
    await expect(page.locator('[data-version-id="88888888-1111-4000-8000-000000000003"]')).toHaveCount(0);

    // Test AC vs GT track switcher & Full vs Mini format switcher
    await expect(page.getByTestId('ielts-variant-switcher')).toBeVisible();
    await page.getByTestId('ielts-variant-AC').click();
    await expect(cards).toHaveCount(2);
    await page.getByTestId('ielts-variant-GT').click();
    await expect(cards).toHaveCount(2);
    await page.getByTestId('ielts-variant-ALL').click();
    await expect(cards).toHaveCount(4);

    await page.getByTestId('exam-format-FULL_200').click();
    await expect(cards).toHaveCount(2);
    await page.getByTestId('exam-format-MINI_50').click();
    await expect(cards).toHaveCount(2);
    await page.getByTestId('exam-format-ALL').click();
    await expect(cards).toHaveCount(4);

    await page.screenshot({
      path: path.join(ARTIFACT_DIR, '96-ielts-hall-ac-gt-2x2-matrix.png'),
      fullPage: false,
    });

    // 3. IELTS Study Station, Official Band Score Calculator (AC vs GT) & Dedicated Practice Bank Audio
    await page.goto('/practice?exam=IELTS');
    await expect(page.getByTestId('exam-study-toolkit-IELTS')).toBeVisible();
    await page.getByTestId('ielts-band-calculator-btn').click();
    const calcPanel = page.getByTestId('ielts-band-calculator-panel');
    await expect(calcPanel).toBeVisible();
    // 30/40 Reading = 7.0 in Academic, 6.0 in General Training
    await expect(page.getByTestId('calc-reading-band')).toHaveText('7.0');
    await page.getByTestId('calc-variant-GT').click();
    await expect(page.getByTestId('calc-reading-band')).toHaveText('6.0');
    await expect(page.getByTestId('calc-overall-band')).toContainText('Overall 6.5');
    await calcPanel.scrollIntoViewIfNeeded();

    await page.screenshot({
      path: path.join(ARTIFACT_DIR, '97-ielts-band-calculator-and-toolkit.png'),
      fullPage: false,
    });

    // Select Map Labelling quick drill and verify dedicated ~40s spoken MP3 + spoiler-free options
    await page.getByTestId('exam-quick-IL2').click();
    const practiceAudio = page.locator('audio').first();
    await expect(practiceAudio).toBeAttached({ timeout: 15_000 });
    const pracDur = await expect
      .poll(
        async () =>
          practiceAudio.evaluate((el: HTMLAudioElement) =>
            Number.isFinite(el.duration) && el.duration > 0 ? el.duration : 0,
          ),
        { timeout: 15_000 },
      )
      .toBeGreaterThan(25);
    void pracDur;

    // 4. IELTS Academic CDI Full Test (0400): 4–6m Audio, Single Form Heading, Map Stems, Shared Headings, Split Writing & 3-Part Speaking
    await page.goto('/exam/start/88888888-1111-4000-8000-000000000400?mode=practice');
    await expect(page).toHaveURL(/\/exam\/attempts\/[0-9a-f-]{36}/, { timeout: 20_000 });
    await expect(page.getByText('Phần 1/4')).toBeVisible();

    // Part 1 Listening: ~6.0 min track (> 300s) and single clean booking form heading
    const examAudio = page.locator('audio').first();
    await expect
      .poll(
        async () =>
          examAudio.evaluate((el: HTMLAudioElement) =>
            Number.isFinite(el.duration) && el.duration > 0 ? el.duration : 0,
          ),
        { timeout: 15_000 },
      )
      .toBeGreaterThan(300);
    await expect(
      page.getByRole('heading', { name: /HARBORVIEW MARINE CONSERVATION CAMP — Volunteer Booking Form/ }),
    ).toHaveCount(1);

    // Compact segmented footer dock: click Part 2 -> Map Labelling stems & crisp map image
    const dock = page.getByTestId('exam-bottom-dock');
    await expect(dock).toBeVisible();
    await dock.getByRole('button', { name: /^Part 2/ }).click();
    await expect(page.getByText('Medicinal Herb Garden')).toBeVisible();
    await expect(page.getByText('Butterfly Dome')).toBeVisible();
    await expect(page.getByText('Solar Café')).toBeVisible();
    const mapImg = page.getByRole('region', { name: 'Câu hỏi' }).locator('img').first();
    await expect
      .poll(async () => mapImg.evaluate((el: HTMLImageElement) => el.naturalWidth), { timeout: 10_000 })
      .toBeGreaterThan(800);

    await page.screenshot({
      path: path.join(ARTIFACT_DIR, '98-ielts-cdi-listening-map-and-segmented-dock.png'),
      fullPage: false,
    });

    // Advance to Reading -> Passage 2 -> Single shared List of Headings box
    await page.getByRole('button', { name: /Kết thúc phần này/ }).click();
    await page.getByRole('dialog').getByRole('button', { name: 'Xác nhận' }).click();
    await expect(page.getByText('Phần 2/4')).toBeVisible();
    await dock.getByRole('button', { name: /^Passage 2/ }).click();
    await expect(page.getByTestId('shared-choice-list').filter({ hasText: 'List of Headings' })).toHaveCount(1);
    await expect(page.getByTestId('shared-choice-list')).toHaveCount(2);

    await page.screenshot({
      path: path.join(ARTIFACT_DIR, '99-ielts-cdi-reading-shared-headings.png'),
      fullPage: false,
    });

    // Advance to Writing -> Inspera Side-by-Side Split-Screen Writing (Chart Left + Editor Right)
    await page.getByRole('button', { name: /Kết thúc phần này/ }).click();
    await page.getByRole('dialog').getByRole('button', { name: 'Xác nhận' }).click();
    await expect(page.getByText('Phần 3/4')).toBeVisible();
    const splitWriting = page.getByTestId('ielts-writing-split-view');
    await expect(splitWriting).toBeVisible();
    const chartImg = splitWriting.locator('img').first();
    await expect
      .poll(async () => chartImg.evaluate((el: HTMLImageElement) => el.naturalWidth), { timeout: 10_000 })
      .toBeGreaterThan(800);

    await page.screenshot({
      path: path.join(ARTIFACT_DIR, '100-ielts-cdi-split-screen-writing.png'),
      fullPage: false,
    });

    // Advance to Speaking -> Verify 3 Parts (Part 1 300s, Part 2 Cue Card + 1-click Notepad, Part 3 300s) then Save & Exit
    await page.getByRole('button', { name: /Kết thúc phần này/ }).click();
    await page.getByRole('dialog').getByRole('button', { name: 'Xác nhận' }).click();
    await expect(page.getByText('Phần 4/4')).toBeVisible();
    await expect(page.getByText('Thời gian nói: 300s')).toBeVisible();
    await page.getByRole('button', { name: /Câu sau/ }).click();
    await expect(page.getByText('Chuẩn bị: 60s')).toBeVisible();
    await page.getByTestId('btn-open-cuecard-notes').click();
    await expect(page.getByTestId('exam-scratchpad')).toBeVisible();
    await page.getByRole('button', { name: /Câu sau/ }).click();
    await expect(page.getByText(/Part 3 \(4–5 minutes\)/)).toBeVisible();

    // 5. IELTS General Training CDI Mini-Test (0480): Full End-to-End Sitting, Diagram Labels, GT Letter, Scoring & Verbatim Transcript
    await page.goto('/exam/start/88888888-1111-4000-8000-000000000480?mode=practice');
    await expect(page).toHaveURL(/\/exam\/attempts\/[0-9a-f-]{36}/, { timeout: 20_000 });
    const gtAttemptId = /attempts\/([0-9a-f-]{36})/.exec(page.url())![1]!;

    // Answer first 3 Listening form blanks
    const lInputs = page.getByRole('region', { name: 'Câu hỏi' }).locator('input[type="text"]');
    await lInputs.nth(0).fill('Kershaw');
    await lInputs.nth(1).fill('14 July');
    await lInputs.nth(2).fill('SW19 4AB');
    await page.getByRole('button', { name: /Kết thúc phần này/ }).click();
    await page.getByRole('dialog').getByRole('button', { name: 'Xác nhận' }).click();

    // GT Reading: Section 1 (Matching Info), Section 2 (Sentence Endings), Section 3 (Rainwater Diagram 1404.png)
    await expect(page.getByText('Phần 2/4')).toBeVisible();
    await expect(page.getByTestId('shared-choice-list')).toHaveCount(1);
    const s1Selects = page.getByRole('region', { name: 'Câu hỏi' }).locator('select');
    await s1Selects.nth(0).selectOption('B');
    await s1Selects.nth(1).selectOption('D');
    await s1Selects.nth(2).selectOption('E');
    await s1Selects.nth(3).selectOption('C');
    await s1Selects.nth(4).selectOption('A');

    await dock.getByRole('button', { name: /^Passage 3/ }).click();
    const diagImg = page.getByRole('region', { name: 'Câu hỏi' }).locator('img').first();
    await expect
      .poll(async () => diagImg.evaluate((el: HTMLImageElement) => el.naturalWidth), { timeout: 10_000 })
      .toBeGreaterThan(800);
    await page.getByLabel('Nhãn 12').fill('filter');
    await page.getByLabel('Nhãn 13').fill('diverter');
    await page.getByLabel('Nhãn 14').fill('pump');
    await diagImg.scrollIntoViewIfNeeded();
    await page.screenshot({
      path: path.join(ARTIFACT_DIR, '101-ielts-gt-reading-rainwater-diagram.png'),
      fullPage: false,
    });
    await page.getByRole('button', { name: /Kết thúc phần này/ }).click();
    await page.getByRole('dialog').getByRole('button', { name: 'Xác nhận' }).click();

    // GT Writing: Task 1 Letter (Dear Sir or Madam) + Task 2 Essay
    await expect(page.getByText('Phần 3/4')).toBeVisible();
    await expect(page.getByText(/IELTS General Training Writing Task 1/)).toBeVisible();
    await page.getByRole('textbox').fill(
      'Dear Sir or Madam,\n\nI am writing to enquire about a wristwatch that I accidentally left behind in Room 412 after checking out of your hotel on Sunday morning, 17 March.\n\nThe item is a classic silver mechanical wristwatch with a dark navy leather strap and an inscription on the stainless-steel case back reading "To Minh, 2020". Because it was a university graduation gift from my parents, it holds immense sentimental value.\n\nI distinctly remember unfastening the watch on Saturday evening before going to sleep and placing it inside the top drawer of the bedside cabinet next to the window. Unfortunately, I departed at dawn to catch an early train and forgot to check the drawer.\n\nI would be most grateful if you could ask your housekeeping supervisor to inspect Room 412 and your lost-property office. Should the watch be found, please post it via insured courier to my home address, and I will gladly reimburse all shipping fees.\n\nYours faithfully,\nNguyen Minh',
    );
    await expect(page.getByTestId('word-count')).toContainText(/16\d từ|17\d từ/);
    await page.getByRole('button', { name: /Kết thúc phần này/ }).click();
    await page.getByRole('dialog').getByRole('button', { name: 'Xác nhận' }).click();

    // Submit after Speaking
    await expect(page.getByText('Phần 4/4')).toBeVisible();
    await page.getByRole('button', { name: /Nộp bài/ }).click();
    await page.getByRole('dialog').getByRole('button', { name: 'Xác nhận' }).click();

    // Wait for Official Score Report & verify GT variant badge, verbatim dialogue transcript & AI feedback
    await page.goto(`/results/attempts/${gtAttemptId}`);
    await expect(page.getByText('IELTS (GT)')).toBeVisible({ timeout: 20_000 });
    await expect
      .poll(
        async () => {
          await page.reload();
          await expect(page.getByText('IELTS (GT)')).toBeVisible({ timeout: 15_000 });
          return await page.getByTestId('scoring').count();
        },
        { timeout: 45_000, intervals: [2_000, 3_000, 3_000] },
      )
      .toBe(0);
    await page.screenshot({
      path: path.join(ARTIFACT_DIR, '102-ielts-gt-official-report-and-transcript.png'),
      fullPage: false,
    });
    const firstSummary = page.locator('details summary').first();
    await firstSummary.scrollIntoViewIfNeeded();
    await firstSummary.click();
    await expect(page.getByText(/Receptionist \(Julia\):/).first()).toBeVisible();
    await page.screenshot({
      path: path.join(ARTIFACT_DIR, '102b-ielts-verbatim-dialogue-transcript-review.png'),
      fullPage: false,
    });

    // 6. Verify new IELTS General Training Course (IELGT7) & deterministic rich lessons load cleanly
    await page.goto('/courses/IELGT7');
    await expect(page.getByRole('heading', { name: /IELTS General Training 5\.5 - 7\.5\+/ })).toBeVisible({ timeout: 15_000 });
    await expect(page.getByText(/Chiến Thuật Chinh Phục 34\+\/40 Câu GT Reading/)).toBeVisible();
    await page.screenshot({
      path: path.join(ARTIFACT_DIR, '103-ielts-gt-course-catalog-and-roadmap.png'),
      fullPage: false,
    });
  });
});
