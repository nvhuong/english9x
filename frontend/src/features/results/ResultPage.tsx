import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useParams } from 'react-router-dom';
import { ApiProblemError } from '../../api/problem';
import { Badge, Button, EmptyState, cn, type BadgeTone } from '../../design';
import { FormAlert } from '../auth/components';
import { examUiMeta } from '../exam/examMeta';
import { aiCriteriaRows, answerText, criteriaRows, feedbackText, keySlots, transcriptText } from './format';
import { useAttemptResult, useUnlockAi } from './queries';
import type { AttemptResult, ProductiveFeedback, QuestionResult, ScoreLabel, SkillScore } from './types';

const LABEL_TONE: Record<ScoreLabel, BadgeTone> = { PRELIMINARY: 'warning', OFFICIAL: 'mint', PENDING: 'neutral' };

const REPORT_FORM_TITLE: Record<string, string> = {
  IELTS: 'IELTS™ Official Test Report Form (Academic / General Training)',
  TOEIC: 'ETS® TOEIC® Listening & Reading Official Score Certificate',
  TOEIC_SW: 'ETS® TOEIC® Speaking & Writing Official Score Certificate',
  TOEFL: 'ETS® TOEFL iBT® Test Taker Official Score Report',
  VSTEP: 'Phiếu Kết Quả Đánh Giá Năng Lực Ngoại Ngữ VSTEP (Chuẩn Bộ GD&ĐT)',
  APTIS: 'British Council Aptis ESOL Candidate CEFR Profile Report',
};

const EXAM_SCALE_LABEL: Record<string, string> = {
  IELTS: 'Band 0.0 – 9.0 (Bước 0.5)',
  TOEIC: '10 – 990 điểm (ETS)',
  TOEIC_SW: '0 – 400 điểm (ETS)',
  TOEFL: '0 – 120 điểm (4 kỹ năng × 30)',
  VSTEP: 'Thang 0.0 – 10.0 (B1 • B2 • C1)',
  APTIS: '0 – 200 điểm (CEFR A1 – C)',
};

function classifyExamLevel(examCode: string, overall: number | null): { label: string; tone: BadgeTone } | null {
  if (overall === null) return null;
  switch (examCode) {
    case 'IELTS':
      if (overall >= 8.5) return { label: 'CEFR C2 • Expert User', tone: 'mint' };
      if (overall >= 7.0) return { label: 'CEFR C1 • Good / Very Good User', tone: 'mint' };
      if (overall >= 5.5) return { label: 'CEFR B2 • Competent User', tone: 'sky' };
      if (overall >= 4.0) return { label: 'CEFR B1 • Modest User', tone: 'warning' };
      return { label: 'Pre-B1 Foundation', tone: 'neutral' };
    case 'VSTEP':
      if (overall >= 8.5) return { label: 'Đạt Bậc 5 (C1 Khung NLNN VN)', tone: 'mint' };
      if (overall >= 6.0) return { label: 'Đạt Bậc 4 (B2 Khung NLNN VN)', tone: 'mint' };
      if (overall >= 4.0) return { label: 'Đạt Bậc 3 (B1 Khung NLNN VN)', tone: 'sky' };
      return { label: 'Dưới 4.0 • Chưa xét bậc VSTEP', tone: 'warning' };
    case 'TOEIC':
      if (overall >= 945) return { label: 'CEFR C1 • International Proficiency', tone: 'mint' };
      if (overall >= 785) return { label: 'CEFR B2 • Working Proficiency Plus', tone: 'mint' };
      if (overall >= 550) return { label: 'CEFR B1 • Intermediate Workplace', tone: 'sky' };
      return { label: 'CEFR A2 • Elementary', tone: 'warning' };
    case 'TOEIC_SW':
      if (overall >= 360) return { label: 'CEFR C1 • Executive Communication', tone: 'mint' };
      if (overall >= 310) return { label: 'CEFR B2 • Effective Business S&W', tone: 'mint' };
      if (overall >= 240) return { label: 'CEFR B1 • Functional Workplace S&W', tone: 'sky' };
      return { label: 'Developing S&W', tone: 'warning' };
    case 'TOEFL':
      if (overall >= 95) return { label: 'CEFR C1 • Advanced Academic', tone: 'mint' };
      if (overall >= 72) return { label: 'CEFR B2 • Upper-Intermediate Academic', tone: 'sky' };
      if (overall >= 42) return { label: 'CEFR B1 • Intermediate Academic', tone: 'warning' };
      return { label: 'Developing Academic', tone: 'neutral' };
    case 'APTIS':
      if (overall >= 180) return { label: 'British Council CEFR Grade C', tone: 'mint' };
      if (overall >= 152) return { label: 'British Council CEFR Grade B2', tone: 'mint' };
      if (overall >= 112) return { label: 'British Council CEFR Grade B1', tone: 'sky' };
      if (overall >= 68) return { label: 'British Council CEFR Grade A2', tone: 'warning' };
      return { label: 'British Council CEFR Grade A1', tone: 'neutral' };
    default:
      return null;
  }
}

