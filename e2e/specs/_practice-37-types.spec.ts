// End-to-End verification (Zero Mocks) of all 6 English exam systems (TOEIC L&R, TOEIC S&W, IELTS, TOEFL iBT, VSTEP, Aptis ESOL),
// 90 official question types, 12 interaction kinds, 8 published courses, Home 6-Exam showcase, /practice Exercise Arena,
// and signed-in multi-exam Strategy Lesson practice against live PostgreSQL.
import AxeBuilder from '@axe-core/playwright';
import { test, expect } from '../fixtures';

const ALL_KINDS = [
  'MCQ_SINGLE',
  'MCQ_MULTI',
  'GAP_TYPED',
  'GAP_SELECT',
  'MATCHING',
  'TRUE_FALSE_NG',
  'YES_NO_NG',
  'LABEL_DIAGRAM',
  'SHORT_ANSWER',
  'ORDERING',
  'ESSAY',
  'SPEAKING_RESPONSE',
];

const EXPECTED_TYPES_PER_EXAM: Record<string, number> = {
  TOEIC: 16,
  TOEIC_SW: 8,
  IELTS: 27,
  TOEFL: 18,
  VSTEP: 12,
  APTIS: 12,
};

test.describe('6 Official Exam Systems & 90 Question Types — 100% Real Backend + PostgreSQL E2E', () => {
  test('PostgreSQL catalog exposes all 90 types across 6 exams and 12 interaction kinds with zero solution leaks', async ({
    request,
  }) => {
    const typesRes = await request.get('/api/practice/types');
    expect(typesRes.ok()).toBe(true);
    const types = (await typesRes.json()) as Array<{
      code: string;
      examCode: string;
      skill: string;
      interactionKind: string;
      exerciseCount: number;
    }>;

    expect(types).toHaveLength(93);
    for (const [examCode, expectedCount] of Object.entries(EXPECTED_TYPES_PER_EXAM)) {
      expect(
        types.filter((t) => t.examCode === examCode),
        `exam ${examCode} must have ${expectedCount} official question types`,
      ).toHaveLength(expectedCount);
    }

    const presentKinds = new Set(types.map((t) => t.interactionKind));
    for (const k of ALL_KINDS) {
      expect(presentKinds.has(k), `missing interaction kind ${k}`).toBe(true);
    }

    const emptyTypes = types.filter((t) => t.exerciseCount < 1).map((t) => t.code);
    expect(emptyTypes, 'every single one of the 90 question types must have seeded exercises in PostgreSQL').toEqual([]);

    const exRes = await request.get('/api/practice/exercises?limit=100');
    expect(exRes.ok()).toBe(true);
    const rawBody = await exRes.text();
    expect(rawBody).not.toContain('"answerKey"');
    expect(rawBody).not.toContain('"slots"');
    expect(rawBody).not.toContain('"sampleAnswer"');

    const bogus = await request.post('/api/practice/check', {
      data: { questionVersionId: '00000000-0000-4000-8000-999999999999', answer: 'A' },
    });
    expect(bogus.status()).toBe(404);
  });

  test('/courses catalog lists all 8 published courses and filters dynamically across all 6 exam systems', async ({
    page,
  }) => {
    await page.goto('/courses');
    for (const courseCode of ['TOE650', 'TOE850', 'TOESW1', 'IEL600', 'IEL700', 'TFL100', 'VSTB20', 'APT160']) {
      await expect(page.getByText(courseCode).first()).toBeVisible();
    }

    await page.getByRole('button', { name: /TOEFL iBT/ }).click();
    await expect(page.getByText('TFL100').first()).toBeVisible();

    await page.getByRole('button', { name: /VSTEP/ }).click();
    await expect(page.getByText('VSTB20').first()).toBeVisible();

    await page.getByRole('button', { name: /Aptis ESOL/ }).click();
    await expect(page.getByText('APT160').first()).toBeVisible();

    await page.getByRole('button', { name: /TOEIC S&W/ }).click();
    await expect(page.getByText('TOESW1').first()).toBeVisible();
  });

  test('Learner Home showcases all 6 exam tracks and grades LiveMiniQuiz via PostgreSQL', async ({ page }) => {
    const exercisesPromise = page.waitForResponse(
      (r) => r.url().includes('/api/practice/exercises') && r.request().method() === 'GET' && r.status() === 200,
    );
    await page.goto('/');
    await exercisesPromise;

    await expect(page.getByText('TOEFL iBT').first()).toBeVisible();
    await expect(page.getByText('VSTEP B1 – B2 – C1').first()).toBeVisible();
    await expect(page.getByText('Aptis ESOL').first()).toBeVisible();
    await expect(page.getByText('TOEIC Speaking & Writing').first()).toBeVisible();

    const quiz = page.getByTestId('live-mini-quiz');
    await expect(quiz).toBeVisible();

    const checkPromise = page.waitForResponse(
      (r) => r.url().includes('/api/practice/check') && r.request().method() === 'POST' && r.status() === 200,
    );
    await quiz.locator('button[type="button"]').first().click();
    const checkRes = await checkPromise;
    const checkJson = (await checkRes.json()) as { correct: boolean; correctAnswer: string };
    expect(typeof checkJson.correct).toBe('boolean');
    expect(checkJson.correctAnswer.length).toBeGreaterThan(0);
    await expect(quiz.getByRole('status')).toBeVisible();
  });

  test('/practice Exercise Arena scores exercises across all 6 exam systems (TOEIC, TOEIC_SW, IELTS, TOEFL, VSTEP, APTIS)', async ({
    page,
  }) => {
    await page.goto('/practice');
    await expect(page.getByTestId('stat-exam-count')).toHaveText('6');
    await expect(page.getByTestId('stat-type-count')).toHaveText('93');
    await expect(page.getByTestId('stat-kind-count')).toHaveText('12');

    // WCAG 2.1 A/AA check
    const lightAxe = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa']).analyze();
    expect(lightAxe.violations.filter((v) => v.impact === 'serious' || v.impact === 'critical')).toEqual([]);

    const ws = page.getByTestId('practice-workspace');

    // 1. [TOEIC L&R] Part 3 Conversation with Graphic (MCQ_SINGLE + S3 Graphic + Audio)
    await page.goto('/practice?type=TOEIC_P3_GRAPHIC');
    await expect(ws).toHaveAttribute('data-type-code', 'TOEIC_P3_GRAPHIC');
    const toeicGraphicLoaded = await ws.locator('img').evaluate((img: HTMLImageElement) =>
      img.complete && img.naturalWidth > 0
        ? true
        : new Promise<boolean>((resolve) => {
            img.onload = () => resolve(img.naturalWidth > 0);
            img.onerror = () => resolve(false);
          }),
    );
    expect(toeicGraphicLoaded).toBe(true);
    await ws.getByRole('radio', { name: /C\./ }).click();
    await ws.getByRole('button', { name: 'Chấm đáp án ngay' }).click();
    await expect(page.getByTestId('practice-verdict')).toContainText('Chính xác');
    await expect(page.getByTestId('practice-verdict')).toContainText('Transcript âm thanh');

    // 2. [TOEIC S&W] Writing Q1–5 Picture Sentence with Required Keywords (ESSAY + Photo + Keywords)
    await page.goto('/practice?type=TOEIC_SW_W_PICTURE_SENTENCE');
    await expect(ws).toHaveAttribute('data-type-code', 'TOEIC_SW_W_PICTURE_SENTENCE');
    await expect(ws).toContainText('present');
    await expect(ws).toContainText('while');
    await ws
      .getByRole('textbox')
      .fill('The team leader is presenting quarterly growth metrics on the large screen while her colleagues take notes.');
    await ws.getByRole('button', { name: 'Chấm đáp án ngay' }).click();
    await expect(page.getByTestId('practice-verdict')).toContainText('Đạt độ dài mục tiêu');
    await expect(page.getByTestId('practice-verdict')).toContainText('Bài mẫu tham khảo');

    // 3. [IELTS] Reading Summary Completion with Word Box (MATCHING)
    await page.goto('/practice?type=IELTS_R_SUMMARY_COMPLETION_FROM_LIST');
    await expect(ws).toHaveAttribute('data-type-code', 'IELTS_R_SUMMARY_COMPLETION_FROM_LIST');
    const ieltsSelects = ws.getByRole('combobox');
    await ieltsSelects.nth(0).selectOption('A');
    await ieltsSelects.nth(1).selectOption('B');
    await ieltsSelects.nth(2).selectOption('D');
    await ws.getByRole('button', { name: 'Chấm đáp án ngay' }).click();
    await expect(page.getByTestId('practice-verdict')).toContainText('Chính xác');

    // 4. [TOEFL iBT] Reading Prose Summary — Select 3 of 6 (MCQ_MULTI + Academic Stimulus)
    await page.goto('/practice?type=TOEFL_R_PROSE_SUMMARY');
    await expect(ws).toHaveAttribute('data-type-code', 'TOEFL_R_PROSE_SUMMARY');
    await expect(ws).toContainText('Deep-Sea Hydrothermal Vents');
    await ws.getByRole('checkbox', { name: /A\./ }).check();
    await ws.getByRole('checkbox', { name: /C\./ }).check();
    await ws.getByRole('checkbox', { name: /E\./ }).check();
    await ws.getByRole('button', { name: 'Chấm đáp án ngay' }).click();
    await expect(page.getByTestId('practice-verdict')).toContainText('Chính xác');

    // 5. [TOEFL iBT] Writing for an Academic Discussion (ESSAY + Professor & Student Forum Posts)
    await page.goto('/practice?type=TOEFL_W_ACADEMIC_DISCUSSION');
    await expect(ws).toHaveAttribute('data-type-code', 'TOEFL_W_ACADEMIC_DISCUSSION');
    await expect(ws).toContainText('Prof. Alvarez');
    await expect(ws).toContainText('Maya:');
    await expect(ws).toContainText('Devon:');
    await ws
      .getByRole('textbox')
      .fill(
        'While Devon highlights an important equity issue for early-shift workers, I agree with Maya that peak-hour congestion pricing significantly reduces urban gridlock when paired with dedicated express buses and low-income commuter rebates.',
      );
    await ws.getByRole('button', { name: 'Chấm đáp án ngay' }).click();
    await expect(page.getByTestId('practice-verdict')).toContainText('Bài mẫu tham khảo');

    // 6. [VSTEP B1–C1] Reading Sentence Insertion [A]–[D] (MCQ_SINGLE + Mekong Mangrove Passage)
    await page.goto('/practice?type=VSTEP_R_SENTENCE_INSERTION');
    await expect(ws).toHaveAttribute('data-type-code', 'VSTEP_R_SENTENCE_INSERTION');
    await expect(ws).toContainText('Mangrove Co-Management in the Mekong Delta');
    await ws.getByRole('radio', { name: /Position \[B\]/ }).click();
    await ws.getByRole('button', { name: 'Chấm đáp án ngay' }).click();
    await expect(page.getByTestId('practice-verdict')).toContainText('Chính xác');

    // 7. [VSTEP B1–C1] Speaking Part 2 — Solution Discussion (3 Options)
    await page.goto('/practice?type=VSTEP_S_PART2_SOLUTION');
    await expect(ws).toHaveAttribute('data-type-code', 'VSTEP_S_PART2_SOLUTION');
    await expect(ws).toContainText('Option 1:');
    await expect(ws).toContainText('Option 2:');
    await expect(ws).toContainText('Option 3:');
    await ws
      .locator('#speaking-self-draft')
      .fill(
        'Among the three summer choices, taking an intensive English and public-speaking course is the best option for my cousin because strong communication skills benefit university presentations far more than temporary part-time shifts.',
      );
    await ws.getByRole('button', { name: 'Chấm đáp án ngay' }).click();
    await expect(page.getByTestId('practice-verdict')).toContainText('Bài mẫu tham khảo');

    // 8. [Aptis ESOL] Reading Part 2 — Text Cohesion Sentence Ordering (ORDERING: A, B, C, D -> B, D, A, C)
    await page.goto('/practice?type=APTIS_R_TEXT_COHESION_ORDERING');
    await expect(ws).toHaveAttribute('data-type-code', 'APTIS_R_TEXT_COHESION_ORDERING');
    await ws.getByRole('button', { name: 'Đưa mục 1 xuống' }).click();
    await ws.getByRole('button', { name: 'Đưa mục 4 lên' }).click();
    await ws.getByRole('button', { name: 'Đưa mục 3 lên' }).click();
    await ws.getByRole('button', { name: 'Chấm đáp án ngay' }).click();
    await expect(page.getByTestId('practice-verdict')).toContainText('Chính xác');
    await expect(page.getByTestId('practice-verdict')).toContainText('B, D, A, C');
  });

  test('Signed-in learner completes embedded live DB exercises inside VSTEP & TOEFL Strategy Lessons', async ({
    page,
  }) => {
    await page.goto('/login');
    await page.getByLabel(/Email/i).fill('hocvien@english9x.vn');
    await page.getByLabel(/Mật khẩu/i).fill('Password123!');
    await page.getByRole('button', { name: /Đăng nhập/i }).click();
    await expect(page).not.toHaveURL(/\/login$/);

    // 1. VSTEP Course (VSTB20) Strategy Lesson
    await page.goto('/learn');
    await expect(page.getByRole('link', { name: /TOESW1/i })).toBeVisible();
    await expect(page.getByRole('link', { name: /TFL100/i })).toBeVisible();
    await expect(page.getByRole('link', { name: /APT160/i })).toBeVisible();
    await page.getByRole('link', { name: /VSTB20/i }).click();
    await page.getByRole('link', { name: /Thực chiến VSTEP Reading/i }).click();

    const vstepSections = page.getByRole('region', { name: 'Thử một câu' });
    await expect(vstepSections).toHaveCount(3);

    // Q1: Main Idea / Detail -> B
    await vstepSections.nth(0).getByRole('radio', { name: /Decomposing mangrove leaves/ }).click();
    await vstepSections.nth(0).getByRole('button', { name: 'Kiểm tra' }).click();
    await expect(vstepSections.nth(0).getByRole('status')).toContainText('Đúng');

    // Q2: Pronoun Reference ("they") -> A
    await vstepSections.nth(1).getByRole('radio', { name: /coastal households/ }).click();
    await vstepSections.nth(1).getByRole('button', { name: 'Kiểm tra' }).click();
    await expect(vstepSections.nth(1).getByRole('status')).toContainText('Đúng');

    // Q3: Sentence Insertion -> Position [B]
    await vstepSections.nth(2).getByRole('radio', { name: /Position \[B\]/ }).click();
    await vstepSections.nth(2).getByRole('button', { name: 'Kiểm tra' }).click();
    await expect(vstepSections.nth(2).getByRole('status')).toContainText('Đúng');

    // 2. TOEFL iBT Course (TFL100) Strategy Lesson — MCQ_SINGLE + MCQ_MULTI (3/6) + ORDERING
    await page.goto('/learn');
    await page.getByRole('link', { name: /TFL100/i }).click();
    await page.getByRole('link', { name: /Thực chiến TOEFL iBT Reading Prose Summary/i }).click();

    const toeflSections = page.getByRole('region', { name: 'Thử một câu' });
    await expect(toeflSections).toHaveCount(3);

    // Q2 inside TOEFL Lesson: Prose Summary (A, C, E)
    await toeflSections.nth(1).getByRole('checkbox', { name: /Before 1977/ }).check();
    await toeflSections.nth(1).getByRole('checkbox', { name: /Chemosynthetic bacteria/ }).check();
    await toeflSections.nth(1).getByRole('checkbox', { name: /Related deep-sea cold-seep/ }).check();
    await toeflSections.nth(1).getByRole('button', { name: 'Kiểm tra' }).click();
    await expect(toeflSections.nth(1).getByRole('status')).toContainText('Đúng');
  });
});
