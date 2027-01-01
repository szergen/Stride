import { useEffect, useState } from 'react';
import { Pause, Play, RotateCcw, Timer } from 'lucide-react';
import { PracticeTimerPropsSchema } from '@stride/schema';

function formatClock(totalSeconds) {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

function PracticeTimerComponent({ title, props }) {
  const initialSeconds = Math.round(props.durationMinutes * 60);
  const [secondsLeft, setSecondsLeft] = useState(initialSeconds);
  const [running, setRunning] = useState(false);

  useEffect(() => {
    setSecondsLeft(Math.round(props.durationMinutes * 60));
    setRunning(false);
  }, [props.durationMinutes]);

  useEffect(() => {
    if (!running) return undefined;
    const id = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          setRunning(false);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [running]);

  const elapsedPct = initialSeconds === 0 ? 0 : Math.min(100, Math.round(((initialSeconds - secondsLeft) / initialSeconds) * 100));
  const isFinished = secondsLeft === 0;

  return (
    <div className="panel p-4">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3 min-w-0">
          <div
            className="w-10 h-10 rounded-lg flex items-center justify-center shrink-0"
            style={{
              background: isFinished ? 'var(--done-bg)' : running ? 'var(--active-bg)' : 'var(--surface-alt)',
              color: isFinished ? 'var(--done)' : running ? 'var(--active)' : 'var(--ink-soft)',
              border: `1px solid ${isFinished ? 'var(--done-border)' : running ? 'var(--active-border)' : 'var(--border)'}`
            }}
          >
            <Timer size={18} strokeWidth={1.75} aria-hidden="true" />
          </div>
          <div className="min-w-0">
            <h4 className="text-sm font-semibold" style={{ color: 'var(--ink)' }}>
              {title}
            </h4>
            <p className="text-xs mt-0.5" style={{ color: 'var(--ink-muted)' }}>
              {isFinished ? 'Timer complete' : props.label || `${props.durationMinutes} min practice block`}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2.5">
          <span
            className="mono text-2xl font-semibold tracking-tight px-2"
            style={{ color: isFinished ? 'var(--done)' : 'var(--ink)' }}
            aria-live="polite"
          >
            {formatClock(secondsLeft)}
          </span>
          <button
            type="button"
            onClick={() => {
              if (secondsLeft === 0) setSecondsLeft(initialSeconds);
              setRunning((v) => !v);
            }}
            className="btn-primary inline-flex items-center gap-1.5 px-3.5 text-xs"
            style={{ minHeight: 44 }}
          >
            {running ? <Pause size={14} strokeWidth={1.75} aria-hidden="true" /> : <Play size={14} strokeWidth={1.75} aria-hidden="true" />}
            {running ? 'Pause' : isFinished ? 'Restart' : 'Start'}
          </button>
          <button
            type="button"
            onClick={() => {
              setRunning(false);
              setSecondsLeft(initialSeconds);
            }}
            className="btn-secondary inline-flex items-center justify-center px-3"
            style={{ minHeight: 44, minWidth: 44 }}
            aria-label="Reset timer"
            title="Reset timer"
          >
            <RotateCcw size={14} strokeWidth={1.75} aria-hidden="true" />
          </button>
        </div>
      </div>

      <div
        className="mt-3 h-1.5 w-full rounded-full overflow-hidden"
        style={{ background: 'var(--surface-alt)' }}
        role="progressbar"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={elapsedPct}
      >
        <div
          className="h-full rounded-full transition-all duration-300"
          style={{
            width: `${elapsedPct}%`,
            background: isFinished ? 'var(--done)' : running ? 'var(--active-dot)' : 'var(--up-dot)'
          }}
        />
      </div>
    </div>
  );
}

export default {
  type: 'practice-timer',
  label: 'Practice Timer',
  category: 'practice',
  description:
    'Focused countdown timer with tabular mono clock, Start/Pause/Restart controls, reset button, and progress bar for timed practice blocks.',
  demoTitle: 'Live FX Jam Timer',
  demoProps: {
    durationMinutes: 15,
    label: 'Perform tab jam'
  },
  propsSchema: PracticeTimerPropsSchema,
  Component: PracticeTimerComponent
};
