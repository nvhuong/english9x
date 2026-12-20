import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Badge, Button, cn } from '../../../design';
import { EXAM_CATALOG_ORDER, examUiMeta } from '../../../features/exam/examMeta';

type ExamTrack = (typeof EXAM_CATALOG_ORDER)[number];

interface TrackConfig {
  buttonLabel: string;
  levels: number[];
  targets: number[];
  minStep: number;
  gapUnit: number;
  format: (v: number) => string;
  aiMetricLabel: string;
  focus: string[];
}

const TRACK_CONFIG: Record<ExamTrack, TrackConfig> = {
  TOEIC: {
    buttonLabel: '🎯 TOEIC L&R',
    levels: [350, 450, 550, 650, 750],
    targets: [550, 650, 750, 850, 900],
    minStep: 100,
    gapUnit: 100,
    format: (v) => `${v}+`,
    aiMetricLabel: 'Phiên Radar',
    focus: [
      'Tuần 1–3: Cày phản xạ Listening Part 1–4 (kể cả câu Graphic) + 12 chủ điểm ngữ pháp Part 5',
      'Tuần 4–6: Xử lý chèn câu Part 6/7, chuỗi tin nhắn Chat & đoạn đôi/đoạn ba dưới áp lực timer',
      'Giai đoạn nước rút: Full Test 200 câu chuẩn ETS + vá lỗ hổng tự động bằng Radar điểm yếu',
    ],
  },
  TOEIC_SW: {
    buttonLabel: '🎙️ TOEIC S&W',
    levels: [160, 200, 240, 280, 320],
    targets: [240, 280, 320, 360, 380],
    minStep: 40,
    gapUnit: 40,
    format: (v) => `${v}/400`,
    aiMetricLabel: 'Lượt AI chấm',
    focus: [
      'Giai đoạn 1: Chuẩn hoá ngữ điệu Read Aloud, miêu tả tranh Q3–4 & viết câu kèm 2 từ khoá bắt buộc',
      'Giai đoạn 2: Phản xạ trả lời lịch trình Q8–10 & viết Email doanh nghiệp Q6–7 chuẩn văn phong công sở',
      'Giai đoạn 3: Luyện Opinion Speaking 60s & Opinion Essay 300+ từ chấm AI không giới hạn lượt',
    ],
  },
  IELTS: {
    buttonLabel: '🎓 IELTS 4 Kỹ năng',
    levels: [4.5, 5.0, 5.5, 6.0, 6.5],
    targets: [6.0, 6.5, 7.0, 7.5, 8.0],
    minStep: 0.5,
    gapUnit: 0.5,
    format: (v) => v.toFixed(1),
    aiMetricLabel: 'Lượt AI chấm',
    focus: [
      'Giai đoạn 1: Làm chủ T/F/NG, Y/N/NG, Matching Headings, Flow-Chart Ordering & Summary Word Box',
      'Giai đoạn 2: Xây khung tư duy PEEL Writing Task 1 & 2 + Speaking Cue Card chấm AI 24/7',
      'Giai đoạn 3: Thi thử Full 4 kỹ năng chuẩn Cambridge & tinh chỉnh 4 tiêu chí band điểm',
    ],
  },
  TOEFL: {
    buttonLabel: '🌎 TOEFL iBT',
    levels: [55, 65, 75, 85, 95],
    targets: [80, 90, 100, 108, 115],
    minStep: 10,
    gapUnit: 10,
    format: (v) => `${v}/120`,
    aiMetricLabel: 'Bài Integrated AI',
    focus: [
      'Giai đoạn 1: Rèn học thuật Reading Prose Summary (chọn 3/6), Insert Text & Lecture Note-taking',
      'Giai đoạn 2: Luyện 3 bài Integrated Speaking (Campus + Concept + Lecture) chuẩn 45s–60s',
      'Giai đoạn 3: Thành thạo Integrated Writing & dạng mới Writing for an Academic Discussion',
    ],
  },
  VSTEP: {
    buttonLabel: '🇻🇳 VSTEP B1–C1',
    levels: [3.5, 4.0, 5.0, 6.0, 7.0],
    targets: [4.5, 6.0, 7.0, 8.5, 9.0],
    minStep: 0.5,
    gapUnit: 1.0,
    format: (v) => `${v.toFixed(1)} (${v >= 8.5 ? 'C1' : v >= 6.0 ? 'B2' : 'B1'})`,
    aiMetricLabel: 'Lượt AI chấm',
    focus: [
      'Giai đoạn 1: Nắm chắc Listening 3 Parts (Thông báo – Hội thoại – Bài giảng) & Reading 4 Passages',
      'Giai đoạn 2: Luyện Speaking Part 2 Solution Discussion (3 lựa chọn) & Part 3 Mind-map Topic',
      'Giai đoạn 3: Viết Thư/Email Task 1 (1/3 điểm) + Luận Task 2 (2/3 điểm) làm tròn chuẩn 0.5 Bộ GD&ĐT',
    ],
  },
  APTIS: {
    buttonLabel: '🏛️ Aptis ESOL',
    levels: [80, 105, 130, 150, 165],
    targets: [115, 140, 160, 175, 190],
    minStep: 15,
    gapUnit: 20,
    format: (v) => `${v}/200`,
    aiMetricLabel: 'Lượt AI chấm',
    focus: [
      'Giai đoạn 1: Ăn trọn Core Grammar & Vocab Synonym Matching + Text Cohesion sắp xếp mạch truyện',
      'Giai đoạn 2: Phản xạ Listening Speaker Matching & Speaking miêu tả/so sánh tranh 45 giây',
      'Giai đoạn 3: Nắm vững Writing Part 4 Dual-Register Email (Thư thân mật 50 từ + Thư trang trọng 140 từ)',
    ],
  },
};