/** /results/attempts/:attemptId: Official Score Report, AI Locked / Unlock CTA, every question with key & explanation, and Writing/Speaking feedback. */
export default function ResultPage() {
  const { attemptId = '' } = useParams();
  const { t } = useTranslation('results');
  const q = useAttemptResult(attemptId);
  if (q.isPending) return <p role="status" className="p-6 text-sm font-medium text-muted">{t('attempt.loading')}</p>;
  if (q.isError) {
    const status = q.error instanceof ApiProblemError ? q.error.status : 0;
    return (
      <div className="mx-auto flex max-w-xl flex-col gap-3 p-6">
        {status === 404 ? <EmptyState icon="🔎" title={t('attempt.notFound')} /> : status === 409 ? <EmptyState icon="⏳" title={t('attempt.notSubmitted')} /> : <FormAlert>{t('attempt.loadFailed')}</FormAlert>}
        {status !== 404 && status !== 409 && <Button variant="secondary" onClick={() => void q.refetch()}>{t('retry')}</Button>}
      </div>
    );
  }
  return <Result r={q.data} onRefresh={() => void q.refetch()} />;
}

function Result({ r, onRefresh }: { r: AttemptResult; onRefresh: () => void }) {
  const { t } = useTranslation('results');
  const meta = examUiMeta(r.examCode);
  const unlockAi = useUnlockAi(r.attemptId);
  const [unlockNote, setUnlockNote] = useState<string | null>(null);

  const aggregateRow = r.skills.find((s) => s.aggregate && s.score !== null);
  const level = classifyExamLevel(r.examCode, aggregateRow?.score ?? null);
  const hasPendingProductive = r.skills.some((s) => s.label === 'PENDING' && (s.skill === 'WRITING' || s.skill === 'SPEAKING'));
  const showAiGateCard = r.aiStatus === 'AI_LOCKED' || (hasPendingProductive && r.hasActiveAi === false);

  return (
    <div className="mx-auto flex max-w-4xl flex-col gap-7 pb-12">
      <header className="bg-genz-hero-card rounded-3xl border border-line p-6 shadow-card sm:p-8">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="flex flex-col gap-2">
            <div className="flex flex-wrap items-center gap-2">
              <Badge tone="mint">
                <span aria-hidden="true">🏆</span> BÁO CÁO KẾT QUẢ THI
              </Badge>
              <Badge tone={meta.tone}>
                <span aria-hidden="true">{meta.icon}</span> {r.examCode}
                {r.variant ? ` (${r.variant})` : ''}
              </Badge>
              {level && (
                <Badge tone={level.tone} data-testid="certificate-level-badge">
                  {level.label}
                </Badge>
              )}
            </div>
            <h1 className="mt-1 font-sans text-3xl font-black tracking-tight text-ink sm:text-4xl">{t('attempt.title')}</h1>
            <p className="text-xs font-extrabold uppercase tracking-wider text-primary">
              {REPORT_FORM_TITLE[r.examCode] ?? `${meta.fullLabel} Official Score Report`}
            </p>
            {r.testTitle && <p className="text-sm font-semibold text-ink">{r.testTitle}</p>}
            {r.submittedAt && (
              <p className="text-xs text-muted">
                Mã ca thi: <span className="font-mono">{r.attemptId.slice(0, 8).toUpperCase()}</span> • Nộp lúc{' '}
                {new Date(r.submittedAt).toLocaleString('vi-VN')}
              </p>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2 print:hidden">
            <Button variant="secondary" size="sm" onClick={() => window.print()}>
              🖨️ In phiếu điểm
            </Button>
            <Button asChild variant="secondary" size="sm">
              <Link to="/mock-exams">🖥️ Phòng thi ảo</Link>
            </Button>
          </div>
        </div>

        {r.interrupted && (
          <p data-testid="interrupted-warning" role="note" className="mt-4 rounded-2xl border border-warning/40 bg-warning-bg px-4 py-2.5 text-sm font-semibold text-warning">
            {t('attempt.interrupted')}
          </p>
        )}
      </header>

      {r.state === 'SCORING' ? (
        <p role="status" data-testid="scoring" className="rounded-2xl border border-line bg-surface p-5 text-sm font-semibold text-muted">{t('attempt.scoring')}</p>
      ) : (
        <>
          {/* User-Scoped AI Package Gate / Retroactive Unlock Banner */}
          {showAiGateCard && (
            <section
              data-testid="ai-locked-banner"
              className="card-bento flex flex-col gap-4 rounded-3xl border-2 border-violet/45 bg-violet-bg/30 p-5 sm:p-6 print:hidden"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  <Badge tone="violet">🤖 TÍNH NĂNG AI GẮN THEO TÀI KHOẢN</Badge>
                  {r.hasActiveAi ? (
                    <Badge tone="mint">Đã kích hoạt Gói AI</Badge>
                  ) : (
                    <Badge tone="warning">Chưa kích hoạt Gói AI</Badge>
                  )}
                </div>
              </div>

              {!r.hasActiveAi ? (
                <>
                  <div>
                    <h2 className="font-sans text-lg font-black text-ink sm:text-xl">
                      🔒 Mở khoá AI chấm chi tiết Writing &amp; Speaking cho toàn bộ khoá học của bạn
                    </h2>
                    <p className="mt-1 text-sm leading-relaxed text-ink">
                      Phần <strong>Listening &amp; Reading</strong> của bạn đã được hệ thống chấm tự động chính thức. Để nhận điểm tiêu chí, nhận xét sửa bài chuyên sâu và bản gỡ băng giọng nói (transcript) cho phần <strong>Writing &amp; Speaking</strong>, bạn chỉ cần mua <strong>1 Gói AI gắn theo tài khoản</strong> — tự động áp dụng cho <strong>tất cả khoá học &amp; cả 6 kỳ thi</strong> của bạn!
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-3">
                    <Button asChild variant="primary">
                      <Link to="/checkout?kind=AI" data-testid="btn-buy-ai-package">
                        🤖 Mua Gói AI Toàn Tài Khoản →
                      </Link>
                    </Button>
                    <span className="text-xs font-semibold text-muted">
                      Sau khi kích hoạt, bài thi này sẽ tự động được mở khoá và chấm AI ngay lập tức.
                    </span>
                  </div>
                </>
              ) : (
                <>
                  <div>
                    <h2 className="font-sans text-lg font-black text-ink sm:text-xl">
                      ⚡ Tài khoản của bạn đã có Gói AI — Chấm bổ sung Writing &amp; Speaking ngay!
                    </h2>
                    <p className="mt-1 text-sm leading-relaxed text-ink">
                      Gói AI gắn theo tài khoản của bạn đang hiệu lực cho toàn bộ khoá học. Nhấn nút bên dưới để AI chấm điểm và xuất nhận xét chi tiết cho bài thi này.
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-3">
                    <Button
                      variant="primary"
                      data-testid="btn-trigger-ai-now"
                      loading={unlockAi.isPending}
                      onClick={() => {
                        unlockAi.mutate(undefined, {
                          onSuccess: (res) => {
                            setUnlockNote(res.message);
                            onRefresh();
                          },
                        });
                      }}
                    >
                      ⚡ Yêu cầu AI chấm ngay
                    </Button>
                    {unlockNote && <span className="text-xs font-bold text-primary">{unlockNote}</span>}
                  </div>
                </>
              )}
            </section>
          )}

          <Scores skills={r.skills} scaleBadge={EXAM_SCALE_LABEL[r.examCode] ?? meta.fullLabel} />
          <Questions questions={r.questions} />
          <Feedback feedback={r.feedback} />
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-3xl border border-line bg-surface p-4 print:hidden">
            <div className="flex flex-wrap items-center gap-2">
              <Button asChild variant="secondary" size="sm">
                <Link to="/learn">🚀 Về Góc học tập</Link>
              </Button>
              <Button asChild variant="secondary" size="sm">
                <Link to="/mock-exams">🖥️ Phòng thi ảo</Link>
              </Button>
              <Button asChild variant="secondary" size="sm">
                <Link to="/progress">📈 Biểu đồ tiến độ</Link>
              </Button>
            </div>
            <div className="flex flex-wrap items-center gap-2.5">
              <Button asChild variant="secondary">
                <Link to={`/practice?exam=${r.examCode}`}>🎯 Luyện thêm dạng bài {meta.shortLabel}</Link>
              </Button>
              <Button asChild variant="primary">
                <Link to={`/results/weakness?exam=${r.examCode}`}>{t('attempt.weaknessLink')}</Link>
              </Button>
            </div>
          </div>
        </>
      )}
    </div>
  );
}

function Scores({ skills, scaleBadge }: { skills: SkillScore[]; scaleBadge: string }) {
  const { t } = useTranslation('results');
  if (skills.length === 0) return null;
  return (
    <section aria-labelledby="scores-h" className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 id="scores-h" className="font-sans text-xl font-black tracking-tight text-ink">{t('attempt.scoresTitle')}</h2>
        <span className="text-xs font-extrabold text-muted">Thang điểm chuẩn: {scaleBadge}</span>
      </div>
      <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        {skills.map((s) => (
          <li
            key={s.skill}
            data-testid="skill-score"
            data-skill={s.skill}
            data-label={s.label}
            className={cn(
              'card-bento flex flex-col gap-2 rounded-3xl p-5 sm:p-6',
              s.aggregate && 'border-2 border-primary/40 bg-sunken/40 sm:col-span-2',
            )}
          >
            <div className="flex items-center justify-between gap-2">
              <span className="font-sans text-base font-extrabold text-ink">{s.aggregate ? t('attempt.overall') : s.skill}</span>
              <Badge tone={LABEL_TONE[s.label]} title={t(`attempt.labelHelp.${s.label}`)}>{t(`attempt.label.${s.label}`)}</Badge>
            </div>
            <p className="font-sans text-4xl font-black tracking-tight text-primary">
              {s.score !== null ? s.score : s.label === 'PENDING' ? t('attempt.pending') : t('attempt.noScore')}
            </p>
            <div className="flex flex-wrap items-center gap-2 text-xs font-medium text-muted">
              {s.raw !== null && s.rawMax !== null && <span>{t('attempt.rawPoints', { raw: s.raw, max: s.rawMax })}</span>}
              {s.source && (
                <>
                  <span aria-hidden="true">•</span>
                  <span>{t(`attempt.source.${s.source}`)}</span>
                </>
              )}
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}

function Questions({ questions }: { questions: QuestionResult[] }) {
  const { t } = useTranslation('results');
  const [wrongOnly, setWrongOnly] = useState(false);
  const shown = useMemo(() => questions.map((q, i) => ({ q, n: i + 1 })).filter(({ q }) => !wrongOnly || (q.scored && !q.correct)), [questions, wrongOnly]);
  if (questions.length === 0) return null;
  return (
    <section aria-labelledby="questions-h" className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 id="questions-h" className="font-sans text-xl font-black tracking-tight text-ink">{t('attempt.questionsTitle')}</h2>
          <p className="text-sm text-muted">{t('attempt.questionsHint')}</p>
        </div>
        <label className="inline-flex cursor-pointer items-center gap-2 rounded-2xl border border-line bg-surface px-3.5 py-2 text-sm font-bold text-ink shadow-xs">
          <input type="checkbox" className="size-4 accent-primary" checked={wrongOnly} onChange={(e) => setWrongOnly(e.target.checked)} />
          {t('attempt.filterWrong')}
        </label>
      </div>
      <ol className="flex flex-col gap-3">
        {shown.map(({ q, n }) => (
          <QuestionRow key={`${q.questionId ?? n}`} q={q} n={n} />
        ))}
      </ol>
    </section>
  );
}

function QuestionRow({ q, n }: { q: QuestionResult; n: number }) {
  const { t } = useTranslation('results');
  const given = answerText(q.answer);
  const slots = keySlots(q.correctAnswer, t('attempt.alternatives'));
  return (
    <li data-testid="question-result" data-correct={q.scored ? String(q.correct) : 'n/a'} className="card-bento flex flex-col gap-2.5 rounded-3xl p-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="font-sans font-extrabold text-ink">{t('attempt.question', { n })} · <span className="font-medium text-muted">{q.typeName}</span></span>
        {q.scored ? <Badge tone={q.correct ? 'mint' : 'danger'}>{q.correct ? t('attempt.right') : t('attempt.wrong')}</Badge> : <Badge>{t('attempt.notAutoScored')}</Badge>}
      </div>
      <p className="text-sm text-ink">
        <span className="font-bold">{t('attempt.yourAnswer')}: </span>
        {given === '' ? <span className="text-muted">{t('attempt.noAnswer')}</span> : given}
      </p>
      {q.scored && slots.length > 0 && (
        <p className="text-sm text-ink">
          <span className="font-bold text-success">{t('attempt.correctAnswer')}: </span>
          {slots.join(' · ')}
        </p>
      )}
      {q.scored && <p className="text-xs font-medium text-muted">{t('attempt.points', { earned: q.earned, max: q.max })}</p>}
      {q.explanation && (
        <div className="rounded-2xl border border-tip/20 bg-tip-bg/60 p-3.5 text-sm text-ink">
          <p className="font-extrabold text-tip">{t('attempt.explanation')}</p>
          <p className="mt-1 whitespace-pre-wrap">{q.explanation}</p>
        </div>
      )}
      {q.transcript && (
        <details className="rounded-2xl border border-line bg-sunken/70 p-3.5 text-sm text-ink">
          <summary className="cursor-pointer font-bold">{t('attempt.transcript')}</summary>
          <p className="mt-2 whitespace-pre-wrap">{q.transcript}</p>
        </details>
      )}
    </li>
  );
}

function Feedback({ feedback }: { feedback: ProductiveFeedback[] }) {
  const { t } = useTranslation('results');
  if (feedback.length === 0) return null;
  return (
    <section aria-labelledby="feedback-h" className="flex flex-col gap-4">
      <h2 id="feedback-h" className="font-sans text-xl font-black tracking-tight text-ink">{t('attempt.feedbackTitle')}</h2>
      {feedback.map((f) => (
        <div key={f.skill} data-testid="feedback" data-skill={f.skill} className="card-bento flex flex-col gap-4 rounded-3xl p-5 sm:p-6">
          <h3 className="font-sans text-lg font-extrabold text-ink">{t('attempt.feedbackSkill', { skill: f.skill })}</h3>
          {f.ai.map((a) => (
            <div key={a.questionId} className="flex flex-col gap-2 rounded-2xl border border-violet/25 bg-violet-bg/40 p-4">
              <p className="text-sm font-extrabold text-violet">{t('attempt.aiFeedback')} · {t('attempt.band', { band: a.band })}</p>
              <CriteriaList rows={aiCriteriaRows(a.result)} />
              {feedbackText(a.result) && <p className="whitespace-pre-wrap text-sm text-ink">{feedbackText(a.result)}</p>}
              {transcriptText(a.result) && (
                <details open className="rounded-xl border border-line bg-surface p-3 text-sm text-ink">
                  <summary className="cursor-pointer font-bold">{t('attempt.spokenTranscript')}</summary>
                  <p className="mt-1.5 whitespace-pre-wrap">{transcriptText(a.result)}</p>
                </details>
              )}
            </div>
          ))}
          {f.teacher && (
            <div className="flex flex-col gap-2 rounded-2xl border border-mint/25 bg-mint-bg/40 p-4">
              <p className="text-sm font-extrabold text-mint">{t('attempt.teacherFeedback')} · {t('attempt.band', { band: f.teacher.band })}</p>
              <CriteriaList rows={criteriaRows(f.teacher.criteria)} />
              {f.teacher.comment && <p className="whitespace-pre-wrap text-sm text-ink">{f.teacher.comment}</p>}
            </div>
          )}
        </div>
      ))}
    </section>
  );
}

function CriteriaList({ rows }: { rows: Array<[string, string]> }) {
  const { t } = useTranslation('results');
  if (rows.length === 0) return null;
  return (
    <dl aria-label={t('attempt.criteria')} className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 text-sm text-ink">
      {rows.map(([code, v]) => (
        <div key={code} className="contents">
          <dt className="font-extrabold text-primary">{code}</dt>
          <dd>{v}</dd>
        </div>
      ))}
    </dl>
  );
}
