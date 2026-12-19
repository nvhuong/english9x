import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Badge, Button, cn } from '../../../design';
import { optionsOf, text } from '../../../features/exam/kinds';
import {
  checkPracticeExercise,
  fetchPracticeExercises,
  type PracticeCheckResult,
  type PracticeExerciseView,
} from '../../../features/practice/practiceApi';

const TONES = ['sky', 'violet', 'mint', 'peach'] as const;

function quickOptionsOf(ex: PracticeExerciseView): Array<{ key: string; text: string }> {
  if (ex.interactionKind === 'TRUE_FALSE_NG') {
    return [
      { key: 'TRUE', text: 'TRUE' },
      { key: 'FALSE', text: 'FALSE' },
      { key: 'NOT GIVEN', text: 'NOT GIVEN' },
    ];
  }
  if (ex.interactionKind === 'YES_NO_NG') {
    return [
      { key: 'YES', text: 'YES' },
      { key: 'NO', text: 'NO' },
      { key: 'NOT GIVEN', text: 'NOT GIVEN' },
    ];
  }
  return optionsOf(ex.content.options);
}

/**
 * Zero-mock interactive TOEIC/IELTS mini blitz embedded in the Learner Home hero.
 * Fetches real PUBLISHED exercises from PostgreSQL (/api/practice/exercises) and grades answers via POST /api/practice/check.
 */