const DAILY_MINUTES = [30, 60, 90, 120];

function recommendedOfficialCourse(track: ExamTrack, targetVal: number): { code: string; title: string; subtitle: string } {
  switch (track) {
    case 'TOEIC':
      return targetVal >= 750
        ? {
            code: 'TOE850',
            title: 'TOEIC 650 – 850+: Luyện Đề Chuyên Sâu & Bẫy Suy Luận Chuẩn ETS 2026',
            subtitle: '3 chương chuyên sâu • Triple Passage, Graphic & Full Test 200 câu',
          }
        : {
            code: 'TOE650',
            title: 'TOEIC 450 – 650+: Lộ Trình Toàn Diện 7 Parts Chuẩn ETS (Listening & Reading)',
            subtitle: '5 chương bài bản • Làm chủ đủ 7 Parts kèm Mini-Test 50 câu & Full Test 200 câu',
          };
    case 'TOEIC_SW':
      return {
        code: 'TOESW1',
        title: 'TOEIC Speaking & Writing 320–400: Toàn Diện Giao Tiếp & Viết Doanh Nghiệp Chuẩn ETS',
        subtitle: '4 chương • 11 nhiệm vụ Speaking + 8 nhiệm vụ Writing chấm AI 24/7',
      };
    case 'IELTS':
      return targetVal >= 7.0
        ? {
            code: 'IEL700',
            title: 'IELTS Academic: Bứt Phá Band 7.0+ 4 Kỹ Năng',
            subtitle: '4 chương • Chiến thuật Band 7.5+ CDI kèm Mini-Test & Full Test 85 câu',
          }
        : {
            code: 'IEL600',
            title: 'IELTS Foundation 5.0 - 6.5: Nền Tảng Học Thuật Vững Chắc',
            subtitle: '4 chương • Nền tảng T/F/NG, Map Labeling, Task 1/2 & Cue Card',
          };
    case 'TOEFL':
      return {
        code: 'TFL100',
        title: 'TOEFL iBT 100+: Bứt Phá Học Thuật Format Mới (Academic Discussion)',
        subtitle: '4 chương • Format 116 phút mới nhất, Prose Summary 2đ & Integrated AI',
      };
    case 'VSTEP':
      return {
        code: 'VSTB20',
        title: 'VSTEP B1 – B2 – C1: Luyện Thi Chuẩn Khung 6 Bậc Bộ GD&ĐT',
        subtitle: '4 chương • Công thức trọng số Writing (T1 + 2×T2)/3 & Đề 80 câu chuẩn Bộ GD&ĐT',
      };
    case 'APTIS':
      return {
        code: 'APT160',
        title: 'Aptis ESOL B2–C: Làm Chủ Từ Vựng, Text Cohesion & Dual-Register Email',
        subtitle: '4 chương • Text Cohesion, Dual-Register Emails & Visual Speaking Hội Đồng Anh',
      };
  }
}

