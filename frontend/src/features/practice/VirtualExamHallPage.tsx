import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useAuthStore } from '../../app/stores/auth';
import { Badge, Button, Dialog, EmptyState, cn } from '../../design';
import { useMyAiEntitlement } from '../billing/queries';
import { EXAM_CATALOG_ORDER, examUiMeta } from '../exam/examMeta';
import { useMyAttemptHistory } from '../results/queries';
import { fetchMockExams, type MockExamSummary } from './practiceApi';

interface SimulatorSkinMeta {
  softwareName: string;
  chromeClass: string;
  emblemText: string;
  highlights: string[];
}

const SKIN_META: Record<string, SimulatorSkinMeta> = {
  TOEIC: {
    softwareName: 'ETS® TOEIC® Listening & Reading Official CBT',
    chromeClass: 'exam-bar-toeic',
    emblemText: 'ETS® TOEIC® CBT',
    highlights: [
      'Đủ 7 Parts chuẩn thứ tự P1→P7 kèm Phiếu trả lời trắc nghiệm số (Digital Answer Sheet)',
      'Khoá Audio phát 1 lần duy nhất (Single-Play Lock) cho Parts 1–4, không tua lại',
      'Khung đọc Split-Screen độc lập cho Email, Memo & Chuỗi tin nhắn Chat Part 6–7',
    ],
  },
  TOEIC_SW: {
    softwareName: 'ETS® TOEIC® Speaking & Writing Workstation',
    chromeClass: 'exam-bar-toeic-sw',
    emblemText: 'ETS® HEADSET LAB',
    highlights: [
      'Tự động đếm ngược Prepare Time & Response Time, ghi âm WebM/Opus nộp trực tiếp',
      'Speaking Read Aloud, Miêu tả ảnh, Đính chính lịch trình hội thảo & Express Opinion',
      'Writing Picture + 2 từ khoá bắt buộc, Hộp thư Email doanh nghiệp & Opinion Essay',
    ],
  },
  IELTS: {
    softwareName: 'Inspera / IDP / British Council IELTS™ CDI',
    chromeClass: 'exam-bar-ielts',
    emblemText: 'IELTS™ CDI',
    highlights: [
      'Thanh Header đen-đỏ chuẩn Inspera CDI: ẩn/hiện đồng hồ, đổi cỡ chữ A / A+ / A++ & Bảng nháp',
      'Bôi đen Tô sáng vàng (<mark>) & Ghi chú đoạn văn trực tiếp trên khung Reading 60/40 • 50/50',
      'Thanh điều hướng câu hỏi tuyến tính cố định dưới đáy màn hình (Bottom Question Dock)',
    ],
  },
  TOEFL: {
    softwareName: 'ETS® TOEFL iBT® TestReady™ Academic Chrome',
    chromeClass: 'exam-bar-toefl',
    emblemText: 'ETS® TOEFL iBT®',
    highlights: [
      'Thanh lệnh góc phải trên chuẩn ETS Prometric: Help, Scratchpad, Hide Time, Back & Next',
      'Reading học thuật chèn câu [A]–[D] & Prose Summary chọn 3/6 luận điểm trọng tâm',
      'Listening Lecture Hall khóa phát 1 lần & Diễn đàn Writing for an Academic Discussion',
    ],
  },
  VSTEP: {
    softwareName: 'Phần Mềm Thi ĐGNL Ngoại Ngữ Trên Máy Bộ GD&ĐT',
    chromeClass: 'exam-bar-vstep',
    emblemText: '🇻🇳 VSTEP BỘ GD&ĐT',
    highlights: [
      'Thanh tiến trình 4 Kỹ năng (1. Nghe → 2. Đọc → 3. Viết → 4. Nói) & thẻ Số báo danh thí sinh',
      'Ma trận câu hỏi bên phải, công cụ Tô sáng bài đọc & tự động lưu bài chống mất kết nối',
      'Áp dụng đúng công thức Bộ GD&ĐT: Điểm Viết = (Task 1 + 2 × Task 2) / 3 làm tròn 0.5',
    ],
  },
  APTIS: {
    softwareName: 'British Council Aptis ESOL Computer Assessment',
    chromeClass: 'exam-bar-aptis',
    emblemText: 'BRITISH COUNCIL',
    highlights: [
      'Giao diện chuẩn Hội Đồng Anh cho Core Grammar/Vocab, Reading, Listening, Writing & Speaking',
      'Sắp xếp mạch văn Text Cohesion, ghép quan điểm 4 người nói & tiến trình đáy màn hình',
      'Writing Part 4 Dual-Register Emails (Email thân mật + Email trang trọng) & Speaking Long Turn',
    ],
  },
};

function isFullLengthOfficialExam(e: MockExamSummary): boolean {
  if (e.sections.length < 2) return false;
  switch (e.examCode) {
    case 'TOEIC':
      return e.totalQuestions >= 180;
    case 'TOEIC_SW':
      return e.totalQuestions >= 18 && e.totalDurationSec >= 3600;
    case 'IELTS':
      return e.totalQuestions >= 80;
    case 'TOEFL':
      return e.totalQuestions >= 50;
    case 'VSTEP':
      return e.totalQuestions >= 75;
    case 'APTIS':
      return e.totalQuestions >= 54;
    default:
      return e.totalQuestions >= 80;
  }
}

