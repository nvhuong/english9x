import { useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useSearchParams } from 'react-router-dom';
import { useAuthStore } from '../../app/stores/auth';
import { Badge, Button, cn } from '../../design';
import { FormattedPassage } from '../exam/FormattedPassage';
import { QuestionInput } from '../exam/QuestionInput';
import { ZoomableImage } from '../exam/ZoomableImage';
import { EXAM_CATALOG_ORDER, examUiMeta } from '../exam/examMeta';
import { countWords, isAnswered, optionsOf } from '../exam/kinds';
import type { InteractionKind, Json } from '../exam/types';
import { PracticeAudioPlayer } from './PracticeAudioPlayer';
import {
  AiPackageRequiredError,
  aiGradePracticeExercise,
  checkPracticeExercise,
  fetchNotebookExercises,
  fetchNotebookSummary,
  fetchPracticeExercises,
  fetchPracticeTypes,
  toggleQuestionBookmark,
  type NotebookSummary,
  type PracticeAiGradeResult,
  type PracticeCheckResult,
  type PracticeExerciseView,
  type PracticeTypeSummary,
} from './practiceApi';
import { ExamStudyToolkit } from './ExamStudyToolkit';
import { ToeicStudyToolkit } from './ToeicStudyToolkit';

const EXAMS = [
  { code: '', labelKey: 'filters.allExams' },
  ...EXAM_CATALOG_ORDER.map((code) => {
    const m = examUiMeta(code);
    return { code, label: `${m.icon} ${m.shortLabel}` };
  }),
] as const;

const SKILLS = [
  { code: '', labelKey: 'filters.allSkills' },
  { code: 'LISTENING', label: 'Listening' },
  { code: 'READING', label: 'Reading' },
  { code: 'WRITING', label: 'Writing' },
  { code: 'SPEAKING', label: 'Speaking' },
] as const;

const KIND_LABEL: Record<InteractionKind, string> = {
  MCQ_SINGLE: 'Trắc nghiệm 1 đáp án',
  MCQ_MULTI: 'Trắc nghiệm nhiều đáp án',
  GAP_SELECT: 'Chọn từ/câu điền chỗ trống',
  GAP_TYPED: 'Gõ từ điền chỗ trống',
  MATCHING: 'Ghép nối thông tin / tiêu đề',
  TRUE_FALSE_NG: 'True / False / Not Given',
  YES_NO_NG: 'Yes / No / Not Given',
  LABEL_DIAGRAM: 'Dán nhãn bản đồ / sơ đồ',
  SHORT_ANSWER: 'Trả lời ngắn',
  ORDERING: 'Sắp xếp thứ tự quy trình',
  ESSAY: 'Viết học thuật (Essay)',
  SPEAKING_RESPONSE: 'Phản xạ Nói (Speaking)',
};

function recommendedSecondsFor(ex: PracticeExerciseView): number {
  if (ex.typeCode === 'TOEIC_P5_INCOMPLETE_SENTENCE' || ex.typeCode === 'APTIS_R_GRAMMAR_VOCAB') return 35;
  if (ex.interactionKind === 'ESSAY') {
    const mw = typeof ex.content.minWords === 'number' ? ex.content.minWords : 150;
    return mw >= 220 ? 2400 : mw >= 100 ? 1200 : 480;
  }
  if (ex.interactionKind === 'SPEAKING_RESPONSE') {
    const prep = typeof ex.content.prepareSeconds === 'number' ? ex.content.prepareSeconds : 30;
    const spk = typeof ex.content.speakSeconds === 'number' ? ex.content.speakSeconds : 90;
    return prep + spk;
  }
  if (
    ex.interactionKind === 'MATCHING' ||
    ex.interactionKind === 'ORDERING' ||
    ex.interactionKind === 'MCQ_MULTI' ||
    ex.interactionKind === 'GAP_TYPED'
  ) {
    return 150;
  }
  return 90;
}

