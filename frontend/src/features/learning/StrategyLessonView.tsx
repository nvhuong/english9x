import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Badge, Button } from '../../design';
import { videoEmbedSrc } from '../cms/lesson-editor/blocks';
import type { Block } from '../cms/lesson-editor/types';
import { QuestionInput } from '../exam/QuestionInput';
import { ZoomableImage } from '../exam/ZoomableImage';
import { isAnswered, kindOfQuestion, optionsOf } from '../exam/kinds';
import type { Json, JsonObject } from '../exam/types';
import { PracticeAudioPlayer } from '../practice/PracticeAudioPlayer';

export type StoredFileKind = 'IMAGE' | 'AUDIO' | 'VIDEO';

/** What a learner may see of a question: its content and nothing from the solution side (the server's `examView` has no field for it). */
export interface EmbeddedQuestionData {
  versionId: string;
  typeCode: string;
  content: { stem?: string; options?: { key: string; text: string }[]; [key: string]: unknown };
}

/** The server's verdict on a learner's answer. The answer and the explanation only exist here, after the learner has answered. */
export interface AnswerFeedback {
  correct: boolean;
  correctAnswer?: string;
  explanation?: string;
}

export interface StrategyLessonViewProps {
  title: string;
  blocks: Block[];
  questionTypeCodes?: string[];
  /** The address a stored file is shown from (a signed link the lesson page obtained for this learner), or undefined when it cannot be opened. */
  mediaSrc: (kind: StoredFileKind, mediaId: string) => string | undefined;
  /** The learner view of each embedded question, by question version id; a missing one is announced, not hidden. */
  questions: Record<string, EmbeddedQuestionData | undefined>;
  /** Checks an answer on the server; without it an embedded question is shown but cannot be answered. */
  checkAnswer?: (questionVersionId: string, answer: Json) => Promise<AnswerFeedback>;
}

/**
 * A strategy lesson as the learner reads it (F14). Pure display: the lesson page (P3.2) fetches the lesson, the signed file links, the learner view of the
 * embedded questions and the checker, and passes them in. Text is rendered as text; a video-embed is framed only from a rebuilt YouTube / Vimeo address
 * (the page's CSP frame-src allows exactly those two origins); the answer of an embedded question appears only after the learner has answered.
 */
export function StrategyLessonView({ title, blocks, questionTypeCodes, mediaSrc, questions, checkAnswer }: StrategyLessonViewProps) {
  const { t } = useTranslation('lessons');
  return (
    <article className="flex max-w-prose flex-col gap-5 font-serif">
      <h1 className="text-3xl font-bold text-ink">{title}</h1>
      {questionTypeCodes && questionTypeCodes.length > 0 && (
        <p className="font-sans text-sm text-muted">
          {t('view.types')}: {questionTypeCodes.map((c) => c).join(', ')}
        </p>
      )}
      {blocks.map((b, i) => (
        <BlockView key={i} block={b} mediaSrc={mediaSrc} questions={questions} checkAnswer={checkAnswer} />
      ))}
    </article>
  );
}

function Caption({ text }: { text?: string }) {
  return text ? <figcaption className="mt-1 font-sans text-sm text-muted">{text}</figcaption> : null;
}

