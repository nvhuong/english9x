import path from 'node:path';
import { test, expect } from '../fixtures';

const ARTIFACT_DIR = 'C:/Users/admin/.gemini/antigravity/brain/5e7f9e1a-d7d9-494c-b476-f2760eb3210e';

test.describe('4-Certificate Commercial Excellence — TOEFL iBT, VSTEP, Aptis ESOL (General + Advanced) & TOEIC S&W', () => {
  test.use({
    viewport: { width: 1440, height: 920 },
    deviceScaleFactor: 2,
  });

  test('verifies clean halls, Aptis 2x2 General+Advanced matrix, 4 score calculators, dedicated practice MP3s, anti-spoiler TOEFL, split writing, media isolation, official timers & verbatim transcripts', async ({
    page,
  }) => {
    test.setTimeout(420_000);

    const confirmSectionAdvance = async () => {
      await page.getByRole('button', { name: /Kết thúc phần này/ }).click();
      await page.getByRole('dialog').getByRole('button', { name: 'Xác nhận' }).click();
    };

    // 1. Login via real demo learner button (hocvien@english9x.vn — active courses + AI package)
    await page.goto('/login');
    await page.getByTestId('demo-login-learner').click();
    await expect(page).not.toHaveURL(/\/login$/, { timeout: 20_000 });

    // 2. Verify all 4 legacy 5–10Q placeholder exams (0002, 0004, 0005, 0006) are ARCHIVED and halls are 100% clean
    for (const [examCode, expectedCount, retiredId] of [
      ['TOEIC_SW', 2, '88888888-1111-4000-8000-000000000002'],
      ['TOEFL', 2, '88888888-1111-4000-8000-000000000004'],
      ['VSTEP', 2, '88888888-1111-4000-8000-000000000005'],
      ['APTIS', 4, '88888888-1111-4000-8000-000000000006'],
    ] as const) {
      await page.goto(`/mock-exams?exam=${examCode}`);
      const cards = page.getByTestId(`mock-exam-card-${examCode}`);
      await expect(cards).toHaveCount(expectedCount, { timeout: 15_000 });
      await expect(page.locator(`[data-version-id="${retiredId}"]`)).toHaveCount(0);
    }

    // Verify TOEFL Mini-Test #01 title typo fixed ("23 Câu Chuẩn Tỷ Lệ", not "22 Câu")
    await page.goto('/mock-exams?exam=TOEFL');
    await expect(page.getByText(/23 Câu Chuẩn Tỷ Lệ/)).toBeVisible();

    // 3. Aptis ESOL General (A1–C) + Advanced (B1–C2) 2x2 Matrix & Track Switcher
    await page.goto('/mock-exams?exam=APTIS');
    const aptisCards = page.getByTestId('mock-exam-card-APTIS');
    await expect(aptisCards).toHaveCount(4);
    await expect(page.getByTestId('aptis-variant-switcher')).toBeVisible();

    await page.getByTestId('aptis-variant-GENERAL').click();
    await expect(aptisCards).toHaveCount(2);
    await expect(page.getByText('🇬🇧 Aptis General (A1–C)').first()).toBeVisible();

    await page.getByTestId('aptis-variant-ADVANCED').click();
    await expect(aptisCards).toHaveCount(2);
    await expect(page.getByText('🏅 Aptis Advanced (B1–C2)').first()).toBeVisible();

    await page.getByTestId('aptis-variant-ALL').click();
    await expect(aptisCards).toHaveCount(4);

    await page.getByTestId('exam-format-FULL_200').click();
    await expect(aptisCards).toHaveCount(2);
    await page.getByTestId('exam-format-MINI_50').click();
    await expect(aptisCards).toHaveCount(2);
    await page.getByTestId('exam-format-ALL').click();
    await expect(aptisCards).toHaveCount(4);

    await page.screenshot({
      path: path.join(ARTIFACT_DIR, '104-aptis-hall-general-advanced-2x2-matrix.png'),
      fullPage: false,
    });

    // 4. Verify all 4 new Official Interactive Score Calculators + Dedicated Practice Bank MP3s
    await page.goto('/practice?exam=TOEFL&type=TOEFL_L_PROCESS_ORDERING');
    await page.getByTestId('score-calculator-btn-TOEFL').click();
    await expect(page.getByTestId('score-calculator-panel-TOEFL')).toBeVisible();
    await expect(page.getByTestId('calc-toefl-total')).toContainText('/ 120');
    // Verify dedicated Roman Buon Fresco / Mycelium audio (>50s spoken track, not merged)
    await expect
      .poll(
        async () =>
          page
            .locator('audio')
            .first()
            .evaluate((el: HTMLAudioElement) => (Number.isFinite(el.duration) ? el.duration : 0)),
        { timeout: 15_000 },
      )
      .toBeGreaterThan(50);

    await page.goto('/practice?exam=APTIS&type=APTIS_L_SHORT_MONOLOGUE');
    await page.getByTestId('score-calculator-btn-APTIS').click();
    await expect(page.getByTestId('score-calculator-panel-APTIS')).toBeVisible();
    await expect(page.getByTestId('calc-aptis-total')).toContainText('/ 200');
    // Dedicated ~24s Oakwood Dental voicemail (replaced 70s 3-part merged 000011.mp3!)
    await expect
      .poll(
        async () =>
          page
            .locator('audio')
            .first()
            .evaluate((el: HTMLAudioElement) => (Number.isFinite(el.duration) ? el.duration : 0)),
        { timeout: 15_000 },
      )
      .toBeLessThan(35);

    await page.goto('/practice?exam=TOEIC_SW');
    await page.getByTestId('score-calculator-btn-TOEIC_SW').click();
    await expect(page.getByTestId('score-calculator-panel-TOEIC_SW')).toBeVisible();
    await expect(page.getByTestId('calc-toeic-sw-total')).toContainText('/ 400');

    await page.goto('/practice?exam=VSTEP&type=VSTEP_L_PART1_ANNOUNCEMENT');
    await page.getByTestId('score-calculator-btn-VSTEP').click();
    const vstepCalc = page.getByTestId('score-calculator-panel-VSTEP');
    await expect(vstepCalc).toBeVisible();
    await expect(page.getByTestId('calc-vstep-overall')).toContainText('/ 10.0');
    // Dedicated ~30s Library Laptops / Hue Platform 5 clip (replaced 64s 3-part merged 000010.mp3!)
    await expect
      .poll(
        async () =>
          page
            .locator('audio')
            .first()
            .evaluate((el: HTMLAudioElement) => (Number.isFinite(el.duration) ? el.duration : 0)),
        { timeout: 15_000 },
      )
      .toBeLessThan(40);
    await vstepCalc.scrollIntoViewIfNeeded();
    await page.screenshot({
      path: path.join(ARTIFACT_DIR, '105-vstep-moet-score-calculator-and-toolkit.png'),
      fullPage: false,
    });

    // 5. TOEFL iBT Full Test (0500) in Strict Mode: Integrated Speaking & Writing Anti-Spoiler Lock + Split Writing
    await page.goto('/exam/start/88888888-1111-4000-8000-000000000500');
    await expect(page.getByTestId('virtual-exam-room')).toBeVisible({ timeout: 20_000 });
    await confirmSectionAdvance(); // Reading -> Listening
    await confirmSectionAdvance(); // Listening -> Speaking

    // Speaking Task 1 -> Task 2 (Campus Announcement visible, spoken dialogue spoiler 100% hidden!)
    await page.getByRole('button', { name: /Câu sau/ }).click();
    await expect(page.getByText(/Campus Transportation Policy Update/)).toBeVisible();
    await expect(page.getByText(/shuttle buses|four hundred dollars|\$400/i)).toHaveCount(0);

    // Task 2 -> Task 3 -> Task 4 (Lecture-only task shows ETS listening prompt & hides lecture outline!)
    await page.getByRole('button', { name: /Câu sau/ }).click();
    await page.getByRole('button', { name: /Câu sau/ }).click();
    await expect(page.getByText(/ETS® TOEFL iBT® Task 4 — Hãy lắng nghe bài giảng học thuật/)).toBeVisible();
    await expect(page.getByText(/moss campion|anthocyanin/i)).toHaveCount(0);

    // Advance Speaking -> Writing Task 1 (Integrated Reading + Counter-Lecture 1559.mp3)
    await confirmSectionAdvance();
    const toeflSplit = page.getByTestId('writing-split-view');
    await expect(toeflSplit).toBeVisible();
    await expect(toeflSplit).toHaveAttribute('data-exam-writing', 'TOEFL');
    await expect(page.getByText(/ẩn nội dung bài nghe chuẩn phòng thi ETS/)).toBeVisible();
    await expect(page.getByText('Lecture Counter-Points')).toHaveCount(0);
    await page.getByRole('textbox').fill(
      'The paleontology lecture challenges all three claims in the reading passage by demonstrating that polar Cretaceous dinosaurs were warm-blooded endotherms capable of surviving four months of freezing winter darkness.',
    );

    await page.screenshot({
      path: path.join(ARTIFACT_DIR, '106-toefl-strict-integrated-writing-anti-spoiler.png'),
      fullPage: false,
    });

    // Also verify Task 2 Academic Discussion renders Professor + Student posts side-by-side
    await page.getByRole('button', { name: /Câu sau/ }).click();
    await expect(page.getByText(/Professor Lin \(Cultural Economics\)/)).toBeVisible();

    // 6. VSTEP Full Test (0600): 4-Skill Stepper, Side-by-Side Split Writing & Realistic 15s/180s Part 1 Speaking Timer
    await page.goto('/exam/start/88888888-1111-4000-8000-000000000600?mode=practice');
    await expect(page.getByTestId('vstep-skill-stepper')).toBeVisible({ timeout: 20_000 });
    await confirmSectionAdvance(); // Listening -> Reading
    await confirmSectionAdvance(); // Reading -> Writing
    const vstepSplit = page.getByTestId('writing-split-view');
    await expect(vstepSplit).toBeVisible();
    await expect(vstepSplit).toHaveAttribute('data-exam-writing', 'VSTEP');
    await page.getByRole('textbox').fill(
      'Dear Alex,\n\nIt is wonderful to hear that you are coming to Vietnam this summer! Regarding weather, July is warm with brief afternoon showers, so light cotton shirts are ideal. You should definitely explore Hoi An by bicycle and taste fresh Cao Lau noodles by the river.\n\nWarmly,\nMinh',
    );
    await page.screenshot({
      path: path.join(ARTIFACT_DIR, '107-vstep-split-writing-and-4skill-stepper.png'),
      fullPage: false,
    });
    await confirmSectionAdvance(); // Writing -> Speaking
    await expect(page.getByText('Chuẩn bị: 15s')).toBeVisible();
    await expect(page.getByText('Thời gian nói: 180s')).toBeVisible();

    // 7. British Council Aptis ESOL Advanced Mini-Test #01 (0780): Full End-to-End C1–C2 Sitting, Score Report & Verbatim Transcript
    await page.goto('/exam/start/88888888-1111-4000-8000-000000000780?mode=practice');
    await expect(page).toHaveURL(/\/exam\/attempts\/[0-9a-f-]{36}/, { timeout: 20_000 });
    const aptisAdvAttemptId = /attempts\/([0-9a-f-]{36})/.exec(page.url())![1]!;

    // Reading: answer Q1–Q3 C1 inversion/subjunctive radios & verify shared choice box renders cleanly
    const rRadios = page.getByRole('region', { name: 'Câu hỏi' }).getByRole('radio');
    await rRadios.nth(0).click(); // Q1 'A' ('did the board grasp')
    await rRadios.nth(3).click(); // Q2 'A' ('would have remained')
    await rRadios.nth(6).click(); // Q3 'A' ('in that')
    await confirmSectionAdvance();

    // Listening: ~3.1 min (184s) spoken C1–C2 Algorithmic Hiring & Heritage Power-Station Debate track (1756.mp3)
    const advAudio = page.locator('audio').first();
    await expect
      .poll(
        async () =>
          advAudio.evaluate((el: HTMLAudioElement) => (Number.isFinite(el.duration) ? el.duration : 0)),
        { timeout: 15_000 },
      )
      .toBeGreaterThan(150);
    await expect(page.getByTestId('shared-choice-list').first()).toBeVisible();
    const lSelects = page.getByRole('region', { name: 'Câu hỏi' }).locator('select');
    await lSelects.nth(0).selectOption('A');
    await lSelects.nth(1).selectOption('B');
    await lSelects.nth(2).selectOption('C');
    await lSelects.nth(3).selectOption('D');

    await page.screenshot({
      path: path.join(ARTIFACT_DIR, '108-aptis-advanced-c1c2-listening-and-segmented-dock.png'),
      fullPage: false,
    });
    await confirmSectionAdvance();

    // Writing: C1–C2 Dual-Register Postgraduate Policy Representation in Split-Screen View
    const aptisSplit = page.getByTestId('writing-split-view');
    await expect(aptisSplit).toBeVisible();
    await expect(aptisSplit).toHaveAttribute('data-exam-writing', 'APTIS');
    await page.getByRole('textbox').fill(
      'Hi Sam,\nDid you see the Research Council circular? Scrapping conference travel grants and closing our lab study rooms at 7 p.m. right before thesis submission is outrageous! I am writing to the Dean to propose smart-card access after 7 p.m.—hope you will co-sign.\nCheers,\nMinh\n\nDear Dean Matthews,\nI am writing on behalf of engineering doctoral candidates regarding yesterday’s circular on conference funding and evening workspace hours. Eliminating external conference grants curtails early-career researchers’ international collaboration, while closing shared study rooms at 7:00 p.m. interrupts overnight computational experiments. As a cost-neutral alternative, might the Council preserve competitive grants for accepted oral presenters and rely on encrypted student-ID turnstiles in a single consolidated wing after 7:00 p.m. to achieve security savings without harming research output?\nYours sincerely,\nMinh Nguyen',
    );
    await confirmSectionAdvance();

    // Speaking: 60s Prep / 120s Continuous C1–C2 Poster Presentation -> Submit
    await expect(page.getByText('Chuẩn bị: 60s')).toBeVisible();
    await expect(page.getByText('Thời gian nói: 120s')).toBeVisible();
    await page.getByRole('button', { name: /Nộp bài/ }).click();
    await page.getByRole('dialog').getByRole('button', { name: 'Xác nhận' }).click();

    await page.goto(`/results/attempts/${aptisAdvAttemptId}`);
    await expect(page.getByText('APTIS (ADVANCED)')).toBeVisible({ timeout: 20_000 });
    await expect
      .poll(
        async () => {
          await page.reload();
          await expect(page.getByText('APTIS (ADVANCED)')).toBeVisible({ timeout: 15_000 });
          return await page.getByTestId('scoring').count();
        },
        { timeout: 45_000, intervals: [2_000, 3_000, 3_000] },
      )
      .toBe(0);
    await expect(page.locator('[data-testid="skill-score"][data-skill="READING"]')).toHaveAttribute('data-label', 'OFFICIAL');
    await expect(page.locator('[data-testid="skill-score"][data-skill="LISTENING"]')).toHaveAttribute('data-label', 'OFFICIAL');

    // Expand Listening verbatim transcript and verify multi-turn speaker labels
    const summaries = page.locator('details summary');
    const summaryCount = await summaries.count();
    for (let i = 0; i < summaryCount; i++) {
      const txt = await summaries.nth(i).textContent();
      if (txt && /transcript|lời thoại/i.test(txt)) {
        await summaries.nth(i).scrollIntoViewIfNeeded();
        await summaries.nth(i).click();
        break;
      }
    }
    await expect(page.getByText(/Speaker A \(HR Director\):/).first()).toBeVisible();
    await page.screenshot({
      path: path.join(ARTIFACT_DIR, '109-aptis-advanced-official-report-and-verbatim-transcript.png'),
      fullPage: false,
    });

    // 8. TOEIC_SW: Mini-Test (0350) Media Isolation + Full Test (0300) Official 3s/15s Telephone Timers & Split Email Writing
    await page.goto('/exam/start/88888888-1111-4000-8000-000000000350?mode=practice');
    await expect(page.getByTestId('virtual-exam-room')).toBeVisible({ timeout: 20_000 });
    // Task 1 (Schedule): HAS 1600px FinTech Schedule PNG + >30s Caller Audio + 30s/30s Timer
    await expect(page.getByRole('region', { name: 'Câu hỏi' }).locator('img')).toHaveCount(1);
    await expect(page.locator('audio')).toBeVisible();
    await expect(page.getByText('Chuẩn bị: 30s')).toBeVisible();

    // Task 2 (Read Aloud): ZERO leaked FinTech schedule image and caller audio bar is hidden!
    await page.getByRole('button', { name: /Câu sau/ }).click();
    await expect(page.getByText(/Corporate Shuttle Update Announcement/)).toBeVisible();
    await expect(page.getByRole('region', { name: 'Câu hỏi' }).locator('img')).toHaveCount(0);
    await expect(page.locator('audio')).not.toBeVisible();

    // Task 4 (Express Opinion): ZERO leaked image and caller audio bar is hidden!
    await page.getByRole('button', { name: /Câu sau/ }).click(); // Task 3 Airport Picture
    await expect(page.getByRole('region', { name: 'Câu hỏi' }).locator('img')).toHaveCount(1);
    await page.getByRole('button', { name: /Câu sau/ }).click(); // Task 4 Opinion
    await expect(page.getByRole('region', { name: 'Câu hỏi' }).locator('img')).toHaveCount(0);
    await expect(page.locator('audio')).not.toBeVisible();

    // Also verify TOEIC_SW Full Test (0300) Q5 official 3s prep / 15s response timer & Split-Screen Email Response
    await page.goto('/exam/start/88888888-1111-4000-8000-000000000300?mode=practice');
    await expect(page.getByTestId('virtual-exam-room')).toBeVisible({ timeout: 20_000 });
    const swDock = page.getByTestId('exam-bottom-dock');
    await swDock.getByRole('button', { name: /Câu 5\b/ }).click();
    await expect(page.getByText('Chuẩn bị: 3s')).toBeVisible();
    await expect(page.getByText('Thời gian nói: 15s')).toBeVisible();
    await page.screenshot({
      path: path.join(ARTIFACT_DIR, '110-toeic-sw-media-isolation-and-official-timers.png'),
      fullPage: false,
    });

    // 9. Verify upgraded 8-block interactive Strategy Lesson (TOEFL Writing 0206 inside course TFL100)
    const coursesRes = await page.request.get('/api/catalog/courses');
    const courses = (await coursesRes.json()) as Array<{ id: string; code: string }>;
    const tflCourse = courses.find((c) => c.code === 'TFL100')!;
    await page.goto(`/learn/courses/${tflCourse.id}`);
    await page.getByRole('link', { name: /Bài 5: Đối Chiếu Integrated Writing/ }).click();
    await expect(
      page.getByRole('heading', { name: /Ma Trận Đối Xứng 3 Cặp Luận Điểm Trong TOEFL Integrated Writing/ }),
    ).toBeVisible({ timeout: 15_000 });
    await expect(page.locator('audio').first()).toBeAttached();
    await expect(page.locator('table').first()).toBeVisible();
    await page.screenshot({
      path: path.join(ARTIFACT_DIR, '111-rich-interactive-strategy-lesson-toefl-writing.png'),
      fullPage: false,
    });
  });
});