export function LiveMiniQuiz() {
  const [items, setItems] = useState<PracticeExerciseView[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);
  const [index, setIndex] = useState(0);
  const [picked, setPicked] = useState<string | null>(null);
  const [checking, setChecking] = useState(false);
  const [verdict, setVerdict] = useState<PracticeCheckResult | null>(null);
  const [xp, setXp] = useState(0);
  const [streak, setStreak] = useState(0);

  useEffect(() => {
    const ctrl = new AbortController();
    fetchPracticeExercises({ autoScoredOnly: true, limit: 80 }, ctrl.signal)
      .then((all) => {
        const singleChoice = all.filter((e) => {
          const opts = quickOptionsOf(e);
          return (
            !e.audioUrl &&
            !e.imageUrl &&
            !e.stimulus?.audioUrl &&
            !e.stimulus?.imageUrl &&
            opts.length >= 3 &&
            (e.interactionKind === 'MCQ_SINGLE' ||
              e.interactionKind === 'GAP_SELECT' ||
              e.interactionKind === 'TRUE_FALSE_NG' ||
              e.interactionKind === 'YES_NO_NG') &&
            Boolean(text(e.content.stem) || text(e.content.statement))
          );
        });
        // Pick 1 representative exercise from each available exam system (TOEIC, IELTS, TOEFL, VSTEP, APTIS)
        const byExam = ['TOEIC', 'IELTS', 'TOEFL', 'VSTEP', 'APTIS'].map((code) =>
          singleChoice.filter((e) => e.examCode === code),
        );
        const mixed: PracticeExerciseView[] = [];
        for (let round = 0; round < 3 && mixed.length < 6; round++) {
          for (const bucket of byExam) {
            if (bucket[round] && mixed.length < 6) mixed.push(bucket[round]!);
          }
        }
        setItems(mixed.length > 0 ? mixed : singleChoice.slice(0, 6));
        setLoading(false);
      })
      .catch((err: unknown) => {
        if (err instanceof DOMException && err.name === 'AbortError') return;
        setLoadError(true);
        setLoading(false);
      });
    return () => ctrl.abort();
  }, []);

  if (loading) {
    return (
      <div
        data-testid="live-mini-quiz"
        className="flex min-h-72 flex-col items-center justify-center gap-3 rounded-3xl border border-line bg-surface p-6 text-center shadow-hover"
      >
        <span aria-hidden="true" className="size-3 rounded-full bg-primary motion-safe:animate-ping" />
        <p className="text-sm font-bold text-muted">Đang tải bài tập thực tế từ PostgreSQL...</p>
      </div>
    );
  }

  if (loadError || items.length === 0) {
    return (
      <div
        data-testid="live-mini-quiz"
        className="flex min-h-72 flex-col items-center justify-center gap-3 rounded-3xl border border-line bg-surface p-6 text-center shadow-hover"
      >
        <p className="text-sm font-bold text-ink">Kho bài tập thực chiến TOEIC &amp; IELTS</p>
        <p className="text-xs text-muted">Mở đấu trường bài tập để luyện trực tiếp đủ 37 dạng bài khảo thí.</p>
        <Button asChild size="sm">
          <Link to="/practice">Mở kho 37 dạng bài tập →</Link>
        </Button>
      </div>
    );
  }

  const q = items[index]!;
  const opts = quickOptionsOf(q);
  const prompt = text(q.content.stem) || text(q.content.statement);
  const tone = TONES[index % TONES.length]!;
  const isLast = index === items.length - 1;

  const choose = async (key: string) => {
    if (picked !== null || checking) return;
    setPicked(key);
    setChecking(true);
    try {
      const res = await checkPracticeExercise(q.versionId, key);
      setVerdict(res);
      if (res.correct) {
        setXp((v) => v + 50);
        setStreak((s) => s + 1);
      } else {
        setStreak(0);
      }
    } catch {
      setPicked(null);
    } finally {
      setChecking(false);
    }
  };

  const next = () => {
    setPicked(null);
    setVerdict(null);
    setIndex((i) => (i + 1) % items.length);
  };

  return (
    <div data-testid="live-mini-quiz" className="flex flex-col gap-4 rounded-3xl border border-line bg-surface p-5 shadow-hover sm:p-6">
      {/* Top bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line pb-3.5">
        <div className="flex items-center gap-2">
          <span aria-hidden="true" className="size-2.5 rounded-full bg-accent motion-safe:animate-pulse" />
          <span className="font-sans text-xs font-extrabold uppercase tracking-wider text-primary">
            Thử sức nhanh • {index + 1}/{items.length}
          </span>
        </div>
        <div className="flex items-center gap-2">
          <span className="inline-flex items-center gap-1 rounded-full bg-peach-bg px-2.5 py-0.5 text-xs font-extrabold text-peach">
            <span aria-hidden="true">🔥</span> {streak}x
          </span>
          <span className="inline-flex items-center gap-1 rounded-full bg-mint-bg px-2.5 py-0.5 font-mono text-xs font-extrabold text-mint">
            +{xp} XP
          </span>
        </div>
      </div>

      {/* Progress dots */}
      <div className="flex gap-1.5" aria-hidden="true">
        {items.map((item, i) => (
          <div
            key={item.versionId}
            className={cn(
              'h-1.5 flex-1 rounded-full transition-all duration-300',
              i < index ? 'bg-mint' : i === index ? 'bg-primary' : 'bg-sunken',
            )}
          />
        ))}
      </div>

      {/* Question tag, optional snippet & stem */}
      <div className="flex flex-col gap-2">
        <div className="flex flex-wrap items-center gap-1.5">
          <Badge tone={tone} className="w-fit">
            {q.examCode} • {q.typeName}
          </Badge>
          <Badge tone="neutral">{q.interactionKind}</Badge>
        </div>
        {q.stimulus?.passage && (
          <p className="line-clamp-3 rounded-xl border border-line bg-paper px-3 py-2 text-xs leading-relaxed text-muted">
            {q.stimulus.passage}
          </p>
        )}
        <p className="font-sans text-sm font-bold leading-snug text-ink sm:text-base">{prompt}</p>
      </div>

      {/* Options */}
      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
        {opts.map((opt) => {
          const selected = picked === opt.key;
          const showRight = verdict !== null && opt.key === verdict.correctAnswer;
          const showWrong = verdict !== null && selected && !verdict.correct;
          return (
            <button
              key={opt.key}
              type="button"
              disabled={picked !== null || checking}
              onClick={() => void choose(opt.key)}
              className={cn(
                'flex cursor-pointer items-center gap-2.5 rounded-2xl border px-3.5 py-2.5 text-left text-sm font-semibold transition-all duration-150',
                'disabled:cursor-default',
                showRight
                  ? 'border-success bg-success-bg text-success shadow-xs'
                  : showWrong
                  ? 'border-danger bg-danger-bg text-danger'
                  : 'border-line bg-paper text-ink hover:border-primary hover:bg-sunken',
              )}
            >
              <span
                className={cn(
                  'flex min-w-6 shrink-0 items-center justify-center rounded-lg px-1.5 py-0.5 text-xs font-black',
                  showRight
                    ? 'bg-success text-on-primary'
                    : showWrong
                    ? 'bg-danger text-on-accent'
                    : 'border border-line bg-surface text-primary',
                )}
              >
                {opt.key}
              </span>
              <span className="line-clamp-2">{opt.text !== opt.key ? opt.text : ''}</span>
            </button>
          );
        })}
      </div>

      {/* Instant DB verdict & next action */}
      {verdict !== null ? (
        <div
          role="status"
          className={cn(
            'flex flex-col gap-2.5 rounded-2xl border p-3.5 text-xs leading-relaxed',
            verdict.correct ? 'border-success/30 bg-success-bg text-success' : 'border-danger/30 bg-danger-bg text-danger',
          )}
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="font-extrabold">
              {verdict.correct ? 'Chuẩn đỉnh! +50 XP ✨' : `Chưa đúng! Đáp án chuẩn: ${verdict.correctAnswer}`}
            </span>
            <Button size="sm" variant={verdict.correct ? 'primary' : 'accent'} onClick={next}>
              {isLast ? 'Làm lại vòng mới' : 'Câu tiếp theo →'}
            </Button>
          </div>
          {verdict.explanation && <p className="font-medium text-ink">{verdict.explanation}</p>}
        </div>
      ) : (
        <div className="flex items-center justify-between text-xs text-muted">
          <span>{checking ? 'Đang chấm điểm từ PostgreSQL...' : 'Chọn đáp án để chấm trực tiếp từ DB'}</span>
          <Link to="/practice" className="font-bold text-primary no-underline hover:underline">
            Luyện đủ 90 dạng →
          </Link>
        </div>
      )}
    </div>
  );
}
