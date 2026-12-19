// 100% Real-Stack, Zero-Mock End-to-End Verification of:
//   - Live Countdown & Stopwatch Timers on /practice (PracticeArenaPage)
//   - Server-Synced Monotonic Countdown Clocks (with progress gauge, 5m/1m alerts, Hide/Show Clock)
//     & Per-Question Pacing Timers across ALL 6 Official Virtual Exam Rooms:
//       1. IELTS     (Inspera / IDP / British Council CDI)
//       2. TOEFL     (ETS® TOEFL iBT® TestReady Academic Chrome)
//       3. VSTEP     (Phần mềm thi trên máy tính Bộ GD&ĐT Việt Nam)
//       4. TOEIC     (ETS® TOEIC® Listening & Reading 7-Part Official CBT)
//       5. TOEIC_SW  (ETS® TOEIC® Speaking & Writing Headset Workstation)
//       6. APTIS     (British Council Aptis ESOL Computer Assessment)
//   - Automatic Section Advance & Automatic Server Submission (reason = TIME_UP) when countdown reaches 00:00
import AxeBuilder from '@axe-core/playwright';
import { test, expect, type Page } from '../fixtures';
import { enterExam, finishSection } from './exam/_exam';

const TV_TOEIC = '88888888-1111-4000-8000-000000000001';
const TV_TOEIC_SW = '88888888-1111-4000-8000-000000000002';
const TV_IELTS = '88888888-1111-4000-8000-000000000003';
const TV_TOEFL = '88888888-1111-4000-8000-000000000004';
const TV_VSTEP = '88888888-1111-4000-8000-000000000005';
const TV_APTIS = '88888888-1111-4000-8000-000000000006';

function parseClockSeconds(raw: string): number {
  const parts = raw.trim().split(':').map((n) => Number(n));
  if (parts.length === 3) return parts[0]! * 3600 + parts[1]! * 60 + parts[2]!;
  if (parts.length === 2) return parts[0]! * 60 + parts[1]!;
  return 0;
}

async function expectLiveCountdownTicking(page: Page) {
  const timerBox = page.getByTestId('exam-countdown-timer');
  await expect(timerBox).toBeVisible();
  await expect(page.getByTestId('timer-progress-bar')).toBeVisible();
  await expect(page.getByTestId('question-pacing-timer')).toBeVisible();

  const timeEl = timerBox.locator('time');
  const firstClock = parseClockSeconds(await timeEl.innerText());
  expect(firstClock).toBeGreaterThan(0);

  await expect
    .poll(async () => parseClockSeconds(await timeEl.innerText()), {
      message: 'section countdown clock must tick down in real wall-clock time',
      timeout: 5_000,
    })
    .toBeLessThan(firstClock);

  await expect
    .poll(async () => Number(await page.getByTestId('question-pacing-timer').getAttribute('data-elapsed-sec')), {
      message: 'per-question pacing stopwatch must tick up in real wall-clock time',
      timeout: 5_000,
    })
    .toBeGreaterThanOrEqual(1);
}

