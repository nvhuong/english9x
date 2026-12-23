import { useQuery } from '@tanstack/react-query';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { publicKey } from '../../app/stores/context';
import { Badge, Button, Dialog, QuestionNavigator, cn, type NavigatorSegment } from '../../design';
import { DEFAULT_AUTOSAVE_MS, autosaveIntervalMs, examApi } from './examApi';
import { ExamImage } from './ExamImage';
import { isAnswered, kindOfQuestion, optionsOf, stringsOf, text } from './kinds';
import { ListeningPlayer } from './ListeningPlayer';
import { QuestionInput } from './QuestionInput';
import { ReadingSplitView, type ExamFontScale } from './ReadingSplitView';
import { SaveStatus } from './SaveStatus';
import { SectionTimer } from './SectionTimer';
import { ServerClock } from './serverClock';
import { SpeakingRecorder } from './SpeakingRecorder';
import type { ExamAttemptView, ExamGroup, ExamQuestion } from './types';
import { useAnswerSync } from './useAnswerSync';
import { WritingEditor } from './WritingEditor';

interface Flat {
  q: ExamQuestion;
  g: ExamGroup;
}

const isTyping = (t: EventTarget | null) => {
  const el = t as HTMLElement | null;
  if (!el) return false;
  return (
    el.tagName === 'TEXTAREA' ||
    el.isContentEditable ||
    (el.tagName === 'INPUT' && !['radio', 'checkbox', 'button'].includes((el as HTMLInputElement).type)) ||
    el.tagName === 'SELECT'
  );
};

function useSmallScreen(): boolean {
  const [small, setSmall] = useState(
    () => typeof window !== 'undefined' && window.matchMedia?.('(max-width: 767px)').matches,
  );
  useEffect(() => {
    const m = window.matchMedia?.('(max-width: 767px)');
    if (!m) return;
    const on = () => setSmall(m.matches);
    m.addEventListener('change', on);
    return () => m.removeEventListener('change', on);
  }, []);
  return small;
}

function flagStore(attemptId: string) {
  const key = `e9x.exam.flags.${attemptId}`;
  return {
    read(): Set<string> {
      try {
        return new Set(JSON.parse(sessionStorage.getItem(key) ?? '[]') as string[]);
      } catch {
        return new Set();
      }
    },
    write(s: Set<string>) {
      try {
        sessionStorage.setItem(key, JSON.stringify([...s]));
      } catch {
        /* flags are only a convenience */
      }
    },
  };
}

const TOEIC_PART_NAMES: Record<string, string> = {
  P1: 'Part 1: Photographs',
  P2: 'Part 2: Question-Response',
  P3: 'Part 3: Conversations',
  P4: 'Part 4: Short Talks',
  P5: 'Part 5: Incomplete Sentences',
  P6: 'Part 6: Text Completion',
  P7: 'Part 7: Reading Comprehension',
  LISTENING: 'Listening Block (Parts 1–4 • 45 phút)',
  READING: 'Reading Block (Parts 5–7 Tự phân bổ • 75 phút)',
};

function toeicPartOfType(typeCode: string): string | null {
  const m = /^TOEIC_(P[1-7])_/.exec(typeCode);
  return m ? m[1]! : null;
}

const VSTEP_SKILL_LABELS: Record<string, string> = {
  LISTENING: 'NGHE HIỂU',
  READING: 'ĐỌC HIỂU',
  WRITING: 'VIẾT LUẬN',
  SPEAKING: 'NÓI TRỰC TIẾP',
};

const FONT_WRAP_CLASS: Record<ExamFontScale, string> = {
  normal: 'text-base',
  large: 'text-[1.0625rem]',
  xlarge: 'text-lg',
};

export interface ExamRoomProps {
  view: ExamAttemptView;
  onView: (v: ExamAttemptView) => void;
  onRefresh: () => void;
  initialPracticeMode?: boolean;
  onExit?: () => void;
}

/**
 * Official Virtual Exam Room Simulator:
 * Adapts chrome, navigation layout, and authentic tools to each of the 6 exam systems:
 *   - IELTS     : Inspera / IDP / British Council Computer-Delivered IELTS (CDI)
 *   - TOEFL     : ETS® TOEFL iBT® TestReady Academic Chrome
 *   - TOEIC     : ETS® TOEIC® Listening & Reading CBT + Digital Answer Sheet
 *   - TOEIC_SW  : ETS® TOEIC® Speaking & Writing Headset Workstation
 *   - VSTEP     : Phần mềm thi trên máy tính chuẩn Khung 6 bậc Bộ GD&ĐT Việt Nam
 *   - APTIS     : British Council Aptis ESOL Computer Assessment
 */
