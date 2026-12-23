import { useId } from 'react';
import { useTranslation } from 'react-i18next';
import { Button, cn } from '../../design';
import { WritingEditor } from './WritingEditor';
import { gapsOf, objects, optionsOf, stringsOf, text } from './kinds';
import type { InteractionKind, Json, JsonObject } from './types';

export interface QuestionInputProps {
  kind: InteractionKind;
  content: JsonObject;
  value: Json | undefined;
  onChange: (value: Json) => void;
  /** The number the candidate sees, for labels. */
  number: number;
  /** Authentic ETS TOEIC Part 1 & Part 2 blind-audio mode: hides spoken stem/option spoilers until graded or hinted. */
  blindListening?: boolean;
  /** The option list (and its instruction) is shown once above a set of items sharing it (IELTS List of Headings): hide the per-item copy. */
  sharedChoices?: boolean;
  /** Authentic ETS TOEFL Integrated Speaking & Writing lock: hides spoken lecture/dialogue summary when audio is present in Strict Mode. */
  hideListeningSpoilers?: boolean;
  /** When true (Practice Mode with audio), collapses spoken lecture/dialogue summary inside a study-aid disclosure instead of printing raw spoilers. */
  collapseListeningSpoilers?: boolean;
}

function matchesKeyword(draft: string, keyword: string): boolean {
  const cleanKw = keyword.trim().toLowerCase();
  if (!cleanKw) return false;
  const stem = cleanKw.length >= 5 && cleanKw.endsWith('e') ? cleanKw.slice(0, -1) : cleanKw;
  const escaped = stem.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  return new RegExp(`\\b${escaped}[a-z]*`, 'i').test(draft);
}

const asString = (v: Json | undefined): string => (typeof v === 'string' ? v : '');
const asList = (v: Json | undefined): string[] => (Array.isArray(v) ? v.map((x) => (typeof x === 'string' ? x : '')) : []);

const selectClass = 'min-h-9 rounded-md border border-edge bg-surface px-2 text-ink';
const inputClass = 'min-h-9 rounded-md border border-edge bg-surface px-2 text-ink';