function BlockView({ block, mediaSrc, questions, checkAnswer }: { block: Block } & Pick<StrategyLessonViewProps, 'mediaSrc' | 'questions' | 'checkAnswer'>) {
  const { t } = useTranslation('lessons');
  switch (block.type) {
    case 'heading': {
      const H = (`h${Math.min(4, Math.max(2, block.level))}`) as 'h2' | 'h3' | 'h4';
      return <H className="mt-2 text-2xl font-bold text-ink">{block.text}</H>;
    }
    case 'paragraph':
      return <p className="whitespace-pre-line leading-relaxed text-ink">{block.text}</p>;
    case 'table':
      return (
        <figure className="overflow-x-auto font-sans">
          <table className="w-full border-collapse text-left text-sm">
            {block.caption && <caption className="mb-1 text-left text-sm text-muted">{block.caption}</caption>}
            <thead>
              <tr>
                {block.header.map((h, i) => (
                  <th key={i} scope="col" className="border-b-2 border-edge px-3 py-2 font-semibold text-ink">
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {block.rows.map((r, i) => (
                <tr key={i}>
                  {r.map((c, j) => (
                    <td key={j} className="border-b border-line px-3 py-2 text-ink">
                      {c}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </figure>
      );
    case 'image': {
      const src = mediaSrc('IMAGE', block.imageMediaId);
      return src ? (
        <ZoomableImage src={src} alt={block.alt} caption={block.caption} />
      ) : (
        <figure>
          <p className="font-sans text-sm text-muted">{t('view.mediaMissing')}</p>
          <Caption text={block.caption} />
        </figure>
      );
    }
    case 'audio': {
      const src = mediaSrc('AUDIO', block.audioMediaId);
      return (
        <figure className="flex flex-col gap-1.5">
          {src ? (
            <PracticeAudioPlayer src={src} label={block.caption ?? t('blockType.audio')} />
          ) : (
            <p className="font-sans text-sm text-muted">{t('view.mediaMissing')}</p>
          )}
          <Caption text={block.caption} />
        </figure>
      );
    }
    case 'video-upload': {
      const src = mediaSrc('VIDEO', block.videoMediaId);
      return (
        <figure>
          {src ? <video controls preload="metadata" src={src} aria-label={block.caption ?? t('blockType.video-upload')} className="w-full rounded-md" /> : <p className="font-sans text-sm text-muted">{t('view.mediaMissing')}</p>}
          <Caption text={block.caption} />
        </figure>
      );
    }
    case 'video-embed': {
      const src = videoEmbedSrc(block.provider, block.url);
      return (
        <figure>
          {src ? (
            <iframe
              src={src}
              title={t('view.video', { caption: block.caption ?? block.provider })}
              allow="fullscreen; picture-in-picture"
              allowFullScreen
              loading="lazy"
              referrerPolicy="strict-origin-when-cross-origin"
              sandbox="allow-scripts allow-same-origin allow-presentation"
              className="aspect-video w-full rounded-md border-0"
            />
          ) : (
            <p role="note" className="font-sans text-sm text-muted">
              {t('view.videoBlocked')}
            </p>
          )}
          <Caption text={block.caption} />
        </figure>
      );
    }
    case 'callout':
      return (
        <aside
          aria-label={t(`view.${block.kind}`)}
          className={`rounded-2xl border-l-4 p-4 font-sans shadow-xs ${block.kind === 'tip' ? 'border-tip bg-tip-bg' : 'border-trap bg-trap-bg'}`}
        >
          <p className={`text-sm font-extrabold ${block.kind === 'tip' ? 'text-tip' : 'text-trap'}`}>{t(`view.${block.kind}`)}</p>
          <p className="mt-1 whitespace-pre-line text-ink">{block.text}</p>
        </aside>
      );
    case 'embedded-question': {
      const q = questions[block.questionVersionId];
      return q ? <EmbeddedQuestion question={q} mediaSrc={mediaSrc} checkAnswer={checkAnswer} /> : <p className="font-sans text-sm text-muted">{t('view.questionMissing')}</p>;
    }
    case 'worked-example':
      return <WorkedExample block={block} />;
  }
}

function WorkedExample({ block }: { block: Extract<Block, { type: 'worked-example' }> }) {
  const { t } = useTranslation('lessons');
  const [shown, setShown] = useState(false);
  return (
    <section aria-label={`${t('view.workedExample')}: ${block.title}`} className="rounded-md border border-line bg-surface p-4 font-sans">
      <h3 className="text-lg font-bold text-ink">{block.title}</h3>
      <p className="mt-1 text-sm font-semibold text-muted">{t('view.problem')}</p>
      <p className="whitespace-pre-line text-ink">{block.problem}</p>
      <ol className="mt-3 list-decimal pl-5 text-ink">
        {block.steps.map((s, i) => (
          <li key={i} className="mt-1">
            {s}
          </li>
        ))}
      </ol>
      {block.answer && (
        <div className="mt-3">
          <Button variant="secondary" size="sm" aria-expanded={shown} onClick={() => setShown(!shown)}>
            {t('view.showAnswer')}
          </Button>
          {shown && (
            <p className="mt-2 text-ink">
              <strong>{t('view.answer')}:</strong> {block.answer}
            </p>
          )}
        </div>
      )}
    </section>
  );
}

function EmbeddedQuestion({
  question,
  mediaSrc,
  checkAnswer,
}: {
  question: EmbeddedQuestionData;
  mediaSrc: StrategyLessonViewProps['mediaSrc'];
  checkAnswer?: StrategyLessonViewProps['checkAnswer'];
}) {
  const { t } = useTranslation('lessons');
  const content = question.content as JsonObject;
  const kind = kindOfQuestion(question.typeCode, content);
  const [answer, setAnswer] = useState<Json | undefined>(undefined);
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState<AnswerFeedback | null>(null);
  const [failed, setFailed] = useState(false);
  const answered = feedback !== null;

  const audioId = typeof content.audioMediaId === 'string' ? content.audioMediaId : undefined;
  const imageId = typeof content.imageMediaId === 'string' ? content.imageMediaId : undefined;
  const audioUrl = audioId ? mediaSrc('AUDIO', audioId) : undefined;
  const imageUrl = imageId ? mediaSrc('IMAGE', imageId) : undefined;

  const effectiveAnswer: Json | undefined =
    kind === 'ORDERING' && answer === undefined
      ? optionsOf(content.items).map((i) => i.key)
      : answer;
  const ready = isAnswered(effectiveAnswer);

  async function check() {
    if (!checkAnswer || !ready || effectiveAnswer === undefined) return;
    setBusy(true);
    setFailed(false);
    try {
      setFeedback(await checkAnswer(question.versionId, effectiveAnswer));
    } catch {
      setFailed(true);
    } finally {
      setBusy(false);
    }
  }

  return (
    <section aria-label={t('view.question')} className="rounded-2xl border border-edge bg-surface p-5 font-sans shadow-xs">
      <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-sm font-extrabold uppercase tracking-wider text-primary">{t('view.question')}</h3>
        <div className="flex items-center gap-1.5">
          <Badge tone="sky">{question.typeCode}</Badge>
          <Badge tone="violet">{kind}</Badge>
        </div>
      </div>
      {(audioUrl || imageUrl) && (
        <div className="my-3 flex flex-col gap-3">
          {audioUrl && <PracticeAudioPlayer src={audioUrl} label={`Audio ${question.typeCode}`} />}
          {imageUrl && <ZoomableImage src={imageUrl} alt={question.typeCode} />}
        </div>
      )}
      <fieldset disabled={answered || !checkAnswer} className="mt-2 border-0 p-0">
        <QuestionInput
          kind={kind}
          content={content}
          value={effectiveAnswer}
          onChange={setAnswer}
          number={1}
        />
      </fieldset>
      {checkAnswer && !answered && (
        <Button className="mt-3" size="sm" loading={busy} disabled={!ready} onClick={() => void check()}>
          {busy ? t('view.checking') : t('view.check')}
        </Button>
      )}
      {failed && (
        <p role="alert" className="mt-2 text-sm font-medium text-danger">
          {t('errors.generic')}
        </p>
      )}
      {feedback && (
        <div
          role="status"
          className={`mt-3 rounded-xl border p-3.5 text-ink ${feedback.correct ? 'border-success/30 bg-success-bg' : 'border-danger/30 bg-danger-bg'}`}
        >
          <p className={`font-extrabold ${feedback.correct ? 'text-success' : 'text-danger'}`}>
            {feedback.correct ? t('view.correct') : t('view.wrong')}
          </p>
          {feedback.correctAnswer && <p className="mt-1 font-semibold">{t('view.correctAnswer', { answer: feedback.correctAnswer })}</p>}
          {feedback.explanation && (
            <p className="mt-1 text-sm">
              <strong>{t('view.explanation')}:</strong> {feedback.explanation}
            </p>
          )}
        </div>
      )}
    </section>
  );
}
