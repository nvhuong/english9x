export type ExamBadgeTone = 'sky' | 'peach' | 'violet' | 'mint' | 'lime' | 'accent' | 'neutral';

export interface ExamUiMeta {
  code: string;
  shortLabel: string;
  fullLabel: string;
  icon: string;
  tone: ExamBadgeTone;
  trackBg: 'bg-track-toeic' | 'bg-track-ielts';
  pillActiveClass: string;
}

export const EXAM_CATALOG_ORDER = ['TOEIC', 'TOEIC_SW', 'IELTS', 'TOEFL', 'VSTEP', 'APTIS'] as const;

const META: Record<string, ExamUiMeta> = {
  TOEIC: {
    code: 'TOEIC',
    shortLabel: 'TOEIC L&R',
    fullLabel: 'TOEIC Listening & Reading (ETS)',
    icon: '🎯',
    tone: 'neutral',
    trackBg: 'bg-track-toeic',
    pillActiveClass: 'bg-sunken text-ink',
  },
  TOEIC_SW: {
    code: 'TOEIC_SW',
    shortLabel: 'TOEIC S&W',
    fullLabel: 'TOEIC Speaking & Writing (ETS)',
    icon: '🎙️',
    tone: 'neutral',
    trackBg: 'bg-track-toeic',
    pillActiveClass: 'bg-sunken text-ink',
  },
  IELTS: {
    code: 'IELTS',
    shortLabel: 'IELTS 4 Kỹ năng',
    fullLabel: 'IELTS Academic & General (Cambridge)',
    icon: '🎓',
    tone: 'neutral',
    trackBg: 'bg-track-ielts',
    pillActiveClass: 'bg-sunken text-ink',
  },
  TOEFL: {
    code: 'TOEFL',
    shortLabel: 'TOEFL iBT',
    fullLabel: 'TOEFL iBT Academic (ETS)',
    icon: '🌎',
    tone: 'neutral',
    trackBg: 'bg-track-ielts',
    pillActiveClass: 'bg-sunken text-ink',
  },
  VSTEP: {
    code: 'VSTEP',
    shortLabel: 'VSTEP B1–C1',
    fullLabel: 'VSTEP B1–B2–C1 (Bộ GD&ĐT)',
    icon: '🇻🇳',
    tone: 'neutral',
    trackBg: 'bg-track-toeic',
    pillActiveClass: 'bg-sunken text-ink',
  },
  APTIS: {
    code: 'APTIS',
    shortLabel: 'Aptis ESOL',
    fullLabel: 'Aptis ESOL (British Council)',
    icon: '🏛️',
    tone: 'neutral',
    trackBg: 'bg-track-ielts',
    pillActiveClass: 'bg-sunken text-ink',
  },
};

export function examUiMeta(examCode: string): ExamUiMeta {
  return (
    META[examCode] ?? {
      code: examCode,
      shortLabel: examCode,
      fullLabel: examCode,
      icon: '📘',
      tone: 'neutral',
      trackBg: 'bg-track-toeic',
      pillActiveClass: 'bg-sunken text-ink',
    }
  );
}