/** The answer control of one question, for every InteractionKind of the catalog. Controlled; knows nothing about saving. Speaking has its own component. */
export function QuestionInput({
  kind,
  content,
  value,
  onChange,
  number,
  blindListening = false,
  sharedChoices = false,
  hideListeningSpoilers = false,
  collapseListeningSpoilers = false,
}: QuestionInputProps) {
  const { t } = useTranslation('exam');
  const name = useId();
  const rawStem = text(content.stem);
  const options = optionsOf(content.options);
  const stem = blindListening
    ? options.length === 3
      ? 'Nghe câu hỏi và 3 phương án phản hồi (A), (B), (C) trong băng để chọn đáp án đúng nhất.'
      : 'Quan sát hình ảnh và nghe 4 câu miêu tả (A), (B), (C), (D) trong băng.'
    : rawStem;
  const legend = (
    <legend className="mb-2 font-serif text-lg text-ink">
      <span className="mr-2 font-sans text-sm font-bold text-muted">{number}.</span>
      <span>{stem}</span>
    </legend>
  );
  const targetSentence = text(content.targetSentence);
  const quotedMessage = text(content.quotedMessage);
  const targetWord = text(content.targetWord);
  const highlightedSentence = text(content.highlightedSentence);
  const replayExcerpt = text(content.replayExcerpt);
  const introductorySentence = text(content.introductorySentence);
  switch (kind) {
    case 'MCQ_SINGLE':
    case 'GAP_SELECT':
      return (
        <fieldset className="flex flex-col gap-2">
          {kind === 'GAP_SELECT' && content.gapNumber !== undefined ? (
            <legend className="mb-2 font-serif text-lg text-ink">
              <span className="mr-2 font-sans text-sm font-bold text-primary">{t('q.gap', { n: text(content.gapNumber) || number })}</span>
              <span>{stem}</span>
            </legend>
          ) : (
            legend
          )}
          {targetWord && (
            <div className="mb-1 inline-flex w-fit items-center gap-2 rounded-xl border border-line bg-mint-bg px-3 py-1 font-sans text-xs font-extrabold text-mint">
              <span>Từ trọng tâm:</span>
              <span className="rounded-md bg-surface px-2 py-0.5 font-mono text-sm text-ink">“{targetWord}”</span>
            </div>
          )}
          {highlightedSentence && (
            <blockquote className="mb-1 rounded-xl border-l-4 border-violet bg-violet-bg px-3.5 py-2.5 font-serif text-base text-ink">
              {highlightedSentence}
            </blockquote>
          )}
          {targetSentence && (
            <blockquote className="mb-1 rounded-xl border-l-4 border-primary bg-violet-bg px-3.5 py-2.5 font-serif text-base font-semibold text-ink">
              “{targetSentence}”
            </blockquote>
          )}
          {quotedMessage && (
            <div className="mb-1 rounded-xl border border-line bg-sky-bg px-3.5 py-2 font-sans text-sm font-semibold text-ink">
              <span aria-hidden="true" className="mr-1.5">💬</span>
              {quotedMessage}
            </div>
          )}
          {replayExcerpt && (
            <div className="mb-1 rounded-xl border border-line bg-peach-bg px-3.5 py-2 font-serif text-sm font-semibold text-ink">
              <span aria-hidden="true" className="mr-1.5">🎧</span>
              {replayExcerpt}
            </div>
          )}
          {options.map((o) => (
            <label key={o.key} className="flex items-start gap-2 rounded-xl border border-transparent px-2 py-1.5 text-ink transition-colors hover:bg-sunken/70">
              <input type="radio" name={name} value={o.key} checked={asString(value) === o.key} onChange={() => onChange(o.key)} className="mt-1" />
              <span>
                {blindListening ? (
                  <span className="font-mono font-bold">({o.key})</span>
                ) : (
                  <>
                    <span className="font-semibold">{o.key}.</span> {o.text}
                  </>
                )}
              </span>
            </label>
          ))}
        </fieldset>
      );
    case 'MCQ_MULTI': {
      const chosen = asList(value);
      const limit = typeof content.selectCount === 'number' ? content.selectCount : undefined;
      return (
        <fieldset className="flex flex-col gap-2">
          {legend}
          {introductorySentence && (
            <div className="rounded-xl border border-line bg-violet-bg px-3.5 py-2.5 font-serif text-base font-bold text-ink">
              {introductorySentence}
            </div>
          )}
          {limit !== undefined && <p className="text-sm text-muted">{t('q.chooseN', { n: limit })}</p>}
          {options.map((o) => (
            <label key={o.key} className="flex items-start gap-2 text-ink">
              <input
                type="checkbox"
                value={o.key}
                checked={chosen.includes(o.key)}
                onChange={(e) => {
                  const next = e.target.checked ? [...chosen, o.key] : chosen.filter((k) => k !== o.key);
                  if (limit === undefined || next.length <= limit) onChange(next);
                }}
                className="mt-1"
              />
              <span>
                <span className="font-semibold">{o.key}.</span> {o.text}
              </span>
            </label>
          ))}
        </fieldset>
      );
    }
    case 'TRUE_FALSE_NG':
    case 'YES_NO_NG': {
      const answers = kind === 'TRUE_FALSE_NG' ? ['TRUE', 'FALSE', 'NOT GIVEN'] : ['YES', 'NO', 'NOT GIVEN'];
      return (
        <fieldset className="flex flex-col gap-2">
          <legend className="mb-2 font-serif text-lg text-ink">
            <span className="mr-2 font-sans text-sm font-bold text-muted">{number}.</span>
            {text(content.statement)}
          </legend>
          {answers.map((a) => (
            <label key={a} className="flex items-center gap-2 text-ink">
              <input type="radio" name={name} value={a} checked={asString(value) === a} onChange={() => onChange(a)} /> {a}
            </label>
          ))}
        </fieldset>
      );
    }
    case 'GAP_TYPED': {
      const source = text(content.text);
      const parts = source.split(/\[\[(\d+)]]/);
      const gaps = gapsOf(source);
      const given = asList(value);
      const set = (i: number, v: string) => {
        const next = gaps.map((_, k) => given[k] ?? '');
        next[i] = v;
        onChange(next);
      };
      return (
        <div className="flex flex-col gap-2">
          {text(content.title) && <h3 className="font-serif text-lg font-bold text-ink">{text(content.title)}</h3>}
          <p className="font-serif text-lg leading-10 text-ink">
            {parts.map((p, i) => {
              if (i % 2 === 0) return <span key={i}>{p}</span>;
              const at = (i - 1) / 2;
              return (
                <input key={i} type="text" aria-label={t('q.gap', { n: p })} value={given[at] ?? ''} onChange={(e) => set(at, e.target.value)} autoComplete="off" spellCheck={false} className={`mx-1 inline-block w-36 align-middle ${inputClass}`} />
              );
            })}
          </p>
        </div>
      );
    }
    case 'MATCHING': {
      const choices = optionsOf(content.choices);
      const items = objects(content.items);
      const given = asList(value);
      const set = (i: number, v: string) => {
        const next = items.map((_, k) => given[k] ?? '');
        next[i] = v;
        onChange(next);
      };
      return (
        <div className="flex flex-col gap-3">
          {!sharedChoices && text(content.instruction) && <p className="font-serif text-lg text-ink">{text(content.instruction)}</p>}
          <ul className="flex flex-col gap-3">
            {items.map((it, i) => (
              <li key={i} className="flex flex-wrap items-center gap-3">
                <span className="min-w-8 font-semibold text-ink">{number + i}.</span>
                <span className="text-ink">{text(it.text)}</span>
                <select aria-label={t('q.matchFor', { n: number + i })} value={given[i] ?? ''} onChange={(e) => set(i, e.target.value)} className={selectClass}>
                  <option value="">{t('q.pick')}</option>
                  {choices.map((c) => (
                    <option key={c.key} value={c.key}>{c.key}. {c.text}</option>
                  ))}
                </select>
              </li>
            ))}
          </ul>
          {!sharedChoices && (
            <ul className="list-none text-sm text-muted">
              {choices.map((c) => (
                <li key={c.key}><span className="font-semibold">{c.key}.</span> {c.text}</li>
              ))}
            </ul>
          )}
        </div>
      );
    }
    case 'LABEL_DIAGRAM': {
      const choices = optionsOf(content.choices);
      const label = text(content.labelNumber) || String(number);
      return (
        <div className="flex flex-col gap-2">
          {rawStem && (
            <p className="font-serif text-lg font-semibold text-ink">
              <span className="mr-2 font-sans text-sm font-bold text-muted">{number}.</span>
              {rawStem}
            </p>
          )}
          <p className="font-serif text-base text-ink">{t('q.label', { n: label })}</p>
          {choices.length > 0 ? (
            <select aria-label={t('q.label', { n: label })} value={asString(value)} onChange={(e) => onChange(e.target.value)} className={`self-start ${selectClass}`}>
              <option value="">{t('q.pick')}</option>
              {choices.map((c) => (
                <option key={c.key} value={c.key}>{c.key}. {c.text}</option>
              ))}
            </select>
          ) : (
            <input type="text" aria-label={t('q.label', { n: label })} value={asString(value)} onChange={(e) => onChange(e.target.value)} autoComplete="off" spellCheck={false} className={`self-start ${inputClass}`} />
          )}
        </div>
      );
    }
    case 'SHORT_ANSWER':
      return (
        <div className="flex flex-col gap-2">
          <label htmlFor={`${name}-a`} className="font-serif text-lg text-ink">
            <span className="mr-2 font-sans text-sm font-bold text-muted">{number}.</span>
            {stem}
          </label>
          <input id={`${name}-a`} type="text" value={asString(value)} onChange={(e) => onChange(e.target.value)} autoComplete="off" spellCheck={false} className={`min-h-10 px-3 ${inputClass}`} />
        </div>
      );
    case 'ORDERING': {
      const items = optionsOf(content.items);
      const order = (() => {
        const given = asList(value).filter((k) => items.some((i) => i.key === k));
        return given.length === items.length ? given : items.map((i) => i.key);
      })();
      const move = (from: number, to: number) => {
        if (to < 0 || to >= order.length) return;
        const next = [...order];
        const [x] = next.splice(from, 1);
        next.splice(to, 0, x!);
        onChange(next);
      };
      return (
        <div className="flex flex-col gap-3">
          {!sharedChoices && text(content.instruction) && <p className="font-serif text-lg text-ink">{text(content.instruction)}</p>}
          <ol className="flex flex-col gap-2">
            {order.map((k, pos) => (
              <li key={k} className="flex items-center gap-2 text-ink">
                <span className="min-w-6 font-semibold">{pos + 1}.</span>
                <span className="flex-1">{items.find((i) => i.key === k)?.text}</span>
                <Button variant="secondary" size="sm" aria-label={t('q.moveUp', { n: pos + 1 })} disabled={pos === 0} onClick={() => move(pos, pos - 1)}>↑</Button>
                <Button variant="secondary" size="sm" aria-label={t('q.moveDown', { n: pos + 1 })} disabled={pos === order.length - 1} onClick={() => move(pos, pos + 1)}>↓</Button>
              </li>
            ))}
          </ol>
        </div>
      );
    }
    case 'ESSAY': {
      const keywords = stringsOf(content.keywords);
      const studentPosts = stringsOf(content.studentPosts);
      const inboxStimulus =
        text(content.receivedEmail) ||
        text(content.receivedMessage) ||
        text(content.clubNotice) ||
        text(content.clubContext);
      const readingPassage = text(content.readingPassage);
      const lecturePoints = text(content.lecturePoints);
      const professorPrompt = text(content.professorPrompt);
      return (
        <div className="flex flex-col gap-3">
          {keywords.length > 0 && (() => {
            const draft = asString(value);
            const matchedCount = keywords.filter((kw) => matchesKeyword(draft, kw)).length;
            const sentenceBreaks = draft
              .trim()
              .split(/[.!?]+/)
              .map((s) => s.trim())
              .filter(Boolean).length;
            return (
              <div
                data-testid="keyword-check-bar"
                className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-line bg-sunken px-3.5 py-2 text-xs font-sans"
              >
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-extrabold text-ink">
                    Từ khoá bắt buộc ({matchedCount}/{keywords.length}):
                  </span>
                  {keywords.map((kw) => {
                    const hit = matchesKeyword(draft, kw);
                    return (
                      <span
                        key={kw}
                        data-testid={`keyword-pill-${kw}`}
                        data-matched={hit ? 'true' : 'false'}
                        className={cn(
                          'inline-flex items-center gap-1 rounded-lg border px-2.5 py-0.5 font-mono font-bold transition-colors',
                          hit
                            ? 'border-success/40 bg-success-bg text-success'
                            : 'border-line bg-surface text-ink',
                        )}
                      >
                        <span aria-hidden="true">{hit ? '✓' : '○'}</span> {kw}
                      </span>
                    );
                  })}
                </div>
                {sentenceBreaks > 1 && (
                  <span className="font-bold text-warning">
                    ⚠️ TOEIC Q1–5 yêu cầu viết trong 1 câu duy nhất (hiện có {sentenceBreaks} câu)
                  </span>
                )}
              </div>
            );
          })()}
          {inboxStimulus && (
            <div className="whitespace-pre-line rounded-2xl border border-line bg-paper p-4 font-serif text-sm leading-relaxed text-ink">
              {inboxStimulus}
            </div>
          )}
          {(readingPassage || (!hideListeningSpoilers && lecturePoints)) && (
            <div className={cn('grid gap-3', readingPassage && !hideListeningSpoilers && lecturePoints && 'md:grid-cols-2')}>
              {readingPassage && (
                <div className="whitespace-pre-line rounded-2xl border border-line bg-paper p-3.5 text-sm leading-relaxed text-ink">
                  <p className="mb-1 text-xs font-extrabold uppercase tracking-wider text-primary">Reading Excerpt</p>
                  {readingPassage}
                </div>
              )}
              {!hideListeningSpoilers &&
                lecturePoints &&
                (collapseListeningSpoilers ? (
                  <details className="rounded-2xl border border-line bg-sky-bg p-3.5 text-sm leading-relaxed text-ink">
                    <summary className="cursor-pointer text-xs font-extrabold uppercase tracking-wider text-sky">
                      🎧 Mở gợi ý luận điểm bài nghe (Chế độ Luyện đề)
                    </summary>
                    <p className="mt-2 whitespace-pre-line">{lecturePoints}</p>
                  </details>
                ) : (
                  <div className="whitespace-pre-line rounded-2xl border border-line bg-sky-bg p-3.5 text-sm leading-relaxed text-ink">
                    <p className="mb-1 text-xs font-extrabold uppercase tracking-wider text-sky">Lecture Counter-Points</p>
                    {lecturePoints}
                  </div>
                ))}
            </div>
          )}
          {professorPrompt && (
            <div className="flex flex-col gap-2.5 rounded-2xl border border-line bg-paper p-4">
              <p className="font-sans text-sm font-extrabold text-primary">{professorPrompt}</p>
              {studentPosts.length > 0 && (
                <div className="grid gap-2 sm:grid-cols-2">
                  {studentPosts.map((post) => (
                    <div key={post} className="rounded-xl border border-line bg-surface p-3 text-xs leading-relaxed text-ink">
                      {post}
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
          <p className="font-serif text-lg text-ink">{text(content.prompt)}</p>
          <WritingEditor value={asString(value)} onChange={onChange} minWords={typeof content.minWords === 'number' ? content.minWords : undefined} />
        </div>
      );
    }
    case 'SPEAKING_RESPONSE': {
      const bullets = stringsOf(content.bulletPoints);
      const qs = stringsOf(content.questions);
      const readingText = text(content.readingText);
      const referenceSchedule = text(content.referenceSchedule);
      const readingSide = text(content.campusAnnouncement) || text(content.academicDefinition);
      const listeningOutline = text(content.lectureOutline);
      const integratedLeft = readingSide || (!hideListeningSpoilers ? listeningOutline : '');
      const rawIntegratedRight = text(content.dialogueSummary) || text(content.lectureExample);
      const integratedRight = hideListeningSpoilers ? '' : rawIntegratedRight;
      const prepSec = typeof content.prepareSeconds === 'number' ? content.prepareSeconds : undefined;
      const speakSec = typeof content.speakSeconds === 'number' ? content.speakSeconds : undefined;
      return (
        <div className="flex flex-col gap-3">
          {(prepSec !== undefined || speakSec !== undefined) && (
            <div className="flex flex-wrap items-center gap-2 text-xs font-extrabold">
              {prepSec !== undefined && <span className="rounded-full bg-sky-bg px-3 py-1 text-sky">Chuẩn bị: {prepSec}s</span>}
              {speakSec !== undefined && <span className="rounded-full bg-peach-bg px-3 py-1 text-peach">Thời gian nói: {speakSec}s</span>}
            </div>
          )}
          <p className="font-serif text-lg font-bold text-ink">{text(content.topic)}</p>
          {readingText && (
            <blockquote className="whitespace-pre-line rounded-2xl border-l-4 border-primary bg-paper p-4 font-serif text-base leading-relaxed text-ink">
              {readingText}
            </blockquote>
          )}
          {referenceSchedule && (
            <div className="whitespace-pre-line rounded-2xl border border-line bg-paper p-4 font-sans text-sm leading-relaxed text-ink">
              {referenceSchedule}
            </div>
          )}
          {(integratedLeft || integratedRight || (hideListeningSpoilers && listeningOutline)) && (
            <div className={cn('grid gap-3', integratedLeft && integratedRight && 'md:grid-cols-2')}>
              {integratedLeft &&
                (collapseListeningSpoilers && !readingSide && listeningOutline ? (
                  <details className="rounded-2xl border border-line bg-paper p-3.5 text-sm leading-relaxed text-ink">
                    <summary className="cursor-pointer text-xs font-extrabold uppercase tracking-wider text-primary">
                      🎧 Mở dàn ý bài giảng (Chế độ Luyện đề)
                    </summary>
                    <p className="mt-2 whitespace-pre-line">{integratedLeft}</p>
                  </details>
                ) : (
                  <div className="whitespace-pre-line rounded-2xl border border-line bg-paper p-3.5 text-sm leading-relaxed text-ink">
                    {integratedLeft}
                  </div>
                ))}
              {hideListeningSpoilers && !readingSide && listeningOutline && (
                <div className="rounded-2xl border border-info/30 bg-info-bg px-4 py-3 text-xs font-bold text-info">
                  🎧 ETS® TOEFL iBT® Task 4 — Hãy lắng nghe bài giảng học thuật ở trình phát phía trên và tốc ký vào &ldquo;Bảng nháp&rdquo; trước khi hết giờ chuẩn bị.
                </div>
              )}
              {integratedRight &&
                (collapseListeningSpoilers ? (
                  <details className="rounded-2xl border border-line bg-violet-bg p-3.5 text-sm leading-relaxed text-ink">
                    <summary className="cursor-pointer text-xs font-extrabold uppercase tracking-wider text-primary">
                      🎧 Mở tóm tắt hội thoại / ví dụ bài giảng (Chế độ Luyện đề)
                    </summary>
                    <p className="mt-2 whitespace-pre-line">{integratedRight}</p>
                  </details>
                ) : (
                  <div className="whitespace-pre-line rounded-2xl border border-line bg-violet-bg p-3.5 text-sm leading-relaxed text-ink">
                    {integratedRight}
                  </div>
                ))}
            </div>
          )}
          {bullets.length > 0 && <ul className="list-disc pl-6 text-ink">{bullets.map((b) => <li key={b}>{b}</li>)}</ul>}
          {qs.length > 0 && <ol className="list-decimal pl-6 text-ink">{qs.map((q) => <li key={q}>{q.replace(/^\d+[.)]\s*/, '')}</li>)}</ol>}
        </div>
      );
    }
  }
}