function fmtMmSs(totalSec: number): string {
  const abs = Math.max(0, Math.floor(Math.abs(totalSec)));
  const m = Math.floor(abs / 60);
  const s = abs % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

function PracticeCountdownBar({
  targetSec,
  frozen,
  onTickElapsed,
}: {
  targetSec: number;
  frozen: boolean;
  onTickElapsed?: (sec: number) => void;
}) {
  const [elapsed, setElapsed] = useState(0);
  const [paused, setPaused] = useState(false);
  const [mode, setMode] = useState<'countdown' | 'stopwatch'>('countdown');

  useEffect(() => {
    if (frozen || paused) return;
    const id = setInterval(() => {
      setElapsed((prev) => {
        const next = prev + 1;
        onTickElapsed?.(next);
        return next;
      });
    }, 1000);
    return () => clearInterval(id);
  }, [frozen, paused, onTickElapsed]);

  const remaining = targetSec - elapsed;
  const pct = Math.max(0, Math.min(100, (Math.max(0, remaining) / Math.max(1, targetSec)) * 100));
  const isOver = remaining <= 0;
  const isLow = !isOver && remaining <= Math.min(20, Math.ceil(targetSec * 0.25));

  return (
    <div
      data-testid="practice-timer-bar"
      className={cn(
        'flex flex-col gap-2 rounded-xl border px-3.5 py-2.5 transition-colors sm:rounded-2xl sm:px-4 sm:py-3',
        frozen
          ? 'border-success/35 bg-success-bg/50'
          : isOver
            ? 'border-clock-danger-bg bg-danger-bg'
            : isLow
              ? 'border-clock-warn bg-clock-warn-bg'
              : 'border-line bg-sunken/75',
      )}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2.5">
          <div
            role="timer"
            aria-label="Bộ đếm giờ bài tập"
            data-testid="practice-timer"
            data-mode={mode}
            data-elapsed-sec={elapsed}
            data-remaining-sec={Math.max(0, remaining)}
            className="flex items-center gap-2"
          >
            <span
              aria-hidden="true"
              className={cn(
                'size-2.5 rounded-full',
                frozen ? 'bg-mint' : isOver ? 'bg-danger motion-safe:animate-ping' : 'bg-accent motion-safe:animate-pulse',
              )}
            />
            <span className="text-xs font-extrabold uppercase tracking-wider text-muted">
              {frozen
                ? '⚡ Thời gian giải:'
                : mode === 'countdown'
                  ? isOver
                    ? '⏰ Quá giờ khuyến nghị:'
                    : '⏳ Đếm ngược chuẩn thi:'
                  : '⏱️ Bấm giờ tốc độ:'}
            </span>
            <time
              className={cn(
                'font-mono text-lg font-black tabular-nums sm:text-xl',
                frozen ? 'text-mint' : isOver ? 'text-danger' : isLow ? 'text-clock-warn' : 'text-primary',
              )}
            >
              {frozen
                ? fmtMmSs(elapsed)
                : mode === 'countdown'
                  ? isOver
                    ? `+${fmtMmSs(-remaining)}`
                    : fmtMmSs(remaining)
                  : fmtMmSs(elapsed)}
            </time>
          </div>
          <span className="rounded-lg border border-line bg-surface px-2 py-0.5 font-mono text-[11px] font-bold text-muted">
            Mục tiêu: {fmtMmSs(targetSec)}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            data-testid="practice-timer-mode"
            onClick={() => setMode((m) => (m === 'countdown' ? 'stopwatch' : 'countdown'))}
            className="cursor-pointer rounded-lg border border-edge bg-surface px-2.5 py-1 text-xs font-bold text-ink hover:bg-paper"
          >
            {mode === 'countdown' ? 'Đổi sang Bấm giờ ↑' : 'Đổi sang Đếm ngược ↓'}
          </button>
          {!frozen && (
            <button
              type="button"
              data-testid="practice-timer-pause"
              aria-pressed={paused}
              onClick={() => setPaused((p) => !p)}
              className="cursor-pointer rounded-lg border border-edge bg-surface px-2.5 py-1 text-xs font-bold text-ink hover:bg-paper"
            >
              {paused ? '▶ Tiếp tục' : '⏸ Tạm dừng'}
            </button>
          )}
          {!frozen && (
            <button
              type="button"
              data-testid="practice-timer-reset"
              onClick={() => {
                setElapsed(0);
                setPaused(false);
                onTickElapsed?.(0);
              }}
              className="cursor-pointer rounded-lg border border-line bg-surface px-2.5 py-1 text-xs font-bold text-muted hover:text-ink"
            >
              ↺ Đặt lại
            </button>
          )}
        </div>
      </div>

      {mode === 'countdown' && (
        <div className="h-1.5 w-full overflow-hidden rounded-full bg-surface" aria-hidden="true">
          <div
            className={cn(
              'h-full rounded-full transition-all duration-300',
              frozen ? 'bg-mint' : isOver ? 'bg-danger' : isLow ? 'bg-clock-warn' : 'bg-primary',
            )}
            style={{ width: `${pct.toFixed(1)}%` }}
          />
        </div>
      )}
    </div>
  );
}

export default function PracticeArenaPage() {
  const { t } = useTranslation('practice');
  const [searchParams, setSearchParams] = useSearchParams();
  const authStatus = useAuthStore((s) => s.status);
  const isAuthed = authStatus === 'authenticated';

  const isNotebookMode = searchParams.get('mode') === 'notebook';
  const notebookFilter = (searchParams.get('filter')?.toUpperCase() || 'WRONG') as 'WRONG' | 'BOOKMARKED' | 'MASTERED' | 'ALL';
  const sectionFilter = searchParams.get('section') ?? '';
  const attemptFilter = searchParams.get('attemptId') ?? '';

  const examFilter = searchParams.get('exam') ?? '';
  const skillFilter = searchParams.get('skill') ?? '';
  const typeFilter = searchParams.get('type') ?? '';

  const filterKey = isNotebookMode
    ? `NB|${examFilter}|${sectionFilter}|${typeFilter}|${notebookFilter}|${attemptFilter}|${isAuthed}`
    : `BANK|${examFilter}|${skillFilter}|${typeFilter}`;
  const [types, setTypes] = useState<PracticeTypeSummary[]>([]);
  const [nbSummary, setNbSummary] = useState<NotebookSummary | null>(null);
  const [nbRefreshSeq, setNbRefreshSeq] = useState(0);
  const [bookmarks, setBookmarks] = useState<Record<string, boolean>>({});
  const [notes, setNotes] = useState<Record<string, string>>({});
  const [noteOpenId, setNoteOpenId] = useState<string | null>(null);
  const [savingStarId, setSavingStarId] = useState<string | null>(null);
  const [loaded, setLoaded] = useState<{ key: string; list: PracticeExerciseView[]; error: boolean } | null>(null);
  const loading = loaded?.key !== filterKey;
  const loadError = loaded?.key === filterKey && loaded.error;
  const exercises = useMemo(
    () => (loaded?.key === filterKey ? loaded.list : []),
    [loaded, filterKey],
  );

  const [activeIndex, setActiveIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<string, Json>>({});
  const [verdicts, setVerdicts] = useState<Record<string, PracticeCheckResult>>({});
  const [solveSeconds, setSolveSeconds] = useState<Record<string, number>>({});
  const [retrySeq, setRetrySeq] = useState(0);
  const [checkingId, setCheckingId] = useState<string | null>(null);
  const [checkError, setCheckError] = useState<string | null>(null);

  useEffect(() => {
    const ctrl = new AbortController();
    fetchPracticeTypes(ctrl.signal)
      .then(setTypes)
      .catch(() => {
        /* handled by exercises load state */
      });
    return () => ctrl.abort();
  }, []);

  useEffect(() => {
    if (!isAuthed) return;
    const ctrl = new AbortController();
    fetchNotebookSummary(examFilter || undefined, ctrl.signal)
      .then(setNbSummary)
      .catch(() => undefined);
    return () => ctrl.abort();
  }, [isAuthed, examFilter, nbRefreshSeq]);

  useEffect(() => {
    const ctrl = new AbortController();
    const promise = isNotebookMode
      ? fetchNotebookExercises(
          {
            examCode: examFilter || undefined,
            sectionCode: sectionFilter || undefined,
            typeCode: typeFilter || undefined,
            filter: notebookFilter,
            attemptId: attemptFilter || undefined,
            limit: 120,
          },
          ctrl.signal,
        )
      : fetchPracticeExercises(
          {
            examCode: examFilter || undefined,
            skill: skillFilter || undefined,
            typeCode: typeFilter || undefined,
            limit: 100,
          },
          ctrl.signal,
        );
    promise
      .then((list) => {
        setLoaded({ key: filterKey, list, error: false });
        setActiveIndex(0);
      })
      .catch((err: unknown) => {
        if (err instanceof DOMException && err.name === 'AbortError') return;
        setLoaded({ key: filterKey, list: [], error: true });
      });
    return () => ctrl.abort();
  }, [isNotebookMode, examFilter, sectionFilter, skillFilter, typeFilter, notebookFilter, attemptFilter, filterKey]);

  const visibleTypes = useMemo(
    () =>
      types.filter(
        (tp) =>
          (!examFilter || tp.examCode === examFilter) &&
          (!skillFilter || tp.skill === skillFilter),
      ),
    [types, examFilter, skillFilter],
  );

  const totalExams = useMemo(() => new Set(types.map((x) => x.examCode)).size, [types]);
  const totalTypes = types.length;
  const distinctKinds = useMemo(() => new Set(types.map((x) => x.interactionKind)).size, [types]);
  const totalDbExercises = useMemo(() => types.reduce((acc, x) => acc + x.exerciseCount, 0), [types]);
  const [showTypeGrid, setShowTypeGrid] = useState(false);
  const [showListeningHint, setShowListeningHint] = useState(false);

  const updateFilter = (next: { exam?: string; skill?: string; type?: string }) => {
    const sp = new URLSearchParams(searchParams);
    if (next.exam !== undefined) {
      if (next.exam) sp.set('exam', next.exam);
      else sp.delete('exam');
      sp.delete('type');
    }
    if (next.skill !== undefined) {
      if (next.skill) sp.set('skill', next.skill);
      else sp.delete('skill');
      sp.delete('type');
    }
    if (next.type !== undefined) {
      if (next.type) sp.set('type', next.type);
      else sp.delete('type');
    }
    setSearchParams(sp, { replace: true });
  };

  const current = exercises[activeIndex];
  const siblingGroup = useMemo(() => {
    if (!current?.groupVersionId || current.examCode !== 'TOEIC' || !/^TOEIC_P[3467]_/.test(current.typeCode)) {
      return [];
    }
    const members = exercises
      .map((ex, idx) => ({ ex, idx }))
      .filter((item) => item.ex.groupVersionId === current.groupVersionId);
    return members.length > 1 ? members : [];
  }, [current, exercises]);
  const isGroupedSet = siblingGroup.length > 1;

  const rawAnswer = current ? answers[current.versionId] : undefined;
  const effectiveAnswer: Json | undefined =
    current && current.interactionKind === 'ORDERING' && rawAnswer === undefined
      ? optionsOf(current.content.items).map((i) => i.key)
      : rawAnswer;
  const verdict = current ? verdicts[current.versionId] : undefined;
  const allGroupChecked = isGroupedSet && siblingGroup.every((m) => Boolean(verdicts[m.ex.versionId]));
  const anyGroupAnswered = isGroupedSet && siblingGroup.some((m) => isAnswered(answers[m.ex.versionId]));
  const canSubmit = isGroupedSet ? anyGroupAnswered : current ? isAnswered(effectiveAnswer) : false;
  const prevExerciseIdx = isGroupedSet ? siblingGroup[0]!.idx - 1 : activeIndex - 1;
  const nextExerciseIdx = isGroupedSet ? siblingGroup[siblingGroup.length - 1]!.idx + 1 : activeIndex + 1;
  const [aiGradingId, setAiGradingId] = useState<string | null>(null);
  const [aiResults, setAiResults] = useState<Record<string, PracticeAiGradeResult>>({});
  const [aiLockedIds, setAiLockedIds] = useState<Record<string, string>>({});
  const aiResult = current ? aiResults[current.versionId] : undefined;
  const aiLockedMsg = current ? aiLockedIds[current.versionId] : undefined;

  const gradeCurrentWithAi = async () => {
    if (!current || typeof rawAnswer !== 'string' || !rawAnswer.trim()) return;
    setAiGradingId(current.versionId);
    setCheckError(null);
    try {
      const res = await aiGradePracticeExercise(current.versionId, rawAnswer);
      setAiResults((prev) => ({ ...prev, [current.versionId]: res }));
      setAiLockedIds((prev) => {
        const next = { ...prev };
        delete next[current.versionId];
        return next;
      });
    } catch (err) {
      if (err instanceof AiPackageRequiredError) {
        setAiLockedIds((prev) => ({ ...prev, [current.versionId]: err.message }));
      } else {
        setCheckError(err instanceof Error ? err.message : 'Không chấm được bài bằng AI.');
      }
    } finally {
      setAiGradingId(null);
    }
  };

  const submitCurrent = async () => {
    if (!current || !canSubmit) return;
    setCheckingId(current.versionId);
    setCheckError(null);
    try {
      if (isGroupedSet) {
        const results = await Promise.all(
          siblingGroup
            .filter((m) => isAnswered(answers[m.ex.versionId]))
            .map(async (m) => [m.ex.versionId, await checkPracticeExercise(m.ex.versionId, answers[m.ex.versionId]!)] as const),
        );
        setVerdicts((prev) => {
          const next = { ...prev };
          for (const [id, res] of results) next[id] = res;
          return next;
        });
      } else if (effectiveAnswer !== undefined) {
        const res = await checkPracticeExercise(current.versionId, effectiveAnswer);
        setVerdicts((prev) => ({ ...prev, [current.versionId]: res }));
      }
      if (isAuthed) setNbRefreshSeq((s) => s + 1);
    } catch {
      setCheckError(t('workspace.error'));
    } finally {
      setCheckingId(null);
    }
  };

  const setArenaMode = (mode: 'bank' | 'notebook', extra?: Record<string, string>) => {
    const sp = new URLSearchParams(searchParams);
    if (mode === 'notebook') {
      sp.set('mode', 'notebook');
      if (!sp.get('filter')) sp.set('filter', 'WRONG');
    } else {
      sp.delete('mode');
      sp.delete('filter');
      sp.delete('section');
      sp.delete('attemptId');
    }
    if (extra) {
      for (const [k, v] of Object.entries(extra)) {
        if (v) sp.set(k, v);
        else sp.delete(k);
      }
    }
    setSearchParams(sp, { replace: true });
  };

  const isCurrentBookmarked = current ? (bookmarks[current.versionId] ?? Boolean(current.bookmarked)) : false;
  const currentNote = current ? (notes[current.versionId] ?? current.note ?? '') : '';

  const handleToggleBookmark = async (nextStar?: boolean, nextNote?: string) => {
    if (!current || !isAuthed) return;
    setSavingStarId(current.versionId);
    try {
      const res = await toggleQuestionBookmark(
        current.versionId,
        nextStar ?? !isCurrentBookmarked,
        nextNote !== undefined ? nextNote : undefined,
      );
      setBookmarks((prev) => ({ ...prev, [current.versionId]: res.bookmarked }));
      if (res.note !== undefined) {
        setNotes((prev) => ({ ...prev, [current.versionId]: res.note ?? '' }));
      }
      setNbRefreshSeq((s) => s + 1);
    } catch {
      /* ignore */
    } finally {
      setSavingStarId(null);
    }
  };

  const retryCurrent = () => {
    if (!current) return;
    const idsToReset = isGroupedSet ? siblingGroup.map((m) => m.ex.versionId) : [current.versionId];
    setVerdicts((prev) => {
      const copy = { ...prev };
      for (const id of idsToReset) delete copy[id];
      return copy;
    });
    setAnswers((prev) => {
      const copy = { ...prev };
      for (const id of idsToReset) delete copy[id];
      return copy;
    });
    setRetrySeq((n) => n + 1);
  };

  return (
    <div className="flex flex-col gap-5 pb-10">
      {/* 1. COMPACT SINGLE-CARD CONTROL BAR (CALM MONOCHROME + MOBILE/IPAD SWIPEABLE FILTERS) */}
      <section aria-label={t('filters.type')} className="bg-genz-hero-card flex flex-col gap-3.5 rounded-2xl border border-line p-4 shadow-card sm:rounded-3xl sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="mb-2 inline-flex flex-wrap items-center gap-1.5 rounded-2xl border border-line bg-sunken/80 p-1">
              <button
                type="button"
                data-testid="tab-practice-bank"
                aria-pressed={!isNotebookMode}
                onClick={() => setArenaMode('bank')}
                className={cn(
                  'cursor-pointer rounded-xl px-3 py-1.5 text-xs font-extrabold transition-colors',
                  !isNotebookMode ? 'bg-primary text-on-primary shadow-2xs' : 'text-ink hover:bg-surface',
                )}
              >
                🎯 Ngân hàng câu hỏi
              </button>
              {(isAuthed || isNotebookMode) && (
                <button
                  type="button"
                  data-testid="tab-mistake-notebook"
                  aria-pressed={isNotebookMode}
                  onClick={() => setArenaMode('notebook')}
                  className={cn(
                    'inline-flex cursor-pointer items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-extrabold transition-colors',
                    isNotebookMode ? 'bg-primary text-on-primary shadow-2xs' : 'text-ink hover:bg-surface',
                  )}
                >
                  <span>📕 Sổ tay câu sai &amp; Đánh dấu ⭐</span>
                  {nbSummary && (nbSummary.wrongActive + nbSummary.bookmarkedCount > 0) && (
                    <span
                      data-testid="notebook-badge-count"
                      className={cn(
                        'rounded-full px-1.5 py-0.5 font-mono text-[10px] font-black',
                        isNotebookMode ? 'bg-surface/20 text-on-primary' : 'bg-danger-bg text-danger',
                      )}
                    >
                      {nbSummary.wrongActive > 0 ? `${nbSummary.wrongActive} sai` : `${nbSummary.bookmarkedCount} ★`}
                    </span>
                  )}
                </button>
              )}
            </div>
            <h1 className="font-sans text-xl font-black tracking-tight text-ink sm:text-3xl">
              {isNotebookMode ? 'Sổ Tay Câu Sai & Ôn Tập Trọng Tâm' : t('hero.title')}
            </h1>
            <p className="mt-0.5 text-xs text-muted sm:text-sm">
              {isNotebookMode
                ? 'Tự động gom mọi câu làm sai từ Phòng thi ảo & Đấu trường luyện tập — làm đúng lại để xoá điểm mù kiến thức.'
                : 'Chọn kỳ thi hoặc dạng bài để luyện bấm giờ và nhận giải thích ngay lập tức.'}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-1.5 text-xs font-semibold">
            <span className="inline-flex items-center gap-1 rounded-xl border border-line bg-sunken px-2.5 py-1 text-ink">
              <strong data-testid="stat-exam-count" className="font-black text-ink">{totalExams}</strong>
              <span className="text-muted">kỳ thi</span>
            </span>
            <span className="inline-flex items-center gap-1 rounded-xl border border-line bg-sunken px-2.5 py-1 text-ink">
              <strong data-testid="stat-type-count" className="font-black text-ink">{totalTypes}</strong>
              <span className="text-muted">dạng bài</span>
            </span>
            <span className="inline-flex items-center gap-1 rounded-xl border border-line bg-sunken px-2.5 py-1 text-ink">
              <strong data-testid="stat-kind-count" className="font-black text-ink">{distinctKinds}</strong>
              <span className="text-muted">tương tác</span>
            </span>
            <span className="inline-flex items-center gap-1 rounded-xl border border-line bg-sunken px-2.5 py-1 text-ink">
              <strong data-testid="stat-exercise-count" className="font-black text-ink">{totalDbExercises}</strong>
              <span className="text-muted">câu hỏi</span>
            </span>
          </div>
        </div>

        {/* Horizontal Swipeable Exam + Skill Filter Rows on Mobile, Clean Wrap on Desktop */}
        <div className="flex flex-col gap-2 border-t border-line pt-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="no-scrollbar flex flex-nowrap items-center gap-1.5 overflow-x-auto pb-0.5 sm:flex-wrap">
            {EXAMS.map((ex) => {
              const active = examFilter === ex.code;
              return (
                <button
                  key={ex.code || 'all'}
                  type="button"
                  aria-pressed={active}
                  onClick={() => updateFilter({ exam: ex.code })}
                  className={cn(
                    'shrink-0 cursor-pointer whitespace-nowrap rounded-xl border px-3 py-1.5 text-xs font-bold transition-colors',
                    active
                      ? 'border-primary bg-primary text-on-primary shadow-xs'
                      : 'border-line bg-surface text-ink hover:border-primary/50 hover:bg-sunken',
                  )}
                >
                  {'labelKey' in ex ? t(ex.labelKey) : ex.label}
                </button>
              );
            })}
          </div>

          <div className="no-scrollbar flex flex-nowrap items-center gap-1.5 overflow-x-auto pb-0.5 sm:flex-wrap">
            {SKILLS.map((sk) => {
              const active = skillFilter === sk.code;
              return (
                <button
                  key={sk.code || 'all'}
                  type="button"
                  aria-pressed={active}
                  onClick={() => updateFilter({ skill: sk.code })}
                  className={cn(
                    'shrink-0 cursor-pointer whitespace-nowrap rounded-xl border px-2.5 py-1.5 text-xs font-bold transition-colors',
                    active
                      ? 'border-primary bg-primary text-on-primary shadow-xs'
                      : 'border-line bg-surface text-ink hover:border-primary/50 hover:bg-sunken',
                  )}
                >
                  {'labelKey' in sk ? t(sk.labelKey) : sk.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Fast 1-Line Type Selector Dropdown + Optional Visual Chip Browser */}
        <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
          <div className="flex min-w-0 flex-1 flex-col gap-1.5 sm:flex-row sm:items-center sm:gap-2">
            <label htmlFor="practice-type-select" className="shrink-0 text-xs font-bold text-muted">
              Dạng bài ({visibleTypes.length}):
            </label>
            <select
              id="practice-type-select"
              value={typeFilter}
              onChange={(e) => updateFilter({ type: e.target.value })}
              className="w-full min-w-0 flex-1 rounded-xl border border-line bg-surface px-3 py-2 text-xs font-semibold text-ink sm:max-w-md"
            >
              <option value="">🎲 Tất cả dạng phù hợp ({visibleTypes.length} dạng)</option>
              {visibleTypes.map((tp) => (
                <option key={tp.code} value={tp.code}>
                  [{tp.examCode} {tp.sectionCode}] {tp.name} ({tp.exerciseCount} câu)
                </option>
              ))}
            </select>
            {typeFilter && (
              <button
                type="button"
                onClick={() => updateFilter({ type: '' })}
                className="self-start cursor-pointer text-xs font-bold text-primary underline sm:self-auto"
              >
                Xoá lọc dạng
              </button>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {exercises.length > 1 && (
              <button
                type="button"
                onClick={() => setActiveIndex((i) => (i + 1) % exercises.length)}
                className="cursor-pointer rounded-xl border border-line bg-surface px-3 py-1.5 text-xs font-bold text-ink transition-colors hover:border-primary/50 hover:bg-sunken"
              >
                🎲 Đổi câu khác
              </button>
            )}
            <button
              type="button"
              aria-expanded={showTypeGrid}
              onClick={() => setShowTypeGrid((v) => !v)}
              className="cursor-pointer rounded-xl border border-line bg-surface px-3 py-1.5 text-xs font-semibold text-muted transition-colors hover:text-ink"
            >
              {showTypeGrid ? 'Thu gọn bảng dạng ▴' : `Bảng dạng bài (${visibleTypes.length}) ▾`}
            </button>
          </div>
        </div>

        {showTypeGrid && (
          <div data-testid="practice-type-grid" className="flex max-h-40 flex-wrap gap-1.5 overflow-y-auto border-t border-line/70 pt-3 pr-1">
            {visibleTypes.map((tp) => {
              const active = typeFilter === tp.code;
              return (
                <button
                  key={tp.code}
                  type="button"
                  data-type-code={tp.code}
                  aria-pressed={active}
                  onClick={() => updateFilter({ type: active ? '' : tp.code })}
                  className={cn(
                    'flex cursor-pointer items-center gap-1.5 rounded-xl border px-2.5 py-1 text-left text-xs font-bold transition-all',
                    active
                      ? 'border-primary bg-primary text-on-primary shadow-xs'
                      : 'border-line bg-surface text-ink hover:border-primary hover:bg-sunken',
                  )}
                >
                  <span
                    className={cn(
                      'rounded px-1.5 py-0.5 text-[10px] font-black',
                      active ? 'bg-surface/20 text-on-primary' : examUiMeta(tp.examCode).pillActiveClass,
                    )}
                  >
                    {tp.examCode} {tp.sectionCode}
                  </span>
                  <span>{tp.name}</span>
                </button>
              );
            })}
          </div>
        )}
      </section>

      {/* 1A-NB. MISTAKE NOTEBOOK FILTER BAR (WRONG / BOOKMARKED / MASTERED + PART CHIPS) */}
      {isNotebookMode && (
        <section
          data-testid="mistake-notebook-panel"
          className="flex flex-col gap-3 rounded-2xl border border-line bg-surface p-4 shadow-2xs sm:rounded-3xl sm:p-5"
        >
          {!isAuthed ? (
            <div className="flex flex-wrap items-center justify-between gap-3 text-sm">
              <span className="font-semibold text-ink">Hãy đăng nhập để mở Sổ tay câu sai &amp; danh sách câu hỏi đã lưu của bạn.</span>
              <Button asChild size="sm" variant="primary">
                <Link to="/login">Đăng nhập ngay →</Link>
              </Button>
            </div>
          ) : (
            <>
              {attemptFilter && (
                <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-primary/30 bg-sunken px-3.5 py-2 text-xs font-bold text-ink">
                  <span>🎯 Đang luyện lại riêng các câu làm sai của ca thi #{attemptFilter.slice(0, 8).toUpperCase()}</span>
                  <button
                    type="button"
                    onClick={() => setArenaMode('notebook', { attemptId: '' })}
                    className="cursor-pointer text-primary underline"
                  >
                    Xem toàn bộ Sổ tay tất cả ca thi
                  </button>
                </div>
              )}
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-1.5">
                  {(
                    [
                      { id: 'WRONG', label: `❌ Cần làm lại (${nbSummary?.wrongActive ?? 0})` },
                      { id: 'BOOKMARKED', label: `⭐ Đã lưu sao (${nbSummary?.bookmarkedCount ?? 0})` },
                      { id: 'MASTERED', label: `✅ Đã khắc phục (${nbSummary?.masteredCount ?? 0})` },
                      { id: 'ALL', label: '📋 Tất cả Sổ tay' },
                    ] as const
                  ).map((tab) => (
                    <button
                      key={tab.id}
                      type="button"
                      data-testid={`nb-filter-${tab.id}`}
                      aria-pressed={notebookFilter === tab.id}
                      onClick={() => setArenaMode('notebook', { filter: tab.id })}
                      className={cn(
                        'cursor-pointer rounded-xl border px-3 py-1.5 text-xs font-extrabold transition-colors',
                        notebookFilter === tab.id
                          ? 'border-primary bg-primary text-on-primary shadow-2xs'
                          : 'border-line bg-paper text-ink hover:border-primary/40',
                      )}
                    >
                      {tab.label}
                    </button>
                  ))}
                </div>
                <Link to="/results/weakness" className="text-xs font-bold text-primary no-underline hover:underline">
                  📊 Xem Radar điểm yếu →
                </Link>
              </div>

              {nbSummary && nbSummary.buckets.length > 0 && (
                <div className="no-scrollbar flex flex-nowrap items-center gap-1.5 overflow-x-auto border-t border-line pt-2.5 sm:flex-wrap">
                  <span className="shrink-0 text-xs font-bold text-muted">Lọc nhanh theo Part:</span>
                  <button
                    type="button"
                    aria-pressed={sectionFilter === ''}
                    onClick={() => setArenaMode('notebook', { section: '', type: '' })}
                    className={cn(
                      'shrink-0 cursor-pointer rounded-lg border px-2.5 py-1 text-xs font-bold',
                      sectionFilter === '' ? 'border-primary bg-primary text-on-primary' : 'border-line bg-surface text-ink',
                    )}
                  >
                    Tất cả
                  </button>
                  {Array.from(
                    nbSummary.buckets.reduce((acc, b) => {
                      const prev = acc.get(b.sectionCode) ?? { wrong: 0, starred: 0 };
                      acc.set(b.sectionCode, {
                        wrong: prev.wrong + b.wrongActive,
                        starred: prev.starred + b.bookmarkedCount,
                      });
                      return acc;
                    }, new Map<string, { wrong: number; starred: number }>()),
                  ).map(([sec, counts]) => (
                    <button
                      key={sec}
                      type="button"
                      data-testid={`nb-section-${sec}`}
                      aria-pressed={sectionFilter === sec}
                      onClick={() => setArenaMode('notebook', { section: sectionFilter === sec ? '' : sec, type: '' })}
                      className={cn(
                        'shrink-0 cursor-pointer rounded-lg border px-2.5 py-1 text-xs font-bold',
                        sectionFilter === sec
                          ? 'border-primary bg-primary text-on-primary'
                          : 'border-line bg-surface text-ink hover:border-primary/40',
                      )}
                    >
                      {sec} ({counts.wrong > 0 ? `${counts.wrong} sai` : `${counts.starred} ★`})
                    </button>
                  ))}
                </div>
              )}
            </>
          )}
        </section>
      )}

      {/* 1B. DEDICATED CERTIFICATE STUDY TOOLKIT (PART QUICK-JUMP BAR + RUBRIC & VOCAB/TRAP HANDBOOK FOR ALL 6 EXAMS) */}
      {(() => {
        const activeExam = examFilter || current?.examCode || '';
        if (activeExam === 'TOEIC') {
          return (
            <ToeicStudyToolkit
              activeTypeCode={typeFilter}
              onSelectType={(tp, sk) => {
                const sp = new URLSearchParams(searchParams);
                sp.set('exam', 'TOEIC');
                if (sk) sp.set('skill', sk);
                else sp.delete('skill');
                if (tp) sp.set('type', tp);
                else sp.delete('type');
                setSearchParams(sp, { replace: true });
              }}
            />
          );
        }
        if (activeExam) {
          return (
            <ExamStudyToolkit
              examCode={activeExam}
              activeTypeCode={typeFilter}
              onSelectType={(tp, sk) => {
                const sp = new URLSearchParams(searchParams);
                sp.set('exam', activeExam);
                if (sk) sp.set('skill', sk);
                else sp.delete('skill');
                if (tp) sp.set('type', tp);
                else sp.delete('type');
                setSearchParams(sp, { replace: true });
              }}
            />
          );
        }
        return null;
      })()}

      {/* 3. ACTIVE INTERACTIVE EXERCISE WORKSPACE */}
      {loading ? (
        <div role="status" className="card-bento flex min-h-72 flex-col items-center justify-center gap-3 rounded-3xl p-8 text-center">
          <span aria-hidden="true" className="size-3 rounded-full bg-primary motion-safe:animate-ping" />
          <p className="text-sm font-bold text-muted">{t('workspace.loading')}</p>
        </div>
      ) : loadError ? (
        <div role="alert" className="card-bento rounded-3xl p-8 text-center text-sm font-bold text-danger">
          {t('workspace.error')}
        </div>
      ) : !current ? (
        <div className="card-bento rounded-3xl p-8 text-center text-sm font-bold text-muted">
          {t('workspace.empty')}
        </div>
      ) : (
        <section
          data-testid="practice-workspace"
          data-type-code={current.typeCode}
          data-interaction-kind={current.interactionKind}
          className="card-bento flex flex-col gap-5 rounded-2xl p-4 sm:gap-6 sm:rounded-3xl sm:p-8"
        >
          {/* Header bar */}
          <div className="flex flex-wrap items-center justify-between gap-2.5 border-b border-line pb-3.5">
            <div className="flex flex-wrap items-center gap-1.5">
              <Badge tone="neutral">
                {current.examCode} • {current.sectionCode}
              </Badge>
              <Badge tone="neutral">{current.skill}</Badge>
              <Badge tone="neutral">{KIND_LABEL[current.interactionKind] ?? current.interactionKind}</Badge>
              {typeof current.wrongCount === 'number' && current.wrongCount > 0 && (
                <Badge tone={current.mastered ? 'mint' : 'danger'}>
                  {current.mastered ? '✓ Đã khắc phục' : `Từng sai ${current.wrongCount} lần`}
                </Badge>
              )}
              <span className="hidden font-mono text-xs font-semibold text-muted sm:inline">{current.typeCode}</span>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {isAuthed && (
                <>
                  <button
                    type="button"
                    data-testid="btn-practice-bookmark"
                    aria-pressed={isCurrentBookmarked}
                    disabled={savingStarId === current.versionId}
                    onClick={() => void handleToggleBookmark()}
                    className={cn(
                      'cursor-pointer rounded-xl border px-2.5 py-1 text-xs font-bold transition-colors',
                      isCurrentBookmarked
                        ? 'border-primary bg-primary text-on-primary'
                        : 'border-line bg-surface text-ink hover:border-primary/50 hover:bg-sunken',
                    )}
                  >
                    {isCurrentBookmarked ? '★ Đã lưu Sổ tay' : '☆ Lưu Sổ tay'}
                  </button>
                  <button
                    type="button"
                    data-testid="btn-practice-note"
                    aria-expanded={noteOpenId === current.versionId}
                    onClick={() => setNoteOpenId((id) => (id === current.versionId ? null : current.versionId))}
                    className="cursor-pointer rounded-xl border border-line bg-surface px-2.5 py-1 text-xs font-bold text-ink hover:bg-sunken"
                  >
                    📝 {currentNote ? 'Sửa ghi chú' : 'Ghi chú'}
                  </button>
                </>
              )}
              <span className="text-xs font-extrabold text-muted">
                {isGroupedSet
                  ? `Bộ câu ${siblingGroup[0]!.idx + 1}–${siblingGroup[siblingGroup.length - 1]!.idx + 1} / ${exercises.length}`
                  : `Bài ${activeIndex + 1} / ${exercises.length}`}
              </span>
              <Button
                variant="secondary"
                size="sm"
                disabled={prevExerciseIdx < 0}
                onClick={() => setActiveIndex(Math.max(0, prevExerciseIdx))}
              >
                {t('workspace.prev')}
              </Button>
              <Button
                variant="secondary"
                size="sm"
                disabled={nextExerciseIdx >= exercises.length}
                onClick={() => setActiveIndex(Math.min(exercises.length - 1, nextExerciseIdx))}
              >
                {t('workspace.next')}
              </Button>
            </div>
          </div>

          <h2 className="font-sans text-xl font-black text-ink sm:text-2xl">
            {isGroupedSet ? `${current.typeName} • Cụm ${siblingGroup.length} câu chuẩn ETS` : current.typeName}
          </h2>

          {isAuthed && (noteOpenId === current.versionId || Boolean(currentNote)) && (
            <div data-testid="practice-note-box" className="flex flex-col gap-2 rounded-2xl border border-line bg-sunken/70 p-3.5">
              <div className="flex items-center justify-between gap-2">
                <label htmlFor="personal-study-note" className="text-xs font-extrabold uppercase tracking-wider text-primary">
                  📝 Ghi chú Sổ tay cá nhân (từ vựng / bẫy ngữ pháp cần nhớ)
                </label>
                {noteOpenId !== current.versionId && (
                  <button
                    type="button"
                    onClick={() => setNoteOpenId(current.versionId)}
                    className="cursor-pointer text-xs font-bold text-primary underline"
                  >
                    Chỉnh sửa
                  </button>
                )}
              </div>
              {noteOpenId === current.versionId ? (
                <div className="flex flex-col gap-2 sm:flex-row">
                  <input
                    id="personal-study-note"
                    type="text"
                    value={currentNote}
                    onChange={(e) => setNotes((prev) => ({ ...prev, [current.versionId]: e.target.value }))}
                    placeholder="VD: Bẫy Part 5: approve + of / be approved by + N; Collocation: stringent safety standards..."
                    className="flex-1 rounded-xl border border-edge bg-surface px-3 py-2 text-xs text-ink"
                  />
                  <Button
                    size="sm"
                    variant="primary"
                    loading={savingStarId === current.versionId}
                    onClick={() => {
                      void handleToggleBookmark(true, currentNote).then(() => setNoteOpenId(null));
                    }}
                  >
                    Lưu vào Sổ tay
                  </Button>
                </div>
              ) : (
                <p className="text-xs font-semibold text-ink">{currentNote}</p>
              )}
            </div>
          )}

          {/* Live Exam Countdown & Speed Stopwatch Bar */}
          <PracticeCountdownBar
            key={`${current.groupVersionId ?? current.versionId}:${retrySeq}`}
            targetSec={recommendedSecondsFor(current) * (isGroupedSet ? siblingGroup.length : 1)}
            frozen={isGroupedSet ? allGroupChecked : Boolean(verdict)}
            onTickElapsed={(sec) =>
              setSolveSeconds((prev) => ({ ...prev, [current.versionId]: sec }))
            }
          />

          {/* Shared Stimulus / Passage / Audio / Diagram */}
          {(current.stimulus || current.audioUrl || current.imageUrl) && (
            <div className="flex flex-col gap-4 rounded-2xl border border-line bg-paper p-4 sm:p-5">
              {current.stimulus?.title && (
                <h3 className="font-sans text-lg font-extrabold text-ink">{current.stimulus.title}</h3>
              )}
              {current.stimulus?.instructions && (
                <p className="text-xs font-bold uppercase tracking-wide text-primary">{current.stimulus.instructions}</p>
              )}
              {(current.stimulus?.audioUrl ?? current.audioUrl) && (
                <PracticeAudioPlayer
                  src={(current.stimulus?.audioUrl ?? current.audioUrl)!}
                  label={`Audio ${current.typeName}`}
                />
              )}
              {(current.stimulus?.imageUrl ?? current.imageUrl) && (
                <ZoomableImage
                  src={(current.stimulus?.imageUrl ?? current.imageUrl)!}
                  alt={current.typeName}
                />
              )}
              {current.stimulus?.passage && (
                <div className="font-serif text-base leading-relaxed text-ink">
                  <FormattedPassage
                    passage={current.stimulus.passage}
                    activeGap={
                      typeof current.content.gapNumber === 'number' || typeof current.content.gapNumber === 'string'
                        ? current.content.gapNumber
                        : undefined
                    }
                  />
                </div>
              )}
            </div>
          )}

          {/* Question Control: Multi-Question Set Cluster (TOEIC P3/P4/P6/P7) vs Single Question */}
          {isGroupedSet ? (
            <div data-testid="practice-question-set" className="flex flex-col gap-4">
              {siblingGroup.map((member, sIdx) => {
                const mVerdict = verdicts[member.ex.versionId];
                return (
                  <div
                    key={member.ex.versionId}
                    className="flex flex-col gap-3 rounded-2xl border border-line bg-paper/60 p-4"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-mono text-xs font-extrabold text-primary">
                        Câu {sIdx + 1}/{siblingGroup.length} trong đoạn ({member.ex.sectionCode})
                      </span>
                      {mVerdict && (
                        <Badge tone={mVerdict.correct ? 'mint' : 'danger'}>
                          {mVerdict.correct ? '✓ Chính xác' : `✕ Đáp án đúng: ${mVerdict.correctAnswer}`}
                        </Badge>
                      )}
                    </div>
                    <fieldset disabled={Boolean(mVerdict) || checkingId === current.versionId} className="border-0 p-0">
                      <QuestionInput
                        kind={member.ex.interactionKind}
                        content={member.ex.content}
                        value={answers[member.ex.versionId]}
                        onChange={(val) => setAnswers((prev) => ({ ...prev, [member.ex.versionId]: val }))}
                        number={member.idx + 1}
                      />
                    </fieldset>
                    {mVerdict?.explanation && (
                      <p className="rounded-xl border border-line bg-surface px-3.5 py-2.5 text-xs leading-relaxed text-ink">
                        <strong className="text-primary">Giải thích:</strong> {mVerdict.explanation}
                      </p>
                    )}
                  </div>
                );
              })}
            </div>
          ) : (
            <fieldset disabled={Boolean(verdict) || checkingId === current.versionId} className="border-0 p-0">
              {/^TOEIC_P[12]_/.test(current.typeCode) && !verdict && (
                <div className="mb-3 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-line bg-sunken px-3.5 py-2 text-xs">
                  <span className="font-semibold text-ink">
                    🎧 Chuẩn phòng thi ETS: Đang ẩn lời thoại trên đáp án để rèn phản xạ nghe thật
                  </span>
                  <button
                    type="button"
                    data-testid="toggle-listening-script-hint"
                    aria-pressed={showListeningHint}
                    onClick={() => setShowListeningHint((v) => !v)}
                    className="cursor-pointer rounded-lg border border-line bg-surface px-2.5 py-1 font-bold text-primary transition-colors hover:bg-paper"
                  >
                    {showListeningHint ? '🙈 Ẩn gợi ý chữ' : '👁️ Gợi ý phụ đề (Người mới)'}
                  </button>
                </div>
              )}
              <QuestionInput
                kind={current.interactionKind}
                content={current.content}
                value={effectiveAnswer}
                onChange={(val) => setAnswers((prev) => ({ ...prev, [current.versionId]: val }))}
                number={activeIndex + 1}
                blindListening={/^TOEIC_P[12]_/.test(current.typeCode) && !verdict && !showListeningHint}
              />

              {current.interactionKind === 'SPEAKING_RESPONSE' && (
                <div className="mt-4 flex flex-col gap-2">
                  <label htmlFor="speaking-self-draft" className="text-sm font-bold text-ink">
                    {t('workspace.speakingDraftLabel')}
                  </label>
                  <textarea
                    id="speaking-self-draft"
                    rows={4}
                    value={typeof rawAnswer === 'string' ? rawAnswer : ''}
                    onChange={(e) => setAnswers((prev) => ({ ...prev, [current.versionId]: e.target.value }))}
                    placeholder={t('workspace.speakingDraftPlaceholder')}
                    className="w-full rounded-2xl border border-edge bg-surface p-3.5 text-sm text-ink"
                  />
                  <span className="text-xs font-semibold text-muted">
                    Số từ hiện tại: {countWords(typeof rawAnswer === 'string' ? rawAnswer : '')} từ
                  </span>
                </div>
              )}
            </fieldset>
          )}

          {/* Action buttons */}
          <div className="flex flex-wrap items-center gap-3">
            {!(isGroupedSet ? allGroupChecked : Boolean(verdict)) ? (
              <Button
                loading={checkingId === current.versionId}
                disabled={!canSubmit}
                onClick={() => void submitCurrent()}
              >
                {checkingId === current.versionId ? t('workspace.checking') : t('workspace.check')}
              </Button>
            ) : (
              <Button variant="secondary" onClick={retryCurrent}>
                {t('workspace.retry')}
              </Button>
            )}
            {!current.autoScored && (
              <Button
                variant="accent"
                data-testid="btn-practice-ai-grade"
                loading={aiGradingId === current.versionId}
                disabled={typeof rawAnswer !== 'string' || rawAnswer.trim().length === 0}
                onClick={() => void gradeCurrentWithAi()}
              >
                🤖 Chấm bằng AI Pro (Gói User)
              </Button>
            )}
          </div>

          {aiLockedMsg && (
            <div
              data-testid="practice-ai-locked"
              className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border-2 border-violet/40 bg-violet-bg/30 p-4 text-sm text-ink"
            >
              <div>
                <p className="font-extrabold text-violet">🔒 Tính năng AI gắn theo tài khoản User</p>
                <p className="mt-0.5 text-xs">{aiLockedMsg}</p>
              </div>
              <Button asChild size="sm" variant="primary">
                <Link to="/checkout?kind=AI">🤖 Mua Gói AI Toàn Tài Khoản →</Link>
              </Button>
            </div>
          )}

          {aiResult && (
            <div
              data-testid="practice-ai-feedback"
              className="flex flex-col gap-3 rounded-2xl border-2 border-violet/40 bg-violet-bg/30 p-5 text-sm text-ink"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-sans text-base font-black text-violet">
                  🤖 Kết quả chấm AI Pro · Điểm: {aiResult.band}
                </span>
                <Badge tone="mint">{aiResult.model}</Badge>
              </div>
              <div className="grid gap-2 sm:grid-cols-2">
                {Object.entries(aiResult.result)
                  .filter(([k, v]) => typeof v === 'number' && !['band', 'overallBand', 'total_score'].includes(k))
                  .map(([k, v]) => (
                    <div key={k} className="flex items-center justify-between rounded-xl border border-line bg-surface px-3 py-2 text-xs">
                      <span className="font-extrabold text-ink">{k}</span>
                      <span className="font-mono text-sm font-black text-primary">{String(v)}</span>
                    </div>
                  ))}
              </div>
              {typeof aiResult.result.feedback === 'string' && (
                <p className="whitespace-pre-line rounded-xl border border-line bg-surface p-3.5 text-sm text-ink">
                  {aiResult.result.feedback}
                </p>
              )}
            </div>
          )}

          {checkError && (
            <p role="alert" className="text-sm font-bold text-danger">
              {checkError}
            </p>
          )}

          {/* Database Verdict, Explanation, Transcript & Model Answer */}
          {isGroupedSet && allGroupChecked && verdict ? (() => {
            const groupVerdicts = siblingGroup.map((m) => verdicts[m.ex.versionId]).filter(Boolean);
            const correctCount = groupVerdicts.filter((v) => v?.correct).length;
            const totalGroup = siblingGroup.length;
            const allCorrect = correctCount === totalGroup;
            const sharedTranscript = groupVerdicts.find((v) => v?.transcript)?.transcript ?? null;
            return (
              <div
                role="status"
                data-testid="practice-verdict"
                className={cn(
                  'flex flex-col gap-3 rounded-2xl border p-5 text-sm leading-relaxed',
                  allCorrect ? 'border-success/30 bg-success-bg' : 'border-line bg-paper',
                )}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className={cn('text-base font-black', allCorrect ? 'text-success' : 'text-ink')}>
                    Kết quả chùm câu hỏi ({current.sectionCode}): Đúng {correctCount}/{totalGroup} câu
                  </p>
                  <Badge tone={allCorrect ? 'mint' : 'peach'}>
                    {correctCount} / {totalGroup} điểm
                  </Badge>
                </div>
                {sharedTranscript && (
                  <div className="rounded-xl border border-line bg-surface p-3.5 text-ink">
                    <p className="text-xs font-extrabold uppercase tracking-wider text-primary">
                      {t('workspace.transcript')}
                    </p>
                    <p className="mt-1 whitespace-pre-line font-serif">{sharedTranscript}</p>
                  </div>
                )}
              </div>
            );
          })() : !isGroupedSet && verdict && (
            <div
              role="status"
              data-testid="practice-verdict"
              className={cn(
                'flex flex-col gap-3 rounded-2xl border p-5 text-sm leading-relaxed',
                verdict.correct ? 'border-success/30 bg-success-bg' : 'border-danger/30 bg-danger-bg',
              )}
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className={cn('text-base font-black', verdict.correct ? 'text-success' : 'text-danger')}>
                  {verdict.autoScored
                    ? verdict.correct
                      ? t('workspace.correct')
                      : t('workspace.wrong')
                    : verdict.correct
                    ? t('workspace.benchmarkMet')
                    : t('workspace.benchmarkShort')}
                </p>
                <div className="flex flex-wrap items-center gap-2">
                  <Badge tone="neutral">
                    ⚡ Giải trong {fmtMmSs(solveSeconds[current.versionId] ?? 0)}
                  </Badge>
                  <Badge tone={verdict.correct ? 'mint' : 'peach'}>
                    {verdict.earned} / {verdict.maxPoints} điểm
                  </Badge>
                </div>
              </div>

              <p className="font-bold text-ink">
                {t('workspace.correctAnswer')}: <span className="font-mono text-primary">{verdict.correctAnswer}</span>
              </p>

              {verdict.newlyMastered && (
                <p
                  data-testid="notebook-mastered-banner"
                  className="rounded-xl border border-success/40 bg-surface px-3.5 py-2 text-xs font-extrabold text-success"
                >
                  🎉 Tuyệt vời! Bạn đã khắc phục thành công câu từng làm sai trong Sổ tay!
                </p>
              )}

              {verdict.explanation && (
                <div className="rounded-xl border border-line bg-surface p-3.5 text-ink">
                  <p className="text-xs font-extrabold uppercase tracking-wider text-primary">
                    {t('workspace.explanation')}
                  </p>
                  <p className="mt-1 whitespace-pre-line">{verdict.explanation}</p>
                </div>
              )}

              {verdict.transcript && (
                <div className="rounded-xl border border-line bg-surface p-3.5 text-ink">
                  <p className="text-xs font-extrabold uppercase tracking-wider text-sky">
                    {t('workspace.transcript')}
                  </p>
                  <p className="mt-1 whitespace-pre-line font-serif">{verdict.transcript}</p>
                </div>
              )}

              {verdict.sampleAnswer && (
                <div className="rounded-xl border border-line bg-surface p-3.5 text-ink">
                  <p className="text-xs font-extrabold uppercase tracking-wider text-violet">
                    {t('workspace.sampleAnswer')}
                  </p>
                  <p className="mt-1 whitespace-pre-line font-serif">{verdict.sampleAnswer}</p>
                </div>
              )}
            </div>
          )}
        </section>
      )}
    </div>
  );
}