/** Interactive 30-second study goal & roadmap calculator across all 6 English exam tracks. */
export function BandGoalPlanner() {
  const [track, setTrack] = useState<ExamTrack>('TOEIC');
  const [currentIdx, setCurrentIdx] = useState(1);
  const [targetIdx, setTargetIdx] = useState(3);
  const [dailyMins, setDailyMins] = useState(60);

  const cfg = TRACK_CONFIG[track];
  const currentVal = cfg.levels[currentIdx] ?? cfg.levels[0]!;
  const targetVal = Math.max(cfg.targets[targetIdx] ?? cfg.targets[0]!, currentVal + cfg.minStep);

  const plan = useMemo(() => {
    const gap = Math.max(1, (targetVal - currentVal) / cfg.gapUnit);
    const totalHours = Math.max(24, Math.round(gap * 32));
    const weeks = Math.max(4, Math.ceil((totalHours * 60) / (dailyMins * 6)));
    const mockTests = Math.max(4, Math.round(weeks * 0.8));
    const aiReviews = track === 'TOEIC' ? Math.max(8, weeks * 2) : Math.max(12, weeks * 3);
    return { weeks, totalHours, mockTests, aiReviews, focus: cfg.focus };
  }, [track, currentVal, targetVal, dailyMins, cfg]);

  return (
    <section aria-labelledby="planner-h" className="card-bento overflow-hidden rounded-3xl p-6 sm:p-8 lg:p-10">
      <div className="flex flex-col gap-4 border-b border-line pb-6">
        <div>
          <Badge tone="violet">
            <span aria-hidden="true">🧭</span> LỘ TRÌNH CÁ NHÂN HOÁ 6 KỲ THI • 30 GIÂY
          </Badge>
          <h2 id="planner-h" className="mt-3 font-sans text-2xl font-black tracking-tight text-ink sm:text-3xl">
            Tính Nhanh Lộ Trình Bứt Phá Mục Tiêu
          </h2>
          <p className="mt-1 text-sm text-muted sm:text-base">
            Chọn một trong 6 hệ thống chứng chỉ (TOEIC L&amp;R, TOEIC S&amp;W, IELTS, TOEFL iBT, VSTEP, Aptis ESOL) để nhận lộ trình tối ưu.
          </p>
        </div>

        {/* 6-Exam Track Switch */}
        <div role="group" aria-label="Chọn kỳ thi" className="flex flex-wrap gap-1.5 rounded-2xl border border-line bg-sunken p-1.5">
          {EXAM_CATALOG_ORDER.map((t) => (
            <button
              key={t}
              type="button"
              aria-pressed={track === t}
              onClick={() => setTrack(t)}
              className={cn(
                'cursor-pointer rounded-xl px-3.5 py-2 text-xs font-extrabold transition-all',
                track === t ? 'bg-primary text-on-primary shadow-xs' : 'text-muted hover:text-ink',
              )}
            >
              {TRACK_CONFIG[t].buttonLabel}
            </button>
          ))}
        </div>
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-12">
        {/* Controls */}
        <div className="flex flex-col gap-5 lg:col-span-6">
          <div>
            <p className="mb-2 text-xs font-extrabold uppercase tracking-wider text-muted">
              1. Trình độ hiện tại ({cfg.format(currentVal)})
            </p>
            <div className="flex flex-wrap gap-2">
              {cfg.levels.map((lv, idx) => (
                <button
                  key={lv}
                  type="button"
                  onClick={() => setCurrentIdx(idx)}
                  className={cn(
                    'cursor-pointer rounded-xl border px-3.5 py-2 text-xs font-bold transition-all',
                    currentIdx === idx
                      ? 'border-primary bg-primary text-on-primary shadow-xs'
                      : 'border-line bg-paper text-ink hover:border-primary hover:bg-sunken',
                  )}
                >
                  {cfg.format(lv)}
                </button>
              ))}
            </div>
          </div>

          <div>
            <p className="mb-2 text-xs font-extrabold uppercase tracking-wider text-muted">
              2. Mục tiêu chinh phục ({cfg.format(targetVal)})
            </p>
            <div className="flex flex-wrap gap-2">
              {cfg.targets.map((tg, idx) => {
                const disabled = tg <= currentVal;
                return (
                  <button
                    key={tg}
                    type="button"
                    disabled={disabled}
                    onClick={() => setTargetIdx(idx)}
                    className={cn(
                      'cursor-pointer rounded-xl border px-3.5 py-2 text-xs font-bold transition-all disabled:cursor-not-allowed disabled:opacity-40',
                      targetVal === tg
                        ? 'border-accent bg-accent text-on-accent shadow-xs'
                        : 'border-line bg-paper text-ink hover:border-accent hover:bg-sunken',
                    )}
                  >
                    {cfg.format(tg)}
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <p className="mb-2 text-xs font-extrabold uppercase tracking-wider text-muted">
              3. Thời gian cày mỗi ngày
            </p>
            <div className="flex flex-wrap gap-2">
              {DAILY_MINUTES.map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => setDailyMins(m)}
                  className={cn(
                    'cursor-pointer rounded-xl border px-3.5 py-2 text-xs font-bold transition-all',
                    dailyMins === m
                      ? 'border-mint bg-mint-bg text-mint shadow-xs'
                      : 'border-line bg-paper text-ink hover:border-primary hover:bg-sunken',
                  )}
                >
                  {m} phút/ngày
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Computed Roadmap Output */}
        <div className="flex flex-col justify-between gap-5 rounded-3xl border border-line bg-sunken/70 p-5 sm:p-6 lg:col-span-6">
          <div>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-extrabold uppercase tracking-wider text-primary">
                Lộ trình đề xuất • {examUiMeta(track).shortLabel}
              </span>
              <Badge tone="mint">
                {cfg.format(currentVal)} → {cfg.format(targetVal)}
              </Badge>
            </div>

            <div className="mt-4 grid grid-cols-3 gap-2.5">
              <div className="rounded-2xl border border-line bg-surface p-3 text-center">
                <p className="font-sans text-2xl font-black text-primary">{plan.weeks}</p>
                <p className="text-[11px] font-bold text-muted">Tuần dự kiến</p>
              </div>
              <div className="rounded-2xl border border-line bg-surface p-3 text-center">
                <p className="font-sans text-2xl font-black text-violet">{plan.mockTests}</p>
                <p className="text-[11px] font-bold text-muted">Đề Full Test</p>
              </div>
              <div className="rounded-2xl border border-line bg-surface p-3 text-center">
                <p className="font-sans text-2xl font-black text-accent">{plan.aiReviews}</p>
                <p className="text-[11px] font-bold text-muted">{cfg.aiMetricLabel}</p>
              </div>
            </div>

            <ul className="mt-4 flex flex-col gap-2 text-xs text-ink">
              {plan.focus.map((step, i) => (
                <li key={i} className="flex items-start gap-2 rounded-xl bg-surface/80 px-3 py-2">
                  <span className="flex size-5 shrink-0 items-center justify-center rounded-full bg-primary text-[10px] font-black text-on-primary">
                    {i + 1}
                  </span>
                  <span className="leading-relaxed font-medium">{step}</span>
                </li>
              ))}
            </ul>

            {(() => {
              const rec = recommendedOfficialCourse(track, targetVal);
              return (
                <div
                  data-testid="planner-recommended-course"
                  className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-primary/35 bg-surface p-3.5 shadow-2xs"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <Badge tone="sky">🎯 KHOÁ ĐỀ XUẤT</Badge>
                      <span className="font-mono text-xs font-bold text-muted">{rec.code}</span>
                    </div>
                    <Link
                      to={`/courses/${rec.code}`}
                      className="mt-1 block font-sans text-sm font-extrabold text-ink no-underline hover:text-primary"
                    >
                      {rec.title} →
                    </Link>
                    <p className="mt-0.5 text-[11px] text-muted">{rec.subtitle}</p>
                  </div>
                </div>
              );
            })()}
          </div>

          <div className="flex flex-wrap items-center gap-2.5 pt-1">
            <Button asChild size="md">
              <Link to={`/courses?exam=${track}`}>Xem khoá {track} phù hợp →</Link>
            </Button>
            <Button asChild size="md" variant="secondary">
              <Link to={`/mock-exams?exam=${track}`}>⚡ Thi thử Mini-Test {examUiMeta(track).shortLabel}</Link>
            </Button>
            <Button asChild size="md" variant="ghost">
              <Link to={`/practice?exam=${track}`}>Luyện bài tập {examUiMeta(track).shortLabel}</Link>
            </Button>
          </div>
        </div>
      </div>
    </section>
  );
}
