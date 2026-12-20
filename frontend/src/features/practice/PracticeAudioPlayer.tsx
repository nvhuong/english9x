import { useRef, useState } from 'react';
import { cn } from '../../design';
import { normalizeMediaUrl } from '../../design/mediaUrl';

export interface PracticeAudioPlayerProps {
  src: string;
  label?: string;
}

const SPEEDS = [
  { rate: 0.8, label: '0.8x Chậm' },
  { rate: 1, label: '1.0x Chuẩn ETS' },
  { rate: 1.2, label: '1.2x Phản xạ' },
] as const;

/**
 * Study-mode Audio Player for TOEIC / IELTS Practice, Lessons & Chapter Tests:
 * Supports native playback bar + `-5s / +5s` quick catch-up + `0.8x / 1.0x / 1.2x` speed control.
 * (Official proctored ExamRoom keeps single-play locked `ListeningPlayer` instead.)
 */
export function PracticeAudioPlayer({ src: rawSrc, label = 'Audio bài nghe' }: PracticeAudioPlayerProps) {
  const src = normalizeMediaUrl(rawSrc);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [speed, setSpeed] = useState<number>(1);

  const applySpeed = (nextRate: number) => {
    setSpeed(nextRate);
    if (audioRef.current) {
      audioRef.current.playbackRate = nextRate;
    }
  };

  const skipBy = (deltaSec: number) => {
    const el = audioRef.current;
    if (!el) return;
    const dur = Number.isFinite(el.duration) ? el.duration : 9999;
    el.currentTime = Math.max(0, Math.min(dur, el.currentTime + deltaSec));
  };

  return (
    <div className="flex flex-col gap-2 rounded-2xl border border-line bg-surface p-3 shadow-xs" data-testid="study-audio-player">
      <audio
        ref={audioRef}
        key={src}
        controls
        preload="metadata"
        src={src}
        aria-label={label}
        onLoadedMetadata={() => {
          if (audioRef.current) audioRef.current.playbackRate = speed;
        }}
        className="w-full"
      />
      <div
        data-testid="study-audio-controls"
        className="flex flex-wrap items-center justify-between gap-2 text-xs font-sans"
      >
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            data-testid="audio-rewind-5"
            onClick={() => skipBy(-5)}
            className="cursor-pointer rounded-lg border border-line bg-paper px-2.5 py-1 font-bold text-ink transition-colors hover:border-primary/40 hover:bg-sunken"
          >
            ⏪ -5s
          </button>
          <button
            type="button"
            data-testid="audio-forward-5"
            onClick={() => skipBy(5)}
            className="cursor-pointer rounded-lg border border-line bg-paper px-2.5 py-1 font-bold text-ink transition-colors hover:border-primary/40 hover:bg-sunken"
          >
            +5s ⏩
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-1" role="group" aria-label="Tốc độ phát âm thanh">
          <span className="mr-1 font-semibold text-muted">Tốc độ:</span>
          {SPEEDS.map((s) => (
            <button
              key={s.rate}
              type="button"
              data-testid={`audio-speed-${s.rate}`}
              aria-pressed={speed === s.rate}
              onClick={() => applySpeed(s.rate)}
              className={cn(
                'cursor-pointer rounded-lg border px-2 py-1 font-bold transition-colors',
                speed === s.rate
                  ? 'border-primary bg-primary text-on-primary'
                  : 'border-line bg-paper text-ink hover:bg-sunken',
              )}
            >
              {s.label}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