export function ExamRoom({ view, onView, onRefresh, initialPracticeMode = false, onExit }: ExamRoomProps) {
  const { t } = useTranslation('exam');
  const section = view.currentSection!;
  const interval = useQuery({
    queryKey: publicKey('exam', 'autosave-interval'),
    queryFn: autosaveIntervalMs,
    staleTime: Infinity,
    retry: false,
  });
  const clock = useMemo(() => new ServerClock(view.serverNow), [view.serverNow]);
  const sync = useAnswerSync({
    attemptId: view.attemptId,
    clock,
    intervalMs: interval.data ?? DEFAULT_AUTOSAVE_MS,
    saved: view.saved,
  });
  const flat = useMemo<Flat[]>(
    () => section.groups.flatMap((g) => g.questions.map((q) => ({ q, g }))),
    [section],
  );
  const [index, setIndex] = useState(0);
  const [flags, setFlags] = useState<Set<string>>(() => flagStore(view.attemptId).read());
  const [recorded, setRecorded] = useState<Set<string>>(new Set());
  const [confirm, setConfirm] = useState(false);
  const [helpOpen, setHelpOpen] = useState(false);
  const [scratchOpen, setScratchOpen] = useState(false);
  const [scratchText, setScratchText] = useState<string>(() => {
    try {
      return sessionStorage.getItem(`e9x.exam.scratch.${view.attemptId}`) ?? '';
    } catch {
      return '';
    }
  });
  const [clockHidden, setClockHidden] = useState(false);
  const [fontScale, setFontScale] = useState<ExamFontScale>('normal');
  const [questionElapsed, setQuestionElapsed] = useState<Record<string, number>>({});
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [warn, setWarn] = useState<string | null>(null);
  const [dismissed, setDismissed] = useState(false);
  const [locked, setLocked] = useState(false);
  const [exiting, setExiting] = useState(false);
  const [practiceMode, setPracticeMode] = useState<boolean>(() => {
    if (initialPracticeMode) return true;
    try {
      return sessionStorage.getItem(`e9x.exam.practice.${view.attemptId}`) === '1';
    } catch {
      return false;
    }
  });
  const [groupViewOverride, setGroupViewOverride] = useState<boolean | null>(null);
  const small = useSmallScreen();

  const togglePracticeMode = () => {
    setPracticeMode((prev) => {
      const next = !prev;
      try {
        if (next) sessionStorage.setItem(`e9x.exam.practice.${view.attemptId}`, '1');
        else sessionStorage.removeItem(`e9x.exam.practice.${view.attemptId}`);
      } catch {
        /* ignore */
      }
      return next;
    });
  };

  const saveAndExit = async () => {
    if (locked || exiting) return;
    setExiting(true);
    try {
      await sync.flush();
    } finally {
      setExiting(false);
      if (onExit) onExit();
      else window.location.assign(`/mock-exams?exam=${encodeURIComponent(view.examCode)}`);
    }
  };

  const cur = flat[Math.min(index, flat.length - 1)];
  const curQuestionId = cur?.q.questionId;
  useEffect(() => {
    if (!curQuestionId) return;
    const id = setInterval(() => {
      setQuestionElapsed((prev) => ({
        ...prev,
        [curQuestionId]: (prev[curQuestionId] ?? 0) + 1,
      }));
    }, 1000);
    return () => clearInterval(id);
  }, [curQuestionId]);
  const sectionPos = view.sections.findIndex((s) => s.sectionId === section.sectionId) + 1;
  const last = sectionPos === view.sections.length;
  const recommend =
    small && !dismissed && view.examCode === 'IELTS' && (section.skill === 'READING' || section.skill === 'WRITING');

  //TOEIC & VSTEP use right-hand answer matrix sidebar; IELTS CDI, TOEFL iBT, APTIS & TOEIC_SW use authentic bottom dock
  const useSidebarMatrix = view.examCode === 'TOEIC' || view.examCode === 'VSTEP';

  const go = useCallback(
    (to: number) => {
      if (locked || to < 0 || to >= flat.length) return;
      void sync.flush();
      setIndex(to);
    },
    [flat.length, sync, locked],
  );

  const toggleFlag = useCallback(() => {
    if (!cur) return;
    setFlags((f) => {
      const next = new Set(f);
      if (!next.delete(cur.q.questionId)) next.add(cur.q.questionId);
      flagStore(view.attemptId).write(next);
      return next;
    });
  }, [cur, view.attemptId]);

  const updateScratch = (val: string) => {
    setScratchText(val);
    try {
      sessionStorage.setItem(`e9x.exam.scratch.${view.attemptId}`, val);
    } catch {
      /* ignore */
    }
  };

  useEffect(() => {
    if (!cur) return;
    const kind = kindOfQuestion(cur.q.typeCode, cur.q.content);
    const onKey = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey || isTyping(e.target)) return;
      if (confirm || helpOpen || locked || (e.target instanceof Element && e.target.closest('[role="dialog"]'))) {
        return;
      }
      if (e.key === 'ArrowRight') {
        e.preventDefault();
        go(index + 1);
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        go(index - 1);
      } else if (e.key === 'f' || e.key === 'F') {
        e.preventDefault();
        toggleFlag();
      } else if (/^[a-dA-D]$/.test(e.key) && (kind === 'MCQ_SINGLE' || kind === 'GAP_SELECT' || kind === 'MCQ_MULTI')) {
        const key = e.key.toUpperCase();
        const opts = Array.isArray(cur.q.content.options) ? cur.q.content.options : [];
        if (
          !opts.some(
            (o) => o && typeof o === 'object' && !Array.isArray(o) && String(o.key).toUpperCase() === key,
          )
        ) {
          return;
        }
        e.preventDefault();
        if (kind === 'MCQ_MULTI') {
          const now = Array.isArray(sync.values[cur.q.questionId])
            ? (sync.values[cur.q.questionId] as string[])
            : [];
          sync.setValue(
            cur.q.questionId,
            now.includes(key) ? now.filter((k) => k !== key) : [...now, key],
          );
        } else {
          sync.setValue(cur.q.questionId, key);
        }
      }
    };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, [cur, go, index, sync, toggleFlag, confirm, helpOpen, locked]);

  const finish = async () => {
    setBusy(true);
    setNotice(null);
    try {
      const ok = await sync.flush();
      if (!ok) {
        setNotice(t('finish.unsaved'));
        return;
      }
      if (last) {
        await examApi.submit(view.attemptId);
        onView(await examApi.get(view.attemptId));
      } else {
        onView(await examApi.finishSection(view.attemptId, section.sectionId));
      }
      setConfirm(false);
    } catch {
      setNotice(t('finish.failed'));
    } finally {
      setBusy(false);
    }
  };

  const expire = async () => {
    await sync.flush();
    onRefresh();
  };

  // Unified TOEIC Listening (P1-P4) or Reading (P5-P7) block quick-jump tabs (declared before early return for hook order)
  const toeicSubParts = useMemo(() => {
    if (view.examCode !== 'TOEIC') return [];
    const buckets = new Map<string, { part: string; firstIdx: number; lastIdx: number; total: number; done: number }>();
    flat.forEach((entry, idx) => {
      const part = toeicPartOfType(entry.q.typeCode);
      if (!part) return;
      const done = isAnswered(sync.values[entry.q.questionId]) ? 1 : 0;
      const prev = buckets.get(part);
      if (!prev) {
        buckets.set(part, { part, firstIdx: idx, lastIdx: idx, total: 1, done });
      } else {
        prev.lastIdx = idx;
        prev.total += 1;
        prev.done += done;
      }
    });
    return buckets.size >= 2 ? Array.from(buckets.values()) : [];
  }, [view.examCode, flat, sync.values]);

  const curKindForCluster = cur ? kindOfQuestion(cur.q.typeCode, cur.q.content) : null;
  const canClusterGroup = Boolean(
    cur &&
      cur.g.questions.length > 1 &&
      curKindForCluster !== 'SPEAKING_RESPONSE' &&
      curKindForCluster !== 'ESSAY',
  );
  const defaultClusterGroup = Boolean(
    cur &&
      ((view.examCode === 'TOEIC' && /^TOEIC_P[3467]_/.test(cur.q.typeCode)) ||
        // Official IELTS CDI, MOET VSTEP Reading & British Council Aptis show the full Part/Passage question sheet at once
        ((view.examCode === 'IELTS' || view.examCode === 'APTIS' || view.examCode === 'VSTEP') && flat.length >= 8) ||
        practiceMode),
  );
  const isQuestionCluster = canClusterGroup && (groupViewOverride ?? defaultClusterGroup);
  const curGroupId = cur?.g.groupId ?? '';
  const clusterEntries = useMemo(() => {
    if (!isQuestionCluster || !curGroupId) return [];
    return flat
      .map((entry, idx) => ({ ...entry, idx }))
      .filter((entry) => entry.g.groupId === curGroupId);
  }, [isQuestionCluster, flat, curGroupId]);

  // Bring the selected question into view inside a cluster (navigator click, Next / Previous), and put the caret in its first field
  const prevIndexRef = useRef(index);
  useEffect(() => {
    if (prevIndexRef.current === index) return;
    prevIndexRef.current = index;
    if (!isQuestionCluster || !curQuestionId) return;
    const el = document.getElementById(`exam-q-${curQuestionId}`);
    if (!el) return;
    el.scrollIntoView({ behavior: 'smooth', block: 'center' });
    const field = el.querySelector<HTMLElement>('input:not([type="radio"]):not([type="checkbox"]), select, textarea');
    field?.focus({ preventScroll: true });
  }, [index, isQuestionCluster, curQuestionId]);

  // Segmented bottom dock for multi-group IELTS CDI & Aptis ESOL sections (TOEFL keeps flat 1..N row per ETS TestReady)
  const navSegments = useMemo<NavigatorSegment[] | undefined>(() => {
    if ((view.examCode !== 'IELTS' && view.examCode !== 'APTIS') || section.groups.length < 2) return undefined;
    const label = section.skill === 'READING' ? 'Passage' : section.skill === 'SPEAKING' || section.skill === 'WRITING' ? 'Task' : 'Part';
    let start = 0;
    return section.groups.map((g, gi) => {
      const seg = { label: `${label} ${gi + 1}`, start, end: start + g.questions.length - 1 };
      start += g.questions.length;
      return seg;
    });
  }, [view.examCode, section]);

  const curAudioId = cur ? text(cur.q.content.audioMediaId) || text(cur.g.content.audioMediaId) : '';

  if (!cur) return <p role="status" className="p-6">{t('empty')}</p>;

  const kind = kindOfQuestion(cur.q.typeCode, cur.q.content);
  const audioId = curAudioId;
  const groupImageId = text(cur.g.content.imageMediaId);
  const imageId = text(cur.q.content.imageMediaId) || groupImageId;
  const passage = text(cur.g.content.passage);
  const speakSeconds = typeof cur.q.content.speakSeconds === 'number' ? cur.q.content.speakSeconds : 120;
  const prepareSeconds = typeof cur.q.content.prepareSeconds === 'number' ? cur.q.content.prepareSeconds : 0;

  const audioIds = new Set(
    flat.map((f) => text(f.q.content.audioMediaId) || text(f.g.content.audioMediaId)).filter(Boolean),
  );
  const persistentAudio = audioIds.size === 1 ? [...audioIds][0] : null;

  // Continuous ETS question numbering in 2-Block TOEIC Reading: Q101–200 for Full Test (100R) and Q26–50 for Mini-Test (25R)
  const questionOffset =
    view.examCode === 'TOEIC' &&
    section.sectionId === 'READING' &&
    view.sections[0]?.sectionId === 'LISTENING' &&
    flat.length >= 20
      ? flat.length
      : 0;

  const navQuestions = flat.map((f, i) => ({
    id: f.q.questionId,
    number: questionOffset + i + 1,
    answered: isAnswered(sync.values[f.q.questionId]) || recorded.has(f.q.questionId),
    flagged: flags.has(f.q.questionId),
  }));
  const answeredCount = navQuestions.filter((q) => q.answered).length;
  const candidateCode = `E9X-${view.attemptId.slice(0, 6).toUpperCase()}`;

  const isIelts = view.examCode === 'IELTS';
  const stepOneByOneInCluster = view.examCode !== 'TOEIC' || practiceMode;
  // IELTS, Aptis & VSTEP move one question at a time (scrolling within the sheet); strict TOEIC jumps 3-question set by set
  const prevStepIndex = !stepOneByOneInCluster && isQuestionCluster && clusterEntries.length > 0 ? clusterEntries[0]!.idx - 1 : index - 1;
  const nextStepIndex =
    !stepOneByOneInCluster && isQuestionCluster && clusterEntries.length > 0
      ? clusterEntries[clusterEntries.length - 1]!.idx + 1
      : index + 1;

  const topChromeClass =
    view.examCode === 'IELTS'
      ? 'exam-bar-ielts'
      : view.examCode === 'TOEFL'
        ? 'exam-bar-toefl'
        : view.examCode === 'TOEIC_SW'
          ? 'exam-bar-toeic-sw'
          : view.examCode === 'VSTEP'
            ? 'exam-bar-vstep'
            : view.examCode === 'APTIS'
              ? 'exam-bar-aptis'
              : 'exam-bar-toeic';

  const brandIdentity = () => {
    switch (view.examCode) {
      case 'IELTS':
        return (
          <div className="flex items-center gap-2.5">
            <span className="exam-emblem-ielts rounded-md px-2.5 py-1 font-sans text-sm font-black tracking-wider">
              IELTS™
            </span>
            <div className="leading-tight">
              <div className="text-xs font-extrabold uppercase tracking-wider">Computer-Delivered Exam (CDI)</div>
              <div className="text-[11px] opacity-90">Candidate: {candidateCode}</div>
            </div>
          </div>
        );
      case 'TOEFL':
        return (
          <div className="flex items-center gap-2.5">
            <span className="exam-bar-chip rounded-md px-2.5 py-1 font-sans text-sm font-black tracking-wider">
              ETS® TOEFL iBT®
            </span>
            <div className="leading-tight">
              <div className="text-xs font-extrabold uppercase tracking-wider">TestReady™ Academic Simulator</div>
              <div className="text-[11px] opacity-90">Center Seat: {candidateCode}</div>
            </div>
          </div>
        );
      case 'TOEIC_SW':
        return (
          <div className="flex items-center gap-2.5">
            <span className="exam-bar-chip rounded-md px-2.5 py-1 font-sans text-sm font-black tracking-wider">
              ETS® TOEIC® S&amp;W
            </span>
            <div className="leading-tight">
              <div className="text-xs font-extrabold uppercase tracking-wider">Speaking &amp; Writing Workstation</div>
              <div className="text-[11px] opacity-90">🎧 Headset &amp; Mic Active • {candidateCode}</div>
            </div>
          </div>
        );
      case 'VSTEP':
        return (
          <div className="flex items-center gap-2.5">
            <span className="exam-bar-chip rounded-md px-2.5 py-1 font-sans text-sm font-black tracking-wider">
              🇻🇳 VSTEP B1–C1
            </span>
            <div className="leading-tight">
              <div className="text-xs font-extrabold uppercase tracking-wider">
                Phần mềm Thi ĐGNL Ngoại Ngữ Bộ GD&amp;ĐT
              </div>
              <div className="text-[11px] opacity-90">Số báo danh: {candidateCode}</div>
            </div>
          </div>
        );
      case 'APTIS':
        return (
          <div className="flex items-center gap-2.5">
            <span className="exam-bar-chip rounded-md px-2.5 py-1 font-sans text-sm font-black tracking-wider">
              BRITISH COUNCIL
            </span>
            <div className="leading-tight">
              <div className="text-xs font-extrabold uppercase tracking-wider">Aptis ESOL Computer Assessment</div>
              <div className="text-[11px] opacity-90">Candidate ID: {candidateCode}</div>
            </div>
          </div>
        );
      default:
        return (
          <div className="flex items-center gap-2.5">
            <span className="exam-bar-chip rounded-md px-2.5 py-1 font-sans text-sm font-black tracking-wider">
              ETS® TOEIC®
            </span>
            <div className="leading-tight">
              <div className="text-xs font-extrabold uppercase tracking-wider">Listening &amp; Reading Official CBT</div>
              <div className="text-[11px] opacity-90">Examinee: {candidateCode}</div>
            </div>
          </div>
        );
    }
  };

  const timerNode = (
    <div className="flex items-center gap-2">
      <div className={cn(clockHidden && 'sr-only')}>
        <SectionTimer
          endsAt={section.endsAt}
          serverNow={view.serverNow}
          durationSec={section.durationSec}
          onResync={onRefresh}
          onExpire={() => void expire()}
          onWarn={(l) => {
            setClockHidden(false);
            setWarn(t(l === 'warn5' ? 'warn.five' : 'warn.one'));
          }}
        />
      </div>
      {clockHidden && (
        <span className="exam-bar-chip rounded-xl px-3 py-1.5 font-mono text-xs font-bold">
          ⏱️ Đã ẩn giờ
        </span>
      )}
      <button
        type="button"
        data-testid="btn-toggle-clock"
        aria-pressed={clockHidden}
        onClick={() => setClockHidden((h) => !h)}
        className="exam-bar-btn cursor-pointer rounded-lg px-2.5 py-1.5 text-xs font-bold transition-colors"
      >
        {clockHidden ? 'Hiện giờ' : 'Ẩn giờ'}
      </button>
    </div>
  );

  const fontSwitcher = (
    <div className="hidden items-center gap-0.5 rounded-lg bg-surface/15 p-0.5 sm:flex" role="group" aria-label="Cỡ chữ phòng thi">
      {(
        [
          { id: 'normal', label: 'A' },
          { id: 'large', label: 'A+' },
          { id: 'xlarge', label: 'A++' },
        ] as const
      ).map((fs) => (
        <button
          key={fs.id}
          type="button"
          onClick={() => setFontScale(fs.id)}
          aria-pressed={fontScale === fs.id}
          className={cn(
            'cursor-pointer rounded-md px-2 py-1 text-xs font-black transition-colors',
            fontScale === fs.id ? 'bg-surface text-ink' : 'exam-bar-chip hover:bg-surface/25',
          )}
        >
          {fs.label}
        </button>
      ))}
    </div>
  );

  const body = (
    <div className={cn('flex flex-col gap-4', FONT_WRAP_CLASS[fontScale])}>
      {/* Exam-authentic contextual banners inside the question sheet */}
      {view.examCode === 'TOEFL' && section.skill === 'LISTENING' && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-info/30 bg-info-bg px-4 py-2.5 text-xs font-bold text-info">
          <span>🎓 ETS® Academic Lecture Hall — Bản ghi âm chỉ phát 1 lần duy nhất (Single-Play Lock)</span>
          <span>Mẹo: Mở &ldquo;Bảng nháp&rdquo; trên thanh công cụ để tốc ký ý chính</span>
        </div>
      )}
      {view.examCode === 'TOEIC' && section.skill === 'LISTENING' && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-info/30 bg-info-bg px-4 py-2 text-xs font-bold text-info">
          <span>🔒 ETS® Audio Protocol — Không tạm dừng, không tua lại • Đọc trước cụm 3 câu hỏi (Previewing)</span>
          <span>{TOEIC_PART_NAMES[section.sectionId] ?? section.sectionId}</span>
        </div>
      )}
      {view.examCode === 'TOEIC' && section.skill === 'READING' && toeicSubParts.length >= 2 && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-line bg-sunken px-3.5 py-2 text-xs font-semibold text-ink">
          <span>⏱️ Chuẩn ETS 75 phút gộp chung Reading: Tự do chuyển qua lại giữa Part 5, Part 6 &amp; Part 7</span>
          <span className="text-muted">Gợi ý: Part 5 ≤ 10′ • Part 6 ≤ 8′ • Part 7 ≈ 55′</span>
        </div>
      )}
      {toeicSubParts.length >= 2 && (
        <div
          data-testid="toeic-part-jump-bar"
          className="no-scrollbar flex flex-nowrap items-center gap-1.5 overflow-x-auto rounded-xl border border-line bg-paper p-1.5 sm:flex-wrap"
        >
          {toeicSubParts.map((sp) => {
            const active = index >= sp.firstIdx && index <= sp.lastIdx;
            return (
              <button
                key={sp.part}
                type="button"
                data-testid={`toeic-jump-${sp.part}`}
                aria-pressed={active}
                onClick={() => go(sp.firstIdx)}
                className={cn(
                  'shrink-0 cursor-pointer whitespace-nowrap rounded-lg border px-3 py-1.5 text-xs font-bold transition-colors',
                  active
                    ? 'border-primary bg-primary text-on-primary shadow-xs'
                    : 'border-line bg-surface text-ink hover:border-primary/40 hover:bg-sunken',
                )}
              >
                {TOEIC_PART_NAMES[sp.part] ?? sp.part} ({sp.done}/{sp.total})
              </button>
            );
          })}
        </div>
      )}
      {view.examCode === 'TOEIC_SW' && kind === 'SPEAKING_RESPONSE' && (
        <div className="flex flex-wrap items-center gap-3 rounded-xl border border-primary/30 bg-sunken px-4 py-2.5 text-xs font-extrabold text-ink">
          <span>⏱️ PREPARATION TIME: {prepareSeconds}s</span>
          <span aria-hidden="true">•</span>
          <span>🎙️ RESPONSE TIME: {speakSeconds}s</span>
          <span aria-hidden="true">•</span>
          <span className="text-muted">Hệ thống tự động thu và nộp file âm thanh khi hết giờ</span>
        </div>
      )}
      {view.examCode === 'VSTEP' && section.skill === 'WRITING' && (
        <div className="rounded-xl border border-info/30 bg-info-bg px-4 py-2.5 text-xs font-bold text-info">
          ⚖️ Quy chế chấm thi Bộ GD&amp;ĐT: Điểm Kỹ năng Viết = (Task 1 + 2 × Task 2) / 3 • Tắt tự động sửa lỗi chính tả (Spell-check OFF).
        </div>
      )}
      {view.examCode === 'IELTS' && section.skill === 'WRITING' && (
        <div className="rounded-xl border border-line bg-sunken px-4 py-2.5 text-xs font-bold text-ink">
          ✍️ IELTS CDI Writing: Task 1 khuyến nghị 20 phút (≥150 từ) • Task 2 khuyến nghị 40 phút (≥250 từ, trọng số gấp đôi Task 1).
        </div>
      )}

      {/* Question Number, Per-Question Pacing Stopwatch & Type Header Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line pb-3">
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center rounded-lg bg-primary px-2.5 py-1 font-mono text-xs font-black text-on-primary">
            {isQuestionCluster && clusterEntries.length > 1
              ? `Questions ${questionOffset + clusterEntries[0]!.idx + 1}–${questionOffset + clusterEntries[clusterEntries.length - 1]!.idx + 1} / ${questionOffset + flat.length}`
              : `Question ${questionOffset + index + 1} / ${questionOffset + flat.length}`}
          </span>
          {text(cur.g.content.title) && (
            <h2 className="font-sans text-base font-extrabold text-ink sm:text-lg">
              {text(cur.g.content.title)}
            </h2>
          )}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {canClusterGroup && (
            <button
              type="button"
              data-testid="btn-toggle-group-view"
              aria-pressed={isQuestionCluster}
              onClick={() => setGroupViewOverride(!isQuestionCluster)}
              className={cn(
                'cursor-pointer rounded-lg border px-2.5 py-1 text-xs font-extrabold transition-colors',
                isQuestionCluster
                  ? 'border-primary/40 bg-primary/10 text-primary'
                  : 'border-line bg-surface text-ink hover:border-primary/40 hover:bg-sunken',
              )}
            >
              {isQuestionCluster ? '1️⃣ Xem từng câu' : `📑 Xem cả cụm (${cur.g.questions.length} câu)`}
            </button>
          )}
          {!isIelts && (() => {
            const spent = questionElapsed[cur.q.questionId] ?? 0;
            const minWords = typeof cur.q.content.minWords === 'number' ? cur.q.content.minWords : 0;
            const recommended =
              kind === 'ESSAY'
                ? minWords >= 220
                  ? 2400
                  : minWords >= 100
                    ? 1200
                    : 480
                : kind === 'SPEAKING_RESPONSE'
                  ? prepareSeconds + speakSeconds
                  : Math.max(30, Math.min(300, Math.round(section.durationSec / Math.max(1, flat.length))));
            const fmt = (sec: number) =>
              `${String(Math.floor(sec / 60)).padStart(2, '0')}:${String(sec % 60).padStart(2, '0')}`;
            const overBudget = spent > recommended;
            return (
              <span
                data-testid="question-pacing-timer"
                data-elapsed-sec={spent}
                className={cn(
                  'inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 font-mono text-xs font-bold tabular-nums',
                  overBudget
                    ? 'border-warning/50 bg-warning-bg text-warning'
                    : 'border-line bg-sunken text-ink',
                )}
              >
                <span aria-hidden="true">⏱️</span>
                <span>
                  Câu này: {fmt(spent)} / {fmt(recommended)}
                </span>
              </span>
            );
          })()}
          {!isIelts && (
            <Badge tone={flags.has(cur.q.questionId) ? 'warning' : 'neutral'}>
              {flags.has(cur.q.questionId) ? '⚑ Đã đánh dấu xem lại' : `${cur.q.points} pt`}
            </Badge>
          )}
        </div>
      </div>

      {text(cur.g.content.instructions) && (
        <p className="rounded-lg border border-line bg-paper px-3.5 py-2 text-xs font-semibold text-muted sm:text-sm">
          {text(cur.g.content.instructions)}
        </p>
      )}
      {isQuestionCluster && clusterEntries.length > 1 ? (
        <>
          {groupImageId && <ExamImage key={groupImageId} mediaId={groupImageId} />}
          {(() => {
            // One shared option box for runs of matching items with the same list (IELTS List of Headings / features / endings)
            const matchRuns = new Map<number, { choices: { key: string; text: string }[]; instruction: string; heading: string }>();
            const shared = new Set<string>();
            let k = 0;
            while (k < clusterEntries.length) {
              const e0 = clusterEntries[k]!;
              const sig = kindOfQuestion(e0.q.typeCode, e0.q.content) === 'MATCHING' ? JSON.stringify(e0.q.content.choices ?? null) : '';
              let j = k + 1;
              while (
                sig &&
                j < clusterEntries.length &&
                kindOfQuestion(clusterEntries[j]!.q.typeCode, clusterEntries[j]!.q.content) === 'MATCHING' &&
                JSON.stringify(clusterEntries[j]!.q.content.choices ?? null) === sig
              ) {
                j++;
              }
              if (sig && j - k >= 2) {
                const choices = optionsOf(e0.q.content.choices);
                const heading = /HEADINGS/.test(e0.q.typeCode)
                  ? 'List of Headings'
                  : /SENTENCE_ENDINGS/.test(e0.q.typeCode)
                    ? 'List of Sentence Endings'
                    : /FROM_LIST/.test(e0.q.typeCode)
                      ? 'Word List'
                      : 'List of Options';
                matchRuns.set(clusterEntries[k]!.idx, { choices, instruction: text(e0.q.content.instruction), heading });
                for (let m = k; m < j; m++) shared.add(clusterEntries[m]!.q.questionId);
              }
              k = j;
            }
            return (
              <div data-testid="toeic-question-set" className="flex flex-col gap-4">
                {clusterEntries.map((entry) => {
                  const qKind = kindOfQuestion(entry.q.typeCode, entry.q.content);
                  const qImg = text(entry.q.content.imageMediaId);
                  const isCurrent = entry.idx === index;
                  const run = matchRuns.get(entry.idx);
                  return (
                    <div key={entry.q.questionId} className="flex flex-col gap-4">
                      {run && (
                        <div data-testid="shared-choice-list" className="rounded-xl border border-edge bg-paper p-4">
                          {run.instruction && <p className="mb-2 font-serif text-base text-ink">{run.instruction}</p>}
                          <p className="mb-1.5 text-xs font-extrabold uppercase tracking-wider text-primary">{run.heading}</p>
                          <ul className="flex flex-col gap-1 text-sm text-ink">
                            {run.choices.map((c) => (
                              <li key={c.key}>
                                <span className="mr-1.5 inline-block min-w-7 font-bold">{c.key}</span>
                                {c.text}
                              </li>
                            ))}
                          </ul>
                        </div>
                      )}
                      <div
                        id={`exam-q-${entry.q.questionId}`}
                        onClick={() => setIndex(entry.idx)}
                        className={cn(
                          'scroll-mt-28 scroll-mb-28 rounded-xl border p-4 transition-colors',
                          isCurrent ? 'border-primary bg-paper/70' : 'border-line bg-surface',
                        )}
                      >
                        <div className="mb-2 flex items-center justify-between gap-2">
                          <span className="font-mono text-xs font-extrabold text-primary">Câu {questionOffset + entry.idx + 1}</span>
                          <button
                            type="button"
                            aria-pressed={flags.has(entry.q.questionId)}
                            onClick={(ev) => {
                              ev.stopPropagation();
                              setFlags((f) => {
                                const next = new Set(f);
                                if (!next.delete(entry.q.questionId)) next.add(entry.q.questionId);
                                flagStore(view.attemptId).write(next);
                                return next;
                              });
                            }}
                            className="cursor-pointer rounded-md border border-line bg-surface px-2 py-0.5 text-[11px] font-semibold text-muted hover:text-ink"
                          >
                            {flags.has(entry.q.questionId) ? '⚑ Đã đánh dấu' : '⚑ Đánh dấu'}
                          </button>
                        </div>
                        {qImg && qImg !== groupImageId && (
                          <div className="mb-3">
                            <ExamImage key={qImg} mediaId={qImg} />
                          </div>
                        )}
                        <QuestionInput
                          kind={qKind}
                          content={entry.q.content}
                          value={sync.values[entry.q.questionId]}
                          onChange={(v) => sync.setValue(entry.q.questionId, v)}
                          number={questionOffset + entry.idx + 1}
                          sharedChoices={shared.has(entry.q.questionId)}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            );
          })()}
        </>
      ) : kind === 'ESSAY' ? (
        (() => {
          const draft = typeof sync.values[cur.q.questionId] === 'string' ? (sync.values[cur.q.questionId] as string) : '';
          const keywords = stringsOf(cur.q.content.keywords);
          const studentPosts = stringsOf(cur.q.content.studentPosts);
          const inboxStimulus =
            text(cur.q.content.receivedEmail) ||
            text(cur.q.content.receivedMessage) ||
            text(cur.q.content.clubNotice) ||
            text(cur.q.content.clubContext);
          const readingPassage = text(cur.q.content.readingPassage);
          const lecturePoints = text(cur.q.content.lecturePoints);
          const professorPrompt = text(cur.q.content.professorPrompt);
          const hideSpoilers = Boolean(audioId) && !practiceMode;
          const collapseSpoilers = Boolean(audioId) && practiceMode;
          const matchKw = (kw: string) => {
            const cleanKw = kw.trim().toLowerCase();
            if (!cleanKw) return false;
            const stem = cleanKw.length >= 5 && cleanKw.endsWith('e') ? cleanKw.slice(0, -1) : cleanKw;
            const esc = stem.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
            return new RegExp(`\\b${esc}[a-z]*`, 'i').test(draft);
          };
          const matchedCount = keywords.filter(matchKw).length;
          const sentenceBreaks = draft
            .trim()
            .split(/[.!?]+/)
            .map((s) => s.trim())
            .filter(Boolean).length;

          const headerTitle =
            cur.q.typeCode === 'IELTS_W_GT_TASK1'
              ? '✉️ IELTS General Training Writing Task 1 (≥150 words)'
              : cur.q.typeCode === 'IELTS_W_AC_TASK1'
                ? '📊 IELTS Academic Writing Task 1 (≥150 words)'
                : cur.q.typeCode === 'IELTS_W_TASK2'
                  ? '📝 IELTS Writing Task 2 Essay (≥250 words)'
                  : cur.q.typeCode === 'TOEFL_W_INTEGRATED'
                    ? '🎓 ETS® TOEFL iBT® Integrated Writing (Reading + Lecture • 20 Minutes)'
                    : cur.q.typeCode === 'TOEFL_W_ACADEMIC_DISCUSSION'
                      ? '💬 ETS® TOEFL iBT® Writing for an Academic Discussion (10 Minutes)'
                      : cur.q.typeCode === 'VSTEP_W_TASK1_INTERACTION'
                        ? '✉️ VSTEP Kỹ năng Viết — Task 1 Thư / Email phản hồi (≥120 từ)'
                        : cur.q.typeCode === 'VSTEP_W_TASK2_ESSAY'
                          ? '📝 VSTEP Kỹ năng Viết — Task 2 Bài luận học thuật (≥250 từ)'
                          : cur.q.typeCode === 'APTIS_W_DUAL_REGISTER_EMAIL'
                            ? '🇬🇧 Aptis ESOL Writing Part 4 — Dual-Register Club Emails'
                            : cur.q.typeCode === 'APTIS_W_SHORT_TEXT_CHAT'
                              ? '💬 Aptis ESOL Writing Parts 1–3 — Member Chat & Short Responses'
                              : cur.q.typeCode === 'TOEIC_SW_W_PICTURE_SENTENCE'
                                ? '🖼️ ETS® TOEIC® Writing Q1–5 — Viết 1 câu theo Tranh & 2 Từ khoá'
                                : cur.q.typeCode === 'TOEIC_SW_W_EMAIL_RESPONSE'
                                  ? '📨 ETS® TOEIC® Writing Q6–7 — Phản hồi Email Doanh nghiệp (10 phút)'
                                  : '📝 ETS® TOEIC® Writing Q8 — Opinion Essay (30 phút • ≥300 từ)';

          const headerHint =
            cur.q.typeCode === 'IELTS_W_TASK2' || cur.q.typeCode === 'VSTEP_W_TASK2_ESSAY'
              ? '~40 phút • Hệ số ×2'
              : cur.q.typeCode === 'IELTS_W_AC_TASK1' || cur.q.typeCode === 'IELTS_W_GT_TASK1' || cur.q.typeCode === 'VSTEP_W_TASK1_INTERACTION'
                ? '~20 phút • Hệ số ×1'
                : cur.q.typeCode === 'TOEFL_W_ACADEMIC_DISCUSSION'
                  ? '10 phút • ≥100 từ'
                  : cur.q.typeCode === 'TOEFL_W_INTEGRATED'
                    ? '20 phút • 150–225 từ'
                    : '';

          return (
            <div
              className="grid gap-5 md:grid-cols-2"
              data-testid={isIelts ? 'ielts-writing-split-view' : 'writing-split-view'}
              data-exam-writing={view.examCode}
            >
              <div className="flex min-w-0 flex-col gap-3 rounded-xl border border-edge/50 bg-paper p-4 sm:p-5 md:max-h-[72vh] md:overflow-y-auto">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line pb-2 text-xs font-extrabold uppercase tracking-wider text-primary">
                  <span>{headerTitle}</span>
                  {headerHint && <span className="text-muted">{headerHint}</span>}
                </div>
                {keywords.length > 0 && (
                  <div
                    data-testid="keyword-check-bar"
                    className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-line bg-sunken px-3.5 py-2 font-sans text-xs"
                  >
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-extrabold text-ink">
                        Từ khoá bắt buộc ({matchedCount}/{keywords.length}):
                      </span>
                      {keywords.map((kw) => {
                        const hit = matchKw(kw);
                        return (
                          <span
                            key={kw}
                            data-testid={`keyword-pill-${kw}`}
                            data-matched={hit ? 'true' : 'false'}
                            className={cn(
                              'inline-flex items-center gap-1 rounded-lg border px-2.5 py-0.5 font-mono font-bold transition-colors',
                              hit ? 'border-success/40 bg-success-bg text-success' : 'border-line bg-surface text-ink',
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
                )}
                {inboxStimulus && (
                  <div className="whitespace-pre-line rounded-xl border border-line bg-surface p-3.5 font-serif text-sm leading-relaxed text-ink">
                    {inboxStimulus}
                  </div>
                )}
                {readingPassage && (
                  <div className="whitespace-pre-line rounded-xl border border-line bg-surface p-3.5 text-sm leading-relaxed text-ink">
                    <p className="mb-1 text-xs font-extrabold uppercase tracking-wider text-primary">Academic Reading Passage</p>
                    {readingPassage}
                  </div>
                )}
                {!hideSpoilers &&
                  lecturePoints &&
                  (collapseSpoilers ? (
                    <details className="rounded-xl border border-line bg-sky-bg p-3.5 text-sm leading-relaxed text-ink">
                      <summary className="cursor-pointer text-xs font-extrabold uppercase tracking-wider text-sky">
                        🎧 Mở gợi ý luận điểm bài giảng (Chế độ Luyện đề)
                      </summary>
                      <p className="mt-2 whitespace-pre-line">{lecturePoints}</p>
                    </details>
                  ) : (
                    <div className="whitespace-pre-line rounded-xl border border-line bg-sky-bg p-3.5 text-sm leading-relaxed text-ink">
                      <p className="mb-1 text-xs font-extrabold uppercase tracking-wider text-sky">Lecture Counter-Points</p>
                      {lecturePoints}
                    </div>
                  ))}
                {hideSpoilers && lecturePoints && (
                  <div className="rounded-xl border border-info/30 bg-info-bg px-3.5 py-2.5 text-xs font-bold text-info">
                    🎧 Lắng nghe bài giảng phản biện ở trình phát phía trên và tốc ký vào &ldquo;Bảng nháp&rdquo; (ẩn nội dung bài nghe chuẩn phòng thi ETS).
                  </div>
                )}
                {professorPrompt && (
                  <div className="flex flex-col gap-2.5 rounded-xl border border-line bg-surface p-3.5">
                    <p className="font-sans text-sm font-extrabold text-primary">{professorPrompt}</p>
                    {studentPosts.length > 0 && (
                      <div className="flex flex-col gap-2">
                        {studentPosts.map((post) => (
                          <div key={post} className="rounded-xl border border-line bg-paper p-3 text-xs leading-relaxed text-ink">
                            {post}
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}
                <p className="whitespace-pre-line font-serif text-base leading-relaxed text-ink">
                  {text(cur.q.content.prompt)}
                </p>
                {imageId && <ExamImage key={imageId} mediaId={imageId} />}
              </div>
              <div className="flex min-w-0 flex-col gap-2 rounded-xl border border-line bg-surface p-4 shadow-xs sm:p-5">
                <WritingEditor
                  value={draft}
                  onChange={(v) => sync.setValue(cur.q.questionId, v)}
                  minWords={typeof cur.q.content.minWords === 'number' ? cur.q.content.minWords : undefined}
                />
              </div>
            </div>
          );
        })()
      ) : (
        <>
          {imageId && <ExamImage key={imageId} mediaId={imageId} />}
          {kind === 'SPEAKING_RESPONSE' && (
            <QuestionInput
              kind={kind}
              content={cur.q.content}
              value={undefined}
              onChange={() => undefined}
              number={index + 1}
              hideListeningSpoilers={Boolean(audioId) && !practiceMode}
              collapseListeningSpoilers={Boolean(audioId) && practiceMode}
            />
          )}
          {isIelts && kind === 'SPEAKING_RESPONSE' && cur.q.typeCode === 'IELTS_S_PART2' && !scratchOpen && (
            <div>
              <button
                type="button"
                data-testid="btn-open-cuecard-notes"
                onClick={() => setScratchOpen(true)}
                className="cursor-pointer rounded-xl border border-primary/40 bg-primary/10 px-3 py-1.5 text-xs font-extrabold text-primary transition-colors hover:bg-primary/15"
              >
                📝 Mở giấy nháp 1 phút (Cue Card Notes)
              </button>
            </div>
          )}
          {kind === 'SPEAKING_RESPONSE' ? (
            <SpeakingRecorder
              key={cur.q.questionId}
              speakSeconds={speakSeconds}
              prepareSeconds={prepareSeconds}
              upload={(blob) => examApi.recording(view.attemptId, cur.q.questionId, blob)}
              onPhase={(p) => setLocked(p === 'preparing' || p === 'recording' || p === 'uploading')}
              onUploaded={() => setRecorded((r) => new Set(r).add(cur.q.questionId))}
            />
          ) : (
            <QuestionInput
              kind={kind}
              content={cur.q.content}
              value={sync.values[cur.q.questionId]}
              onChange={(v) => sync.setValue(cur.q.questionId, v)}
              number={questionOffset + index + 1}
              blindListening={view.examCode === 'TOEIC' && /^TOEIC_P[12]_/.test(cur.q.typeCode)}
            />
          )}
        </>
      )}
    </div>
  );

  return (
    <div
      data-testid="virtual-exam-room"
      data-exam-skin={view.examCode}
      className="flex min-h-screen flex-col bg-paper text-ink"
    >
      {/* 1. AUTHENTIC OFFICIAL EXAM SOFTWARE TOP CHROME (COMPACT RESPONSIVE ON MOBILE & IPAD) */}
      <header className={cn('sticky top-0 z-20 border-b border-line/40 px-3 py-2 shadow-xs sm:px-6 sm:py-2.5', topChromeClass)}>
        <div className="mx-auto flex max-w-[92rem] flex-wrap items-center justify-between gap-2 sm:gap-3">
          <div className="flex min-w-0 items-center gap-2.5 sm:gap-4">
            {brandIdentity()}
            <div className="hidden h-7 w-px bg-surface/25 md:block" aria-hidden="true" />
            <div className="min-w-0">
              <h1 className="truncate font-sans text-xs font-extrabold tracking-tight sm:text-base">
                {view.title ?? view.examCode}
              </h1>
              <p className="truncate text-[11px] font-semibold opacity-95 sm:text-xs">
                <span>{t('section.of', { n: sectionPos, total: view.sections.length })}</span>
                <span> · </span>
                <span>
                  {view.examCode === 'TOEIC'
                    ? (TOEIC_PART_NAMES[section.sectionId] ?? section.sectionId)
                    : (section.skill ?? section.sectionId)}
                </span>
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
            <div className="hidden sm:block">{fontSwitcher}</div>
            <button
              type="button"
              data-testid="btn-toggle-practice-mode"
              aria-pressed={practiceMode}
              onClick={togglePracticeMode}
              title="Chế độ Luyện đề mở khoá tua/tốc độ Audio và xem cả cụm câu hỏi"
              className="exam-bar-btn cursor-pointer rounded-lg px-2 py-1.5 text-xs font-bold sm:px-2.5"
            >
              <span aria-hidden="true">{practiceMode ? '🎓' : '🔒'}</span>
              <span className="sr-only sm:not-sr-only"> {practiceMode ? 'Chế độ Luyện đề' : 'Thi nghiêm túc'}</span>
            </button>
            <button
              type="button"
              data-testid="btn-toggle-scratchpad"
              aria-pressed={scratchOpen}
              onClick={() => setScratchOpen((s) => !s)}
              className="exam-bar-btn cursor-pointer rounded-lg px-2 py-1.5 text-xs font-bold sm:px-2.5"
            >
              <span aria-hidden="true">📝</span>
              <span className="sr-only sm:not-sr-only"> Bảng nháp</span>
            </button>
            <button
              type="button"
              data-testid="btn-exam-help"
              onClick={() => setHelpOpen(true)}
              className="exam-bar-btn cursor-pointer rounded-lg px-2 py-1.5 text-xs font-bold sm:px-2.5"
            >
              <span aria-hidden="true">?</span>
              <span className="sr-only sm:not-sr-only"> Hướng dẫn</span>
            </button>
            <button
              type="button"
              data-testid="btn-save-and-exit"
              disabled={locked || exiting}
              onClick={() => void saveAndExit()}
              className="exam-bar-btn cursor-pointer rounded-lg px-2 py-1.5 text-xs font-bold disabled:opacity-50 sm:px-2.5"
            >
              <span aria-hidden="true">💾</span>
              <span className="sr-only sm:not-sr-only"> {exiting ? 'Đang lưu...' : 'Lưu & Thoát'}</span>
            </button>
            <div className="hidden rounded-lg bg-surface px-2.5 py-1 text-ink sm:block">
              <SaveStatus state={sync.state} pending={sync.pending} />
            </div>
            {timerNode}

            {/* TOEFL iBT puts Back / Next / Finish directly in the top-right command bar */}
            {view.examCode === 'TOEFL' && (
              <div className="flex items-center gap-1.5 border-l border-surface/25 pl-2">
                <button
                  type="button"
                  onClick={() => go(prevStepIndex)}
                  disabled={locked || prevStepIndex < 0}
                  className="exam-bar-btn cursor-pointer rounded-lg px-3 py-1.5 text-xs font-extrabold disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <span aria-hidden="true">← </span>
                  {t('nav.prev')}
                </button>
                <button
                  type="button"
                  onClick={() => go(nextStepIndex)}
                  disabled={locked || nextStepIndex >= flat.length}
                  className="exam-bar-btn cursor-pointer rounded-lg px-3 py-1.5 text-xs font-extrabold disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {t('nav.next')}
                  <span aria-hidden="true"> →</span>
                </button>
              </div>
            )}
          </div>
        </div>
      </header>

      {/* 2. VSTEP OFFICIAL 4-SKILL STEPPER SUB-HEADER (MOET VIETNAM CBT STANDARD) */}
      {view.examCode === 'VSTEP' && (
        <div className="border-b border-line bg-surface px-4 py-2 shadow-2xs sm:px-6" data-testid="vstep-skill-stepper">
          <div className="mx-auto flex max-w-[92rem] flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2">
              {view.sections.map((sec, idx) => {
                const label = VSTEP_SKILL_LABELS[sec.skill ?? sec.sectionId] ?? sec.sectionId;
                return (
                  <span
                    key={sec.sectionId}
                    className={cn(
                      'inline-flex items-center gap-1.5 rounded-lg border px-3 py-1 text-xs font-extrabold',
                      sec.state === 'CURRENT'
                        ? 'border-primary bg-primary text-on-primary shadow-2xs'
                        : sec.state === 'DONE'
                          ? 'border-success/40 bg-success-bg text-success'
                          : 'border-line bg-sunken text-muted',
                    )}
                  >
                    <span>
                      {sec.state === 'DONE' ? '✓' : sec.state === 'CURRENT' ? '●' : '○'} Kỹ năng {idx + 1}: {label}
                    </span>
                    <span className="font-mono text-[11px] opacity-85">({Math.round(sec.durationSec / 60)}&prime;)</span>
                  </span>
                );
              })}
            </div>
            <span className="text-xs font-bold text-muted">
              Đã hoàn thành: {answeredCount}/{flat.length} câu trong phần thi hiện tại
            </span>
          </div>
        </div>
      )}

      {/* 3. PERSISTENT LISTENING BAR (KEEPS GROUP/SECTION AUDIO ALIVE ACROSS GROUP QUESTIONS WITHOUT OVERLAPPING TRACKS) */}
      <div className="mx-auto flex w-full max-w-[92rem] flex-1 flex-col gap-4 px-4 py-4 sm:px-6">
        {persistentAudio ? (
          <div hidden={audioId !== persistentAudio} className="rounded-xl border border-edge/50 bg-surface p-3 shadow-2xs">
            <ListeningPlayer
              key={`${persistentAudio}:${practiceMode ? 'practice' : 'strict'}`}
              attemptId={view.attemptId}
              mediaId={persistentAudio}
              practiceMode={practiceMode}
            />
          </div>
        ) : audioId ? (
          <div className="rounded-xl border border-edge/50 bg-surface p-3 shadow-2xs">
            <ListeningPlayer
              key={`${audioId}:${practiceMode ? 'practice' : 'strict'}`}
              attemptId={view.attemptId}
              mediaId={audioId}
              practiceMode={practiceMode}
            />
          </div>
        ) : null}

        {warn && (
          <p role="alert" className="rounded-xl border-2 border-clock-warn bg-clock-warn-bg px-4 py-2.5 text-sm font-extrabold text-clock-warn">
            ⚠️ {warn}
          </p>
        )}

        {recommend && (
          <div role="note" className="flex items-center justify-between gap-3 rounded-xl border border-edge bg-sunken p-3 text-sm text-ink">
            <span>{t('small.recommend')}</span>
            <Button variant="secondary" size="sm" onClick={() => setDismissed(true)}>
              {t('small.dismiss')}
            </Button>
          </div>
        )}

        {scratchOpen && (
          <div className="rounded-xl border-2 border-primary/40 bg-surface p-3.5 shadow-card" data-testid="exam-scratchpad">
            <div className="mb-1.5 flex items-center justify-between gap-2">
              <label htmlFor="candidate-scratchpad" className="text-xs font-extrabold uppercase tracking-wider text-primary">
                📝 Giấy nháp điện tử phòng thi (tự lưu suốt ca thi — không tính điểm)
              </label>
              <button
                type="button"
                onClick={() => setScratchOpen(false)}
                className="cursor-pointer rounded-md px-2 py-0.5 text-xs font-bold text-muted hover:bg-sunken hover:text-ink"
              >
                Thu gọn ✕
              </button>
            </div>
            <textarea
              id="candidate-scratchpad"
              rows={3}
              value={scratchText}
              onChange={(e) => updateScratch(e.target.value)}
              placeholder="Tốc ký từ khoá bài nghe (Listening notes), dàn ý Speaking Cue Card hoặc cấu trúc đoạn văn Writing..."
              className="w-full rounded-lg border border-edge bg-paper p-2.5 font-mono text-xs text-ink focus:border-primary focus:outline-none"
            />
          </div>
        )}

        {/* 4. MAIN EXAM STAGE (SIDEBAR MATRIX FOR TOEIC/VSTEP vs FULL-WIDTH + BOTTOM DOCK FOR IELTS/TOEFL/APTIS/TOEIC_SW) */}
        <div className={cn('grid flex-1 gap-5', useSidebarMatrix ? 'lg:grid-cols-[1fr_18.5rem]' : 'grid-cols-1')}>
          <section
            aria-label={t('question.region')}
            className={cn(
              'min-w-0 rounded-2xl border border-line bg-surface p-4 shadow-xs sm:p-6',
              !passage && 'mx-auto w-full',
            )}
          >
            {passage ? (
              <ReadingSplitView
                key={`${view.attemptId}:${cur.g.groupId}`}
                passage={passage}
                title={undefined}
                examCode={view.examCode}
                storageKey={`${view.attemptId}.${cur.g.groupId}`}
                fontScale={fontScale}
                activeGap={
                  typeof cur.q.content.gapNumber === 'number' || typeof cur.q.content.gapNumber === 'string'
                    ? cur.q.content.gapNumber
                    : undefined
                }
              >
                {body}
              </ReadingSplitView>
            ) : (
              body
            )}

            {/* Inline navigation bar inside question region for TOEIC / VSTEP sidebar skins */}
            {useSidebarMatrix && (
              <div className="mt-6 flex flex-wrap items-center justify-between gap-2 border-t border-line pt-4">
                <div className="flex flex-wrap items-center gap-2">
                  <Button variant="secondary" onClick={() => go(prevStepIndex)} disabled={locked || prevStepIndex < 0}>
                    <span aria-hidden="true">← </span>
                    {t('nav.prev')}
                  </Button>
                  <Button variant="secondary" onClick={() => go(nextStepIndex)} disabled={locked || nextStepIndex >= flat.length}>
                    {t('nav.next')}
                    <span aria-hidden="true"> →</span>
                  </Button>
                </div>
                <Button variant="ghost" aria-pressed={flags.has(cur.q.questionId)} onClick={toggleFlag}>
                  {flags.has(cur.q.questionId) ? t('nav.unflag') : t('nav.flag')}
                </Button>
              </div>
            )}
          </section>

          {/* RIGHT-HAND ANSWER SHEET / QUESTION MATRIX FOR TOEIC & VSTEP */}
          {useSidebarMatrix && (
            <aside className="flex flex-col gap-4 rounded-2xl border border-line bg-surface p-4 shadow-xs">
              <div className="border-b border-line pb-3">
                <p className="text-xs font-black uppercase tracking-wider text-primary">
                  {view.examCode === 'TOEIC' ? '📋 Phiếu Trả Lời (Answer Sheet)' : '📋 Bảng Danh Sách Câu Hỏi'}
                </p>
                <div className="mt-2 grid grid-cols-3 gap-1.5 text-center text-xs">
                  <div className="rounded-lg bg-sunken px-2 py-1.5">
                    <div className="font-mono text-sm font-black text-primary">{answeredCount}</div>
                    <div className="text-[11px] font-semibold text-muted">Đã làm</div>
                  </div>
                  <div className="rounded-lg bg-sunken px-2 py-1.5">
                    <div className="font-mono text-sm font-black text-ink">{flat.length - answeredCount}</div>
                    <div className="text-[11px] font-semibold text-muted">Chưa làm</div>
                  </div>
                  <div className="rounded-lg bg-sunken px-2 py-1.5">
                    <div className="font-mono text-sm font-black text-accent">{flags.size}</div>
                    <div className="text-[11px] font-semibold text-muted">Đánh dấu</div>
                  </div>
                </div>
              </div>

              <div className="max-h-[26rem] overflow-y-auto pr-1">
                <QuestionNavigator
                  questions={navQuestions}
                  currentId={cur.q.questionId}
                  onSelect={(id) => go(flat.findIndex((f) => f.q.questionId === id))}
                />
              </div>
              <p className="text-xs text-muted">{t('keys.help')}</p>
              <div className="mt-auto pt-2">
                <Button
                  className="w-full"
                  variant={last ? 'accent' : 'primary'}
                  disabled={locked}
                  onClick={() => setConfirm(true)}
                >
                  {last ? t('finish.submit') : t('finish.section')}
                </Button>
              </div>
            </aside>
          )}
        </div>
      </div>

      {/* 5. AUTHENTIC BOTTOM LINEAR DOCK FOR IELTS CDI, TOEFL iBT, APTIS ESOL & TOEIC S&W */}
      {!useSidebarMatrix && (
        <footer
          data-testid="exam-bottom-dock"
          className="sticky bottom-0 z-20 mt-auto border-t-2 border-line bg-surface px-3 py-2.5 shadow-card sm:px-6 sm:py-3"
        >
          <div className="mx-auto flex max-w-[92rem] flex-col gap-2 md:flex-row md:items-center md:justify-between md:gap-3">
            <div className="no-scrollbar flex min-w-0 flex-1 items-center gap-3 overflow-x-auto">
              <QuestionNavigator
                compact
                segments={navSegments}
                className="min-w-0 flex-1"
                questions={navQuestions}
                currentId={cur.q.questionId}
                onSelect={(id) => go(flat.findIndex((f) => f.q.questionId === id))}
              />
            </div>

            <div className="flex flex-wrap items-center justify-between gap-1.5 sm:justify-end sm:gap-2">
              <Button variant="ghost" aria-pressed={flags.has(cur.q.questionId)} onClick={toggleFlag}>
                {flags.has(cur.q.questionId) ? t('nav.unflag') : t('nav.flag')}
              </Button>
              {view.examCode !== 'TOEFL' && (
                <>
                  <Button variant="secondary" onClick={() => go(prevStepIndex)} disabled={locked || prevStepIndex < 0}>
                    <span aria-hidden="true">← </span>
                    {t('nav.prev')}
                  </Button>
                  <Button variant="secondary" onClick={() => go(nextStepIndex)} disabled={locked || nextStepIndex >= flat.length}>
                    {t('nav.next')}
                    <span aria-hidden="true"> →</span>
                  </Button>
                </>
              )}
              <Button variant={last ? 'accent' : 'primary'} disabled={locked} onClick={() => setConfirm(true)}>
                {last ? t('finish.submit') : t('finish.section')}
              </Button>
            </div>
          </div>
        </footer>
      )}

      {/* FINISH / SUBMIT SECTION CONFIRMATION DIALOG */}
      <Dialog
        open={confirm}
        onOpenChange={setConfirm}
        title={last ? t('finish.submitTitle') : t('finish.sectionTitle')}
        description={last ? t('finish.submitHelp') : t('finish.sectionHelp')}
        footer={
          <>
            <Button variant="secondary" onClick={() => setConfirm(false)}>
              {t('finish.cancel')}
            </Button>
            <Button variant="accent" loading={busy} onClick={() => void finish()}>
              {t('finish.confirm')}
            </Button>
          </>
        }
      >
        <div className="flex flex-col gap-2 text-sm text-ink">
          <p>
            Tiến độ phần này: <strong>{answeredCount}/{flat.length}</strong> câu đã trả lời
            {flags.size > 0 ? ` (${flags.size} câu đang đánh dấu xem lại)` : ''}.
          </p>
          {notice && <p role="alert" className="font-semibold text-danger">{notice}</p>}
        </div>
      </Dialog>

      {/* OFFICIAL EXAM ROOM INSTRUCTIONS & SHORTCUTS DIALOG */}
      <Dialog
        open={helpOpen}
        onOpenChange={setHelpOpen}
        title={`Quy chế & Hướng dẫn Phòng Thi Ảo (${view.examCode})`}
        description="Mô phỏng 100% cơ chế vận hành của phần mềm khảo thí chính thức."
        footer={
          <Button variant="primary" onClick={() => setHelpOpen(false)}>
            Đã hiểu, tiếp tục làm bài
          </Button>
        }
      >
        <ul className="flex list-disc flex-col gap-2 pl-5 text-sm text-ink">
          <li>
            <strong>Đồng hồ máy chủ chống gian lận:</strong> Thời gian đếm ngược đồng bộ trực tiếp với máy chủ PostgreSQL; khi hết giờ hệ thống tự động thu bài.
          </li>
          <li>
            <strong>Audio phát 1 lần duy nhất:</strong> Giống phòng thi ETS &amp; Cambridge thật, bản ghi âm Listening không cho phép tua lại và không cấp lại khi tải lại trang.
          </li>
          <li>
            <strong>Công cụ Bài đọc &amp; Nháp:</strong> Bôi đen văn bản rồi bấm <em>Tô sáng</em> để highlight vàng, mở <em>Ghi chú</em> hoặc <em>Bảng nháp</em> để lập dàn ý.
          </li>
          <li>
            <strong>{t('keys.help')}</strong>
          </li>
        </ul>
      </Dialog>
    </div>
  );
}