function isRapidMiniExam(e: MockExamSummary): boolean {
  if (e.sections.length < 2) return false;
  switch (e.examCode) {
    case 'TOEIC':
      return e.totalQuestions >= 40 && e.totalQuestions <= 70 && e.totalDurationSec <= 2400;
    case 'TOEIC_SW':
      return e.totalQuestions >= 6 && e.totalQuestions <= 12 && e.totalDurationSec <= 2100;
    case 'IELTS':
    case 'VSTEP':
      return e.totalQuestions >= 18 && e.totalQuestions <= 34 && e.totalDurationSec <= 2700;
    case 'TOEFL':
    case 'APTIS':
      return e.totalQuestions >= 18 && e.totalQuestions <= 32 && e.totalDurationSec <= 2700;
    default:
      return e.totalDurationSec <= 2400;
  }
}

function formatSwitcherLabels(examCode: string): { full: string; mini: string } {
  switch (examCode) {
    case 'TOEIC':
      return { full: '🏆 Full Test 200 câu (120 phút)', mini: '⚡ Mini-Test 50 câu (30 phút)' };
    case 'TOEIC_SW':
      return { full: '🏆 Full Test 19 nhiệm vụ (80 phút)', mini: '⚡ Mini-Test 8 nhiệm vụ (25 phút)' };
    case 'IELTS':
      return { full: '🏆 Full Test 85 câu CDI (165 phút)', mini: '⚡ Mini-Test 4 Kỹ năng (35–40 phút)' };
    case 'TOEFL':
      return { full: '🏆 Full Test 54 câu (116 phút)', mini: '⚡ Mini-Test 4 Kỹ năng (30 phút)' };
    case 'VSTEP':
      return { full: '🏆 Full Test 80 câu Bộ GD&ĐT (172 phút)', mini: '⚡ Mini-Test 4 Kỹ năng (35 phút)' };
    case 'APTIS':
      return { full: '🏆 Full Test 58 câu Hội Đồng Anh (127–130 phút)', mini: '⚡ Mini-Test 4 Kỹ năng (30–35 phút)' };
    default:
      return { full: '🏆 Full Test Chuẩn Quốc Tế', mini: '⚡ Mini-Test Nước Rút (25–35 phút)' };
  }
}

function playTestTone(): boolean {
  try {
    const Ctx = window.AudioContext;
    if (!Ctx) return false;
    const ctx = new Ctx();
    const now = ctx.currentTime;
    for (const [idx, freq] of [523.25, 659.25, 783.99].entries()) {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + idx * 0.14);
      gain.gain.setValueAtTime(0.12, now + idx * 0.14);
      gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.14 + 0.25);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + idx * 0.14);
      osc.stop(now + idx * 0.14 + 0.26);
    }
    setTimeout(() => void ctx.close().catch(() => undefined), 900);
    return true;
  } catch {
    return false;
  }
}