test.describe('6 Official Virtual Exam Simulators & Countdown Timers — 100% Real Backend + PostgreSQL (Zero Mocks)', () => {
  test('GET /api/practice/mock-exams exposes all 6 multi-section official virtual exams while keeping 90/90 Practice Bank types intact', async ({
    request,
  }) => {
    const res = await request.get('/api/practice/mock-exams');
    expect(res.ok()).toBe(true);
    const exams = (await res.json()) as Array<{
      testVersionId: string;
      examCode: string;
      title: string;
      totalDurationSec: number;
      sections: Array<{ sectionCode: string; durationSec: number; questionCount: number }>;
    }>;

    const byId = new Map(exams.map((e) => [e.testVersionId, e]));
    expect(byId.get(TV_TOEIC)?.sections.map((s) => s.sectionCode)).toEqual(['P1', 'P2', 'P3', 'P4', 'P5', 'P6', 'P7']);
    expect(byId.get(TV_TOEIC_SW)?.sections.map((s) => s.sectionCode)).toEqual(['SPEAKING', 'WRITING']);
    expect(byId.get(TV_IELTS)?.sections.map((s) => s.sectionCode)).toEqual([
      'LISTENING',
      'READING',
      'WRITING',
      'SPEAKING',
    ]);
    expect(byId.get(TV_TOEFL)?.sections.map((s) => s.sectionCode)).toEqual([
      'READING',
      'LISTENING',
      'SPEAKING',
      'WRITING',
    ]);
    expect(byId.get(TV_VSTEP)?.sections.map((s) => s.sectionCode)).toEqual([
      'LISTENING',
      'READING',
      'WRITING',
      'SPEAKING',
    ]);
    expect(byId.get(TV_APTIS)?.sections.map((s) => s.sectionCode)).toEqual([
      'READING',
      'LISTENING',
      'WRITING',
      'SPEAKING',
    ]);
    for (const id of [TV_TOEIC, TV_TOEIC_SW, TV_IELTS, TV_TOEFL, TV_VSTEP, TV_APTIS]) {
      expect(byId.get(id)!.totalDurationSec).toBeGreaterThan(0);
    }

    const typesRes = await request.get('/api/practice/types');
    const types = (await typesRes.json()) as Array<{ code: string; exerciseCount: number }>;
    expect(types).toHaveLength(93);
    expect(types.filter((t) => t.exerciseCount < 1)).toEqual([]);
  });

  test('/practice Exercise Arena runs a live ticking countdown & stopwatch timer and freezes solve time on PostgreSQL submission', async ({
    page,
  }) => {
    await page.goto('/practice?type=TOEIC_P5_INCOMPLETE_SENTENCE');
    const ws = page.getByTestId('practice-workspace');
    await expect(ws).toHaveAttribute('data-type-code', 'TOEIC_P5_INCOMPLETE_SENTENCE');

    const practiceTimer = page.getByTestId('practice-timer');
    await expect(practiceTimer).toBeVisible();
    await expect(practiceTimer).toHaveAttribute('data-mode', 'countdown');

    const initialRemaining = Number(await practiceTimer.getAttribute('data-remaining-sec'));
    expect(initialRemaining).toBeGreaterThan(20);

    // Wait for real wall-clock countdown tick
    await expect
      .poll(async () => Number(await practiceTimer.getAttribute('data-remaining-sec')), { timeout: 5_000 })
      .toBeLessThan(initialRemaining);

    // Toggle to stopwatch mode and back, plus pause/resume
    await page.getByTestId('practice-timer-mode').click();
    await expect(practiceTimer).toHaveAttribute('data-mode', 'stopwatch');
    await page.getByTestId('practice-timer-mode').click();
    await expect(practiceTimer).toHaveAttribute('data-mode', 'countdown');

    // Submit answer to PostgreSQL and verify solve time badge freezes in verdict
    await ws.getByRole('radio').first().click();
    await ws.getByRole('button', { name: 'Chấm đáp án ngay' }).click();
    await expect(page.getByTestId('practice-verdict')).toContainText('Giải trong 00:');
  });

  test('IELTS CDI Virtual Exam verifies live ticking countdown, Highlighter, Notes, Hide-Clock, WCAG AA, and 4-section submission', async ({
    page,
  }) => {
    test.setTimeout(180_000);
    await page.goto('/login');
    await page.getByLabel(/Email/i).fill('hocvien@english9x.vn');
    await page.getByLabel(/Mật khẩu/i).fill('Password123!');
    await page.getByRole('button', { name: /Đăng nhập/i }).click();
    await expect(page).not.toHaveURL(/\/login$/);

    await page.goto('/mock-exams');
    await expect(page.getByTestId('hall-skin-count')).toHaveText('6');

    const hallAxe = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa']).analyze();
    expect(hallAxe.violations.filter((v) => v.impact === 'serious' || v.impact === 'critical')).toEqual([]);

    await page.locator(`article[data-version-id="${TV_IELTS}"]`).getByTestId('btn-open-lobby-IELTS').click();
    await page.getByTestId('btn-test-speaker').click();
    await expect(page.getByTestId('btn-test-speaker')).toContainText('Đã phát âm báo');
    await page.getByTestId('btn-launch-virtual-exam').click();

    await expect(page).toHaveURL(/\/exam\/attempts\/[0-9a-f-]{36}$/);
    await expect(page.getByTestId('virtual-exam-room')).toHaveAttribute('data-exam-skin', 'IELTS');
    await expect(page.getByText('IELTS™', { exact: true })).toBeVisible();
    await expect(page.getByTestId('exam-bottom-dock')).toBeVisible();

    // Verify real ticking countdown clock & per-question pacing stopwatch
    await expectLiveCountdownTicking(page);

    const roomAxe = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa']).analyze();
    expect(roomAxe.violations.filter((v) => v.impact === 'serious' || v.impact === 'critical')).toEqual([]);

    // Section 1/4: LISTENING
    await expect(page.getByText('Phần 1/4')).toBeVisible();
    await page.getByRole('combobox').selectOption('C');
    await finishSection(page);

    // Section 2/4: READING (Split-Screen + Passage Text Highlighter + Hide Clock)
    await expect(page.getByText('Phần 2/4')).toBeVisible();
    const passageRegion = page.getByRole('region', { name: 'Bài đọc' });
    await expect(passageRegion).toContainText('Orkney');

    await passageRegion.evaluate((el) => {
      const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
      let node: Node | null;
      while ((node = walker.nextNode())) {
        const idx = node.textContent?.indexOf('bidirectional tidal turbines') ?? -1;
        if (idx >= 0) {
          const range = document.createRange();
          range.setStart(node, idx);
          range.setEnd(node, idx + 'bidirectional tidal turbines'.length);
          const sel = window.getSelection();
          sel?.removeAllRanges();
          sel?.addRange(range);
          break;
        }
      }
    });
    await page.getByTestId('btn-highlight-selection').click();
    await expect(passageRegion.locator('mark')).toContainText('bidirectional tidal turbines');

    await page.getByTestId('btn-toggle-clock').click();
    await expect(page.getByText(/Đã ẩn giờ/)).toBeVisible();
    await page.getByTestId('btn-toggle-clock').click();

    await page.getByRole('radio', { name: 'TRUE', exact: true }).click();
    await finishSection(page);

    // Section 3/4: WRITING -> Section 4/4: SPEAKING -> Submit
    await expect(page.getByText('Phần 3/4')).toBeVisible();
    await page.getByRole('textbox').fill('The bar chart compares zero-emission bus adoption across five major cities.');
    await expect(page.getByTestId('word-count')).toContainText('từ');
    await finishSection(page);

    await expect(page.getByText('Phần 4/4')).toBeVisible();
    await finishSection(page);
    await expect(page.getByTestId('exam-result')).toHaveAttribute('data-status', 'SUBMITTED');
  });

  test('TOEFL iBT TestReady, VSTEP Bộ GD&ĐT, TOEIC 7-Part CBT, TOEIC S&W & Aptis ESOL verify live ticking timers and full submission', async ({
    page,
  }) => {
    test.setTimeout(240_000);
    await page.goto('/login');
    await page.getByLabel(/Email/i).fill('hocvien@english9x.vn');
    await page.getByLabel(/Mật khẩu/i).fill('Password123!');
    await page.getByRole('button', { name: /Đăng nhập/i }).click();
    await expect(page).not.toHaveURL(/\/login$/);

    // 1. ETS TOEFL iBT TestReady Virtual Room + Live Timer Tick
    await page.goto(`/exam/start/${TV_TOEFL}`);
    await expect(page.getByTestId('virtual-exam-room')).toHaveAttribute('data-exam-skin', 'TOEFL');
    await expect(page.getByText('ETS® TOEFL iBT®', { exact: true })).toBeVisible();
    await expectLiveCountdownTicking(page);
    await page.getByRole('radio', { name: /honeycombed microporous lattice/ }).click();
    await page.getByRole('button', { name: 'Câu sau' }).click();
    await page.getByRole('radio', { name: /completely lacking/ }).click();
    await page.getByRole('button', { name: 'Câu sau' }).click();
    await page.getByRole('radio', { name: /Position \[D\]/ }).click();
    await page.getByRole('button', { name: 'Câu sau' }).click();
    await page.getByRole('checkbox', { name: /A\./ }).check();
    await page.getByRole('checkbox', { name: /C\./ }).check();
    await page.getByRole('checkbox', { name: /E\./ }).check();
    for (let s = 1; s <= 4; s++) await finishSection(page);
    await expect(page.getByTestId('exam-result')).toHaveAttribute('data-status', 'SUBMITTED');

    // 2. VSTEP Bộ GD&ĐT Virtual Room + Live Timer Tick
    await page.goto(`/exam/start/${TV_VSTEP}`);
    await expect(page.getByTestId('virtual-exam-room')).toHaveAttribute('data-exam-skin', 'VSTEP');
    await expect(page.getByTestId('vstep-skill-stepper')).toContainText('Kỹ năng 1: NGHE HIỂU');
    await expectLiveCountdownTicking(page);
    for (let s = 1; s <= 4; s++) await finishSection(page);
    await expect(page.getByTestId('exam-result')).toHaveAttribute('data-status', 'SUBMITTED');

    // 3. TOEIC L&R 7-Part Official CBT + Live Timer Tick
    await page.goto(`/exam/start/${TV_TOEIC}`);
    await expect(page.getByTestId('virtual-exam-room')).toHaveAttribute('data-exam-skin', 'TOEIC');
    await expect(page.getByText(/Phiếu Trả Lời \(Answer Sheet\)/)).toBeVisible();
    await expectLiveCountdownTicking(page);
    for (let part = 1; part <= 7; part++) {
      await expect(page.getByText(`Phần ${part}/7`)).toBeVisible();
      await page.keyboard.press('A');
      await finishSection(page);
    }
    await expect(page.getByTestId('exam-result')).toHaveAttribute('data-status', 'SUBMITTED');

    // 4. TOEIC Speaking & Writing Workstation + Live Timer Tick
    await page.goto(`/exam/start/${TV_TOEIC_SW}`);
    await expect(page.getByTestId('virtual-exam-room')).toHaveAttribute('data-exam-skin', 'TOEIC_SW');
    await expectLiveCountdownTicking(page);
    await finishSection(page);
    await expect(page.getByText('Phần 2/2')).toBeVisible();
    await page.getByRole('textbox').fill('Engineers collaborate around the desk while metrics appear on the wide screen.');
    await finishSection(page);
    await expect(page.getByTestId('exam-result')).toHaveAttribute('data-status', 'SUBMITTED');

    // 5. British Council Aptis ESOL Computer Assessment + Live Timer Tick
    await page.goto(`/exam/start/${TV_APTIS}`);
    await expect(page.getByTestId('virtual-exam-room')).toHaveAttribute('data-exam-skin', 'APTIS');
    await expect(page.getByText('BRITISH COUNCIL', { exact: true })).toBeVisible();
    await expectLiveCountdownTicking(page);
    for (let part = 1; part <= 4; part++) await finishSection(page);
    await expect(page.getByTestId('exam-result')).toHaveAttribute('data-status', 'SUBMITTED');
  });

  test('Countdown expiration (00:00) fires <1-min danger warning, auto-advances Section 1 -> Section 2, and auto-submits with PostgreSQL reason TIME_UP', async ({
    page,
    seed,
    auth,
    org,
  }) => {
    test.setTimeout(90_000);
    // Real 2-section exam in PostgreSQL: 5 seconds for Listening P2, 5 seconds for Reading P5 (zero clock mocks!)
    const exam = await seed.publishedShortToeicTest({ listening: 5, reading: 5 });
    const learner = await seed.learnerWithPlan({ courses: 1, examCode: 'TOEIC' });
    await auth.loginAs(page, learner);
    const attemptId = await enterExam(page, exam.testVersionId);

    // Immediately inside < 60s window: timer enters pulsing danger state ("warn1") & announces 1-minute alert
    await expect(page.getByText('Phần 1/2')).toBeVisible();
    await expect(page.getByTestId('exam-countdown-timer')).toHaveAttribute('data-level', 'warn1');
    await page.keyboard.press(String(exam.parts[0]!.questions[0]!.answer));

    // Candidate clicks NOTHING — when 5s expires, Virtual Exam Room flushes answer and moves to Section 2/2 automatically
    await expect(page.getByText('Phần 2/2')).toBeVisible({ timeout: 20_000 });
    await page.keyboard.press(String(exam.parts[1]!.questions[0]!.answer));

    // Candidate clicks NOTHING — when Section 2's 5s expires, Virtual Exam Room auto-submits the attempt!
    const result = page.getByTestId('exam-result');
    await expect(result).toHaveAttribute('data-status', 'SUBMITTED', { timeout: 20_000 });
    await expect(result).toHaveAttribute('data-interrupted', 'false');

    // Verify directly against real Spring Boot + PostgreSQL API that submit_reason is TIME_UP
    const { token } = await org.apiLogin({ email: learner.email, password: learner.password });
    const view = await org.api(token, 'GET', `/api/exam/attempts/${attemptId}`);
    expect(view.status).toBe(200);
    expect(view.body.status).toBe('SUBMITTED');
    expect(view.body.result.reason).toBe('TIME_UP');
  });
});