export default function VirtualExamHallPage() {
  const [params, setParams] = useSearchParams();
  const navigate = useNavigate();
  const authStatus = useAuthStore((s) => s.status);
  const selectedExam = params.get('exam') || '';
  const aiStatus = useMyAiEntitlement(authStatus === 'authenticated');
  const history = useMyAttemptHistory(selectedExam, authStatus === 'authenticated');

  const [loaded, setLoaded] = useState<{ key: string; exams: MockExamSummary[]; error: string | null } | null>(null);
  const [lobbyExam, setLobbyExam] = useState<MockExamSummary | null>(null);
  const [lobbyMode, setLobbyMode] = useState<'strict' | 'practice'>('strict');
  const [audioChecked, setAudioChecked] = useState(false);
  const [micStatus, setMicStatus] = useState<'idle' | 'ok' | 'unavailable'>('idle');

  const fetchKey = `${authStatus}:${selectedExam}`;
  const loading = loaded?.key !== fetchKey;
  const exams = useMemo(() => (loaded?.key === fetchKey ? loaded.exams : []), [loaded, fetchKey]);
  const error = loaded?.key === fetchKey ? loaded.error : null;

  useEffect(() => {
    if (authStatus === 'loading') return;
    const ctrl = new AbortController();
    fetchMockExams(selectedExam || undefined, ctrl.signal)
      .then((rows) => {
        if (!ctrl.signal.aborted) {
          setLoaded({ key: fetchKey, exams: rows, error: null });
        }
      })
      .catch((err: unknown) => {
        if (!ctrl.signal.aborted) {
          setLoaded({
            key: fetchKey,
            exams: [],
            error: err instanceof Error ? err.message : 'Không tải được danh sách phòng thi ảo.',
          });
        }
      });
    return () => ctrl.abort();
  }, [authStatus, selectedExam, fetchKey]);

  const [showMiniTests, setShowMiniTests] = useState(false);
  const [showAllHistory, setShowAllHistory] = useState(false);
  const [formatFilter, setFormatFilter] = useState<'ALL' | 'FULL_200' | 'MINI_50'>('ALL');
  const [variantFilter, setVariantFilter] = useState<'ALL' | 'AC' | 'GT' | 'GENERAL' | 'ADVANCED'>('ALL');
  const activeSavedExams = useMemo(() => exams.filter((e) => Boolean(e.activeAttemptId)), [exams]);
  const multiPartExams = useMemo(() => exams.filter((e) => e.sections.length >= 2), [exams]);
  const miniTestsCount = exams.length - multiPartExams.length;
  const hasFullLength = useMemo(() => multiPartExams.some(isFullLengthOfficialExam), [multiPartExams]);
  const hasRapidMini = useMemo(() => multiPartExams.some(isRapidMiniExam), [multiPartExams]);
  const hasIeltsVariants = useMemo(
    () =>
      multiPartExams.some((e) => e.examCode === 'IELTS' && e.variant === 'AC') &&
      multiPartExams.some((e) => e.examCode === 'IELTS' && e.variant === 'GT'),
    [multiPartExams],
  );
  const hasAptisVariants = useMemo(
    () =>
      multiPartExams.some((e) => e.examCode === 'APTIS' && e.variant === 'GENERAL') &&
      multiPartExams.some((e) => e.examCode === 'APTIS' && e.variant === 'ADVANCED'),
    [multiPartExams],
  );
  const switcherLabels = useMemo(() => formatSwitcherLabels(selectedExam), [selectedExam]);

  // By default show full multi-section official exam simulators (avoid cluttering with 1-section chapter quizzes)
  const officialSimulators = useMemo(() => {
    const base = !showMiniTests && multiPartExams.length > 0 ? multiPartExams : exams;
    const pool = base.filter((e) => {
      if ((variantFilter === 'AC' || variantFilter === 'GT') && e.examCode === 'IELTS' && (e.variant ?? '').toUpperCase() !== variantFilter) {
        return false;
      }
      if ((variantFilter === 'GENERAL' || variantFilter === 'ADVANCED') && e.examCode === 'APTIS' && (e.variant ?? '').toUpperCase() !== variantFilter) {
        return false;
      }
      if (formatFilter === 'FULL_200') return isFullLengthOfficialExam(e);
      if (formatFilter === 'MINI_50') return isRapidMiniExam(e);
      return true;
    });
    const score = (e: MockExamSummary) =>
      (e.activeAttemptId ? 8 : 0) +
      (e.entitled ? 4 : 0) +
      (isFullLengthOfficialExam(e) ? 3 : isRapidMiniExam(e) ? 2 : 0) +
      (e.sections.length >= 2 ? 1 : 0);
    return [...pool].sort((a, b) => score(b) - score(a));
  }, [exams, multiPartExams, showMiniTests, formatFilter, variantFilter]);

  const setExamFilter = (code: string) => {
    setFormatFilter('ALL');
    setVariantFilter('ALL');
    const next = new URLSearchParams(params);
    if (!code) next.delete('exam');
    else next.set('exam', code);
    setParams(next, { replace: true });
  };

  const openPreFlight = (exam: MockExamSummary) => {
    setAudioChecked(false);
    setMicStatus('idle');
    setLobbyExam(exam);
  };

  const checkMicrophone = async () => {
    try {
      const s = await navigator.mediaDevices.getUserMedia({ audio: true });
      s.getTracks().forEach((t) => t.stop());
      setMicStatus('ok');
    } catch {
      setMicStatus('unavailable');
    }
  };

  return (
    <div className="flex flex-col gap-6 pb-12" data-testid="virtual-exam-hall">
      {/* 1. COMPACT EXAM HALL HEADER + FILTER BAR */}
      <section className="bg-genz-hero-card rounded-2xl border border-line p-4 shadow-card sm:rounded-3xl sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="font-sans text-xl font-black tracking-tight text-ink sm:text-3xl">
              Phòng Thi Ảo Chuẩn Quốc Tế &amp; Quốc Gia
            </h1>
            <p className="mt-1 text-xs text-muted sm:text-sm">
              Giao diện sát thật 100%, đồng hồ máy chủ tự thu bài, khóa Audio 1 lần &amp; chấm điểm tự động.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 text-xs font-semibold">
            <span className="inline-flex items-center gap-1.5 rounded-xl border border-line bg-sunken px-3 py-1.5 text-ink">
              <strong data-testid="hall-skin-count" className="font-sans text-sm font-black text-ink">
                6
              </strong>
              <span className="text-muted">phần mềm thi</span>
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-xl border border-line bg-sunken px-3 py-1.5 text-ink">
              <strong data-testid="hall-exam-count" className="font-sans text-sm font-black text-ink">
                {officialSimulators.length || 6}
              </strong>
              <span className="text-muted">đề mở</span>
            </span>
          </div>
        </div>

        {/* 6-Exam Filter Pills (Swipeable 1-Row on Mobile, Clean Wrap on Desktop) */}
        <div className="no-scrollbar mt-4 flex flex-nowrap items-center gap-1.5 overflow-x-auto border-t border-line pt-3.5 sm:flex-wrap">
          {[
            { code: '', label: 'Tất cả 6 kỳ thi' },
            ...EXAM_CATALOG_ORDER.map((code) => {
              const m = examUiMeta(code);
              return { code, label: `${m.icon} ${m.shortLabel}` };
            }),
          ].map((pill) => (
            <button
              key={pill.code || 'ALL'}
              type="button"
              onClick={() => setExamFilter(pill.code)}
              aria-pressed={selectedExam === pill.code}
              className={cn(
                'shrink-0 cursor-pointer whitespace-nowrap rounded-full border px-3 py-1.5 text-xs font-bold transition-colors',
                selectedExam === pill.code
                  ? 'border-primary bg-primary text-on-primary shadow-xs'
                  : 'border-line bg-surface text-ink hover:border-primary/40 hover:bg-sunken',
              )}
            >
              {pill.label}
            </button>
          ))}
          {miniTestsCount > 0 && (
            <button
              type="button"
              aria-pressed={showMiniTests}
              onClick={() => setShowMiniTests((v) => !v)}
              className={cn(
                'shrink-0 cursor-pointer whitespace-nowrap rounded-full border px-3 py-1.5 text-xs font-bold transition-colors sm:ml-auto',
                showMiniTests
                  ? 'border-primary bg-primary text-on-primary shadow-xs'
                  : 'border-line bg-surface text-muted hover:text-ink',
              )}
            >
              {showMiniTests ? 'Ẩn đề ngắn 1 phần' : `+ Đề ngắn 1 phần (${miniTestsCount})`}
            </button>
          )}
        </div>

        {/* Full Official Simulator vs Rapid Mini-Test Switcher across all 6 Exam Systems */}
        {(hasFullLength || hasRapidMini) && (
          <div className="mt-3 flex flex-wrap items-center gap-1.5" data-testid="toeic-format-switcher">
            <span className="mr-1 text-xs font-bold text-muted">Chế độ luyện đề:</span>
            {(
              [
                { id: 'ALL', label: '📋 Tất cả đề chuẩn' },
                ...(hasFullLength ? [{ id: 'FULL_200', label: switcherLabels.full }] : []),
                ...(hasRapidMini ? [{ id: 'MINI_50', label: switcherLabels.mini }] : []),
              ] as Array<{ id: 'ALL' | 'FULL_200' | 'MINI_50'; label: string }>
            ).map((f) => (
              <button
                key={f.id}
                type="button"
                data-testid={`exam-format-${f.id}`}
                aria-pressed={formatFilter === f.id}
                onClick={() => setFormatFilter(f.id)}
                className={cn(
                  'cursor-pointer rounded-xl border px-3 py-1 text-xs font-extrabold transition-colors',
                  formatFilter === f.id
                    ? 'border-primary bg-primary text-on-primary shadow-2xs'
                    : 'border-line bg-surface text-ink hover:border-primary/40 hover:bg-sunken',
                )}
              >
                {f.label}
              </button>
            ))}
          </div>
        )}

        {/* IELTS Academic (AC) vs General Training (GT) Track Switcher */}
        {(selectedExam === 'IELTS' || (selectedExam === '' && hasIeltsVariants)) && hasIeltsVariants && (
          <div className="mt-2.5 flex flex-wrap items-center gap-1.5" data-testid="ielts-variant-switcher">
            <span className="mr-1 text-xs font-bold text-muted">Hệ đào tạo IELTS:</span>
            {(
              [
                { id: 'ALL', label: '🌐 Tất cả (Academic & General)' },
                { id: 'AC', label: '🎓 IELTS Academic (AC — Du học & Đại học)' },
                { id: 'GT', label: '🌏 IELTS General Training (GT — Định cư & Làm việc)' },
              ] as const
            ).map((v) => (
              <button
                key={v.id}
                type="button"
                data-testid={`ielts-variant-${v.id}`}
                aria-pressed={variantFilter === v.id}
                onClick={() => setVariantFilter(v.id)}
                className={cn(
                  'cursor-pointer rounded-xl border px-3 py-1 text-xs font-extrabold transition-colors',
                  variantFilter === v.id
                    ? 'border-primary bg-primary text-on-primary shadow-2xs'
                    : 'border-line bg-surface text-ink hover:border-primary/40 hover:bg-sunken',
                )}
              >
                {v.label}
              </button>
            ))}
          </div>
        )}

        {/* British Council Aptis ESOL General (A1–C) vs Advanced (B1–C2) Track Switcher */}
        {selectedExam === 'APTIS' && hasAptisVariants && (
          <div className="mt-2.5 flex flex-wrap items-center gap-1.5" data-testid="aptis-variant-switcher">
            <span className="mr-1 text-xs font-bold text-muted">Cấp độ Aptis ESOL:</span>
            {(
              [
                { id: 'ALL', label: '🌐 Tất cả Aptis (General & Advanced)' },
                { id: 'GENERAL', label: '🇬🇧 Aptis General (CEFR A1 – C)' },
                { id: 'ADVANCED', label: '🏅 Aptis Advanced (CEFR B1 – C2)' },
              ] as const
            ).map((v) => (
              <button
                key={v.id}
                type="button"
                data-testid={`aptis-variant-${v.id}`}
                aria-pressed={variantFilter === v.id}
                onClick={() => setVariantFilter(v.id)}
                className={cn(
                  'cursor-pointer rounded-xl border px-3 py-1 text-xs font-extrabold transition-colors',
                  variantFilter === v.id
                    ? 'border-primary bg-primary text-on-primary shadow-2xs'
                    : 'border-line bg-surface text-ink hover:border-primary/40 hover:bg-sunken',
                )}
              >
                {v.label}
              </button>
            ))}
          </div>
        )}

        {/* Compact 1-Line User-Scoped AI Package Strip */}
        {authStatus === 'authenticated' && aiStatus.data && (
          <div
            data-testid="hall-ai-package-banner"
            className={cn(
              'mt-3.5 flex flex-wrap items-center justify-between gap-2.5 rounded-xl border px-3.5 py-2.5 text-xs sm:rounded-2xl sm:px-4',
              aiStatus.data.active
                ? 'border-success/30 bg-success-bg/50 text-ink'
                : 'border-line bg-sunken/80 text-ink',
            )}
          >
            <div className="flex flex-wrap items-center gap-2">
              <Badge tone={aiStatus.data.active ? 'mint' : 'neutral'}>
                {aiStatus.data.active
                  ? `🤖 GÓI AI ĐANG HIỆU LỰC (${aiStatus.data.daysLeft} NGÀY)`
                  : '🔒 CHƯA KÍCH HOẠT GÓI AI'}
              </Badge>
              <span className="font-medium">
                {aiStatus.data.active
                  ? 'Tự động chấm Writing & Speaking trên cả 6 phòng thi ảo.'
                  : 'Nghe & Đọc chấm tự động miễn phí. Bật Gói AI để chấm Writing & Speaking.'}
              </span>
            </div>
            {!aiStatus.data.active && (
              <Link to="/checkout?kind=AI" className="font-bold text-primary no-underline hover:underline">
                🤖 Đăng ký Gói AI →
              </Link>
            )}
          </div>
        )}
      </section>

      {/* 1B. SAVED IN-PROGRESS EXAM QUICK-RESUME BANNER */}
      {authStatus === 'authenticated' && activeSavedExams.length > 0 && (
        <section
          data-testid="hall-active-attempts-banner"
          className="card-bento flex flex-col gap-3 rounded-2xl border-2 border-primary/40 bg-surface p-4 shadow-xs sm:rounded-3xl sm:p-5"
        >
          <div className="flex flex-wrap items-center gap-2">
            <Badge tone="sky">💾 CA THI ĐANG LÀM DỞ ĐÃ LƯU ({activeSavedExams.length})</Badge>
            <span className="text-xs font-medium text-muted">
              Mọi đáp án của bạn đã được lưu an toàn trên PostgreSQL — bấm để vào làm tiếp ngay.
            </span>
          </div>
          <div className="flex flex-col gap-2.5">
            {activeSavedExams.map((ae) => {
              const m = examUiMeta(ae.examCode);
              return (
                <div
                  key={ae.activeAttemptId}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-line bg-paper/80 px-4 py-3"
                >
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge tone={m.tone}>
                      {m.icon} {m.shortLabel}
                    </Badge>
                    <span className="font-sans text-sm font-extrabold text-ink">{ae.title}</span>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <Button
                      size="sm"
                      variant="accent"
                      data-testid={`btn-banner-resume-${ae.examCode}`}
                      onClick={() => navigate(`/exam/attempts/${ae.activeAttemptId}`)}
                    >
                      ⚡ Tiếp tục ca thi →
                    </Button>
                    <Button
                      size="sm"
                      variant="secondary"
                      data-testid={`btn-banner-resume-practice-${ae.examCode}`}
                      onClick={() => navigate(`/exam/attempts/${ae.activeAttemptId}?mode=practice`)}
                    >
                      🎓 Mở ở Chế độ Luyện đề
                    </Button>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* 2. VIRTUAL EXAM CARDS (2-COL ON IPAD & DESKTOP, 1-COL ON MOBILE) */}
      {loading ? (
        <div role="status" className="rounded-2xl border border-line bg-surface p-8 text-center text-sm font-semibold text-muted sm:rounded-3xl">
          Đang tải danh sách Phòng thi ảo...
        </div>
      ) : error ? (
        <EmptyState title={error} />
      ) : officialSimulators.length === 0 ? (
        <EmptyState title="Chưa có đề thi ảo nào cho bộ lọc này." />
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {officialSimulators.map((exam) => {
            const meta = examUiMeta(exam.examCode);
            const skin = SKIN_META[exam.examCode] ?? SKIN_META.TOEIC!;
            const totalMinutes = Math.max(1, Math.round(exam.totalDurationSec / 60));

            return (
              <article
                key={exam.testVersionId}
                data-testid={`mock-exam-card-${exam.examCode}`}
                data-version-id={exam.testVersionId}
                className="card-bento flex flex-col justify-between overflow-hidden rounded-3xl"
              >
                <div>
                  {/* Authentic Official Exam Software Strip */}
                  <div className={cn('flex flex-wrap items-center justify-between gap-2 px-5 py-3', skin.chromeClass)}>
                    <div className="flex items-center gap-2">
                      <span
                        className={cn(
                          'rounded-md px-2 py-0.5 font-sans text-xs font-black tracking-wider',
                          exam.examCode === 'IELTS' ? 'exam-emblem-ielts' : 'exam-bar-chip',
                        )}
                      >
                        {skin.emblemText}
                      </span>
                      <span className="text-xs font-bold opacity-95">{skin.softwareName}</span>
                    </div>
                    <span className="exam-bar-chip rounded-full px-2.5 py-0.5 font-mono text-[11px] font-bold">
                      {exam.sections.length} phần • {totalMinutes} phút
                    </span>
                  </div>

                  <div className="flex flex-col gap-3 p-5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <Badge tone={meta.tone}>
                          <span aria-hidden="true">{meta.icon}</span> {meta.shortLabel}
                        </Badge>
                        {isFullLengthOfficialExam(exam) && (
                          <Badge tone="sky">🏆 Full Test {exam.totalQuestions} câu/nhiệm vụ chuẩn</Badge>
                        )}
                        {isRapidMiniExam(exam) && (
                          <Badge tone="warning">⚡ Mini-Test {totalMinutes} phút ({exam.totalQuestions} câu)</Badge>
                        )}
                        {exam.entitled && <Badge tone="mint">✓ Đã mở khoá</Badge>}
                        {exam.variant === 'AC' ? (
                          <Badge tone="violet">🎓 Academic (AC)</Badge>
                        ) : exam.variant === 'GT' ? (
                          <Badge tone="sky">🌏 General Training (GT)</Badge>
                        ) : exam.variant === 'GENERAL' ? (
                          <Badge tone="sky">🇬🇧 Aptis General (A1–C)</Badge>
                        ) : exam.variant === 'ADVANCED' ? (
                          <Badge tone="violet">🏅 Aptis Advanced (B1–C2)</Badge>
                        ) : (
                          exam.variant && <Badge tone="neutral">{exam.variant}</Badge>
                        )}
                      </div>
                      <span className="text-xs font-bold text-muted">{exam.totalQuestions} câu/nhiệm vụ</span>
                    </div>

                    <h2 className="font-sans text-lg font-black tracking-tight text-ink sm:text-xl">
                      {exam.title}
                    </h2>

                    {/* Compact Section-by-Section Chips */}
                    <div className="flex flex-wrap gap-1.5">
                      {exam.sections.map((sec) => (
                        <span
                          key={sec.position}
                          className="inline-flex items-center gap-1 rounded-lg border border-line bg-paper px-2 py-1 text-xs font-bold text-ink"
                        >
                          <span className="text-primary">{sec.position}.</span>
                          <span>{sec.sectionCode}</span>
                          <span className="text-muted">({Math.max(1, Math.round(sec.durationSec / 60))}&prime;)</span>
                        </span>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Action Footer: 1-Click Direct Start + Optional Hardware Check */}
                <div className="flex flex-wrap items-center justify-between gap-2 border-t border-line bg-paper/70 px-5 py-3.5">
                  <div className="flex flex-wrap items-center gap-2">
                    {exam.activeAttemptId ? (
                      <Button
                        variant="accent"
                        size="sm"
                        onClick={() => navigate(`/exam/attempts/${exam.activeAttemptId}`)}
                      >
                        ⚡ Tiếp tục ca thi →
                      </Button>
                    ) : authStatus === 'authenticated' && exam.entitled ? (
                      <>
                        <Button
                          variant="primary"
                          size="sm"
                          data-testid={`btn-direct-start-${exam.examCode}`}
                          onClick={() => navigate(`/exam/start/${exam.testVersionId}`)}
                        >
                          ▶️ Thi chuẩn quốc tế →
                        </Button>
                        <Button
                          variant="secondary"
                          size="sm"
                          data-testid={`btn-practice-start-${exam.examCode}`}
                          onClick={() => navigate(`/exam/start/${exam.testVersionId}?mode=practice`)}
                        >
                          🎓 Luyện đề (Tua Audio)
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          data-testid={`btn-open-lobby-${exam.examCode}`}
                          onClick={() => openPreFlight(exam)}
                        >
                          🎛️ Loa/Mic
                        </Button>
                      </>
                    ) : (
                      <Button
                        variant="primary"
                        size="sm"
                        data-testid={`btn-open-lobby-${exam.examCode}`}
                        onClick={() => openPreFlight(exam)}
                      >
                        🖥️ Xem sảnh &amp; Vào thi →
                      </Button>
                    )}
                  </div>

                  <Link
                    to={`/practice?exam=${exam.examCode}`}
                    className="text-xs font-extrabold text-primary no-underline hover:underline"
                  >
                    Ôn dạng bài →
                  </Link>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* 2B. SUBMITTED VIRTUAL EXAM ATTEMPT HISTORY & OFFICIAL SCORE REPORTS */}
      {authStatus === 'authenticated' && history.data && history.data.length > 0 && (
        <section
          data-testid="exam-attempt-history"
          aria-labelledby="attempt-history-heading"
          className="card-bento flex flex-col gap-4 rounded-3xl p-6 sm:p-8"
        >
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line pb-4">
            <div>
              <Badge tone="mint">📜 LỊCH SỬ THI THỬ &amp; BẢNG ĐIỂM</Badge>
              <h2 id="attempt-history-heading" className="mt-2 font-sans text-xl font-black tracking-tight text-ink sm:text-2xl">
                Các ca thi bạn đã nộp ({history.data.length})
              </h2>
            </div>
            <Link to="/results/weakness" className="text-xs font-extrabold text-primary no-underline hover:underline">
              📡 Phân tích điểm yếu theo dạng câu →
            </Link>
          </div>

          <ul className="flex flex-col gap-3">
            {(showAllHistory ? history.data : history.data.slice(0, 5)).map((item) => {
              const meta = examUiMeta(item.examCode);
              const agg = item.skills.find((s) => s.aggregate && s.score !== null);
              return (
                <li
                  key={item.attemptId}
                  data-testid="attempt-history-row"
                  data-exam={item.examCode}
                  className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-line bg-paper/75 p-4 transition-colors hover:border-primary"
                >
                  <div className="flex flex-col gap-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge tone={meta.tone}>
                        <span aria-hidden="true">{meta.icon}</span> {meta.shortLabel}
                      </Badge>
                      {item.aiStatus === 'DONE' && <Badge tone="mint">🤖 Đã chấm AI</Badge>}
                      {item.aiStatus === 'AI_LOCKED' && <Badge tone="warning">🔒 Chờ mở khoá Gói AI</Badge>}
                      {!item.graded && <Badge tone="neutral">⏳ Đang chấm</Badge>}
                      <span className="text-xs text-muted">
                        Nộp lúc {new Date(item.submittedAt).toLocaleString('vi-VN')}
                      </span>
                    </div>
                    <p className="font-sans text-sm font-extrabold text-ink">
                      {item.testTitle ?? `${meta.fullLabel} Official Mock Exam`}
                    </p>
                    {item.skills.length > 0 && (
                      <div className="flex flex-wrap items-center gap-2 text-xs">
                        {item.skills
                          .filter((s) => !s.aggregate)
                          .map((s) => (
                            <span key={s.skill} className="rounded-lg border border-line bg-surface px-2 py-0.5 font-semibold text-ink">
                              {s.skill}:{' '}
                              <strong className="text-primary">
                                {s.score !== null ? s.score : s.raw !== null ? `${s.raw}/${s.rawMax}` : 'Chờ'}
                              </strong>
                            </span>
                          ))}
                      </div>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-2.5">
                    {agg && (
                      <div className="rounded-2xl border border-primary/30 bg-surface px-3.5 py-2 text-center">
                        <div className="text-[10px] font-extrabold uppercase tracking-wider text-muted">Tổng điểm</div>
                        <div className="font-sans text-xl font-black text-primary">{agg.score}</div>
                      </div>
                    )}
                    {item.testVersionId && (
                      <Button asChild size="sm" variant="ghost">
                        <Link to={`/exam/start/${item.testVersionId}?mode=practice`}>🔄 Luyện lại</Link>
                      </Button>
                    )}
                    <Button asChild size="sm" variant="secondary">
                      <Link to={`/results/attempts/${item.attemptId}`}>Xem Phiếu Điểm →</Link>
                    </Button>
                  </div>
                </li>
              );
            })}
          </ul>

          {history.data.length > 5 && (
            <div className="flex justify-center pt-1">
              <Button
                variant="secondary"
                size="sm"
                data-testid="btn-toggle-all-attempt-history"
                onClick={() => setShowAllHistory((v) => !v)}
              >
                {showAllHistory ? 'Thu gọn lịch sử thi ↑' : `Xem toàn bộ ${history.data.length} ca thi đã nộp ↓`}
              </Button>
            </div>
          )}
        </section>
      )}

      {/* 3. PRE-EXAM HARDWARE & OFFICIAL RULES CHECK DIALOG */}
      <Dialog
        open={lobbyExam !== null}
        onOpenChange={(open) => {
          if (!open) setLobbyExam(null);
        }}
        title={lobbyExam ? `Sảnh Chờ & Kiểm Tra Thiết Bị — ${lobbyExam.examCode}` : 'Sảnh chờ phòng thi'}
        description={lobbyExam ? SKIN_META[lobbyExam.examCode]?.softwareName ?? lobbyExam.title : undefined}
        footer={
          lobbyExam ? (
            <div className="flex w-full flex-wrap items-center justify-between gap-2">
              <Button variant="secondary" onClick={() => setLobbyExam(null)}>
                Đóng
              </Button>
              {authStatus !== 'authenticated' ? (
                <Button asChild variant="primary">
                  <Link to="/login">🔑 Đăng nhập học viên để bắt đầu ca thi →</Link>
                </Button>
              ) : lobbyExam.entitled ? (
                <Button
                  variant="accent"
                  data-testid="btn-launch-virtual-exam"
                  onClick={() => {
                    const id = lobbyExam.testVersionId;
                    const q = lobbyMode === 'practice' ? '?mode=practice' : '';
                    setLobbyExam(null);
                    navigate(`/exam/start/${id}${q}`);
                  }}
                >
                  {lobbyMode === 'practice' ? '🎓 Bắt đầu Chế độ Luyện đề →' : '🚀 Bắt đầu làm bài chính thức →'}
                </Button>
              ) : (
                <Button asChild variant="primary">
                  <Link to="/checkout">✨ Đăng ký gói học để mở khoá phòng thi →</Link>
                </Button>
              )}
            </div>
          ) : undefined
        }
      >
        {lobbyExam && (
          <div className="flex flex-col gap-4 text-sm text-ink">
            <div className="rounded-2xl border border-line bg-paper p-3.5">
              <div className="font-extrabold text-ink">{lobbyExam.title}</div>
              <div className="mt-1 text-xs text-muted">
                Tổng thời gian: {Math.max(1, Math.round(lobbyExam.totalDurationSec / 60))} phút •{' '}
                {lobbyExam.sections.length} phần thi liên tiếp • {lobbyExam.totalQuestions} câu hỏi/nhiệm vụ
              </div>
            </div>

            {/* Exam Mode Selector: Strict Official Exam vs Flexible Study Practice */}
            <div className="grid gap-2.5 sm:grid-cols-2" role="group" aria-label="Chọn chế độ làm bài">
              <button
                type="button"
                data-testid="lobby-mode-strict"
                aria-pressed={lobbyMode === 'strict'}
                onClick={() => setLobbyMode('strict')}
                className={cn(
                  'cursor-pointer rounded-xl border-2 p-3 text-left transition-colors',
                  lobbyMode === 'strict'
                    ? 'border-primary bg-surface shadow-xs'
                    : 'border-line bg-paper hover:bg-surface/70',
                )}
              >
                <div className="text-xs font-extrabold text-ink">🔒 Chế độ Thi Thật Chuẩn Quốc Tế</div>
                <p className="mt-1 text-[11px] text-muted">
                  Audio phát 1 lần duy nhất (Single-Play Lock), mô phỏng 100% áp lực phòng thi thật.
                </p>
              </button>
              <button
                type="button"
                data-testid="lobby-mode-practice"
                aria-pressed={lobbyMode === 'practice'}
                onClick={() => setLobbyMode('practice')}
                className={cn(
                  'cursor-pointer rounded-xl border-2 p-3 text-left transition-colors',
                  lobbyMode === 'practice'
                    ? 'border-primary bg-surface shadow-xs'
                    : 'border-line bg-paper hover:bg-surface/70',
                )}
              >
                <div className="text-xs font-extrabold text-primary">🎓 Chế độ Luyện Đề Linh Hoạt</div>
                <p className="mt-1 text-[11px] text-muted">
                  Mở khoá tạm dừng, tua ±5s, tốc độ 0.8x–1.2x và hiển thị trọn cụm câu hỏi cùng lúc.
                </p>
              </button>
            </div>

            {/* Hardware Checks */}
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="flex flex-col justify-between gap-2 rounded-xl border border-line bg-surface p-3">
                <div>
                  <div className="text-xs font-extrabold uppercase tracking-wider text-primary">
                    1. Kiểm tra Tai nghe / Loa
                  </div>
                  <p className="mt-1 text-xs text-muted">
                    Đảm bảo nghe rõ âm báo trước khi vào phần Listening phát 1 lần.
                  </p>
                </div>
                <button
                  type="button"
                  data-testid="btn-test-speaker"
                  onClick={() => setAudioChecked(playTestTone() || true)}
                  className="cursor-pointer rounded-lg border border-edge bg-sunken px-3 py-1.5 text-xs font-bold text-ink hover:bg-paper"
                >
                  {audioChecked ? '✓ Đã phát âm báo chuẩn' : '🔊 Phát âm thanh thử'}
                </button>
              </div>

              <div className="flex flex-col justify-between gap-2 rounded-xl border border-line bg-surface p-3">
                <div>
                  <div className="text-xs font-extrabold uppercase tracking-wider text-primary">
                    2. Kiểm tra Micro thu âm
                  </div>
                  <p className="mt-1 text-xs text-muted">
                    Dành cho phần thi Speaking ghi âm tự động WebM/Opus.
                  </p>
                </div>
                <button
                  type="button"
                  data-testid="btn-test-mic"
                  onClick={() => void checkMicrophone()}
                  className="cursor-pointer rounded-lg border border-edge bg-sunken px-3 py-1.5 text-xs font-bold text-ink hover:bg-paper"
                >
                  {micStatus === 'ok'
                    ? '✓ Micro sẵn sàng hoạt động'
                    : micStatus === 'unavailable'
                      ? '⚠️ Chưa cấp quyền Micro (vẫn thi L/R/W được)'
                      : '🎙️ Kiểm tra quyền Micro'}
                </button>
              </div>
            </div>

            {/* Official Rules Summary */}
            <div className="rounded-xl border border-warning/30 bg-warning-bg p-3 text-xs text-warning">
              <strong>Quy chế phòng thi thật:</strong> Khi chuyển sang phần thi tiếp theo, bạn không thể quay lại phần trước. Mọi đáp án được tự động đồng bộ về PostgreSQL ngay cả khi chập chờn mạng.
            </div>
          </div>
        )}
      </Dialog>
    </div>
  );
}
