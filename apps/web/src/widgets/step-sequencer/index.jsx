import { useEffect, useId, useRef, useState } from 'react';
import { Play, RotateCcw, Square, Volume2 } from 'lucide-react';
import { StepSequencerPropsSchema } from '@stride/schema';

function cloneTracks(tracks) {
  return tracks.map((track) => ({ name: track.name, steps: [...track.steps] }));
}

function triggerPercussion(audioCtx, trackName, time) {
  const name = trackName.toLowerCase();

  if (name.includes('kick') || name.includes('bd')) {
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(145, time);
    osc.frequency.exponentialRampToValueAtTime(42, time + 0.14);
    gain.gain.setValueAtTime(0.85, time);
    gain.gain.exponentialRampToValueAtTime(0.001, time + 0.18);
    osc.connect(gain);
    gain.connect(audioCtx.destination);
    osc.start(time);
    osc.stop(time + 0.19);
    return;
  }

  if (name.includes('snare') || name.includes('clap') || name.includes('sd')) {
    const bufferSize = Math.floor(audioCtx.sampleRate * 0.14);
    const buffer = audioCtx.createBuffer(1, bufferSize, audioCtx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i += 1) {
      data[i] = Math.random() * 2 - 1;
    }
    const noise = audioCtx.createBufferSource();
    noise.buffer = buffer;

    const filter = audioCtx.createBiquadFilter();
    filter.type = 'highpass';
    filter.frequency.setValueAtTime(950, time);

    const gain = audioCtx.createGain();
    gain.gain.setValueAtTime(0.36, time);
    gain.gain.exponentialRampToValueAtTime(0.001, time + 0.13);

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(audioCtx.destination);
    noise.start(time);
    noise.stop(time + 0.14);

    const body = audioCtx.createOscillator();
    const bodyGain = audioCtx.createGain();
    body.type = 'triangle';
    body.frequency.setValueAtTime(190, time);
    body.frequency.exponentialRampToValueAtTime(95, time + 0.08);
    bodyGain.gain.setValueAtTime(0.28, time);
    bodyGain.gain.exponentialRampToValueAtTime(0.001, time + 0.09);
    body.connect(bodyGain);
    bodyGain.connect(audioCtx.destination);
    body.start(time);
    body.stop(time + 0.1);
    return;
  }

  // Default to crisp hi-hat / percussion click
  const bufferSize = Math.floor(audioCtx.sampleRate * 0.055);
  const buffer = audioCtx.createBuffer(1, bufferSize, audioCtx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < bufferSize; i += 1) {
    data[i] = Math.random() * 2 - 1;
  }
  const noise = audioCtx.createBufferSource();
  noise.buffer = buffer;
  const filter = audioCtx.createBiquadFilter();
  filter.type = 'highpass';
  filter.frequency.setValueAtTime(6200, time);
  const gain = audioCtx.createGain();
  gain.gain.setValueAtTime(0.22, time);
  gain.gain.exponentialRampToValueAtTime(0.001, time + 0.05);
  noise.connect(filter);
  filter.connect(gain);
  gain.connect(audioCtx.destination);
  noise.start(time);
  noise.stop(time + 0.055);
}

function StepSequencerComponent({ title, props, widgetId }) {
  const bpmInputId = useId();
  const [tracks, setTracks] = useState(() => cloneTracks(props.tracks));
  const [bpm, setBpm] = useState(props.bpm);
  const [playing, setPlaying] = useState(false);
  const [currentStep, setCurrentStep] = useState(-1);

  const tracksRef = useRef(tracks);
  const audioCtxRef = useRef(null);
  const stepRef = useRef(0);
  const propsKey = JSON.stringify({
    widgetId,
    bpm: props.bpm,
    presetLabel: props.presetLabel,
    tracks: props.tracks
  });
  const lastPropsKeyRef = useRef(propsKey);

  useEffect(() => {
    tracksRef.current = tracks;
  }, [tracks]);

  useEffect(() => {
    if (lastPropsKeyRef.current === propsKey) return;
    lastPropsKeyRef.current = propsKey;
    setTracks(cloneTracks(props.tracks));
    setBpm(props.bpm);
    setPlaying(false);
    setCurrentStep(-1);
    stepRef.current = 0;
  }, [propsKey, props.bpm, props.tracks]);

  useEffect(() => {
    if (!playing) return undefined;
    const stepMs = (60 / bpm / 4) * 1000;

    const tick = () => {
      const idx = stepRef.current % 16;
      setCurrentStep(idx);
      const ctx = audioCtxRef.current;
      if (ctx) {
        if (ctx.state === 'suspended') {
          ctx.resume().catch(() => {});
        }
        const now = ctx.currentTime;
        for (const track of tracksRef.current) {
          if (track.steps[idx] === 1) {
            triggerPercussion(ctx, track.name, now);
          }
        }
      }
      stepRef.current = (idx + 1) % 16;
    };

    tick();
    const timer = window.setInterval(tick, stepMs);
    return () => window.clearInterval(timer);
  }, [playing, bpm]);

  useEffect(() => {
    return () => {
      if (audioCtxRef.current) {
        audioCtxRef.current.close().catch(() => {});
        audioCtxRef.current = null;
      }
    };
  }, []);

  const ensureAudio = () => {
    if (!audioCtxRef.current) {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (Ctx) audioCtxRef.current = new Ctx();
    }
    if (audioCtxRef.current && audioCtxRef.current.state === 'suspended') {
      audioCtxRef.current.resume().catch(() => {});
    }
  };

  const togglePlay = () => {
    if (playing) {
      setPlaying(false);
      setCurrentStep(-1);
      stepRef.current = 0;
      return;
    }
    ensureAudio();
    stepRef.current = 0;
    setPlaying(true);
  };

  const toggleStep = (trackIdx, stepIdx) => {
    setTracks((prev) =>
      prev.map((track, ti) =>
        ti !== trackIdx
          ? track
          : {
              ...track,
              steps: track.steps.map((val, si) => (si === stepIdx ? (val === 1 ? 0 : 1) : val))
            }
      )
    );
  };

  const resetPattern = () => {
    setPlaying(false);
    setCurrentStep(-1);
    stepRef.current = 0;
    setTracks(cloneTracks(props.tracks));
    setBpm(props.bpm);
  };

  const getTrackAccent = (name) => {
    const lower = name.toLowerCase();
    if (lower.includes('kick')) return '#15803D';
    if (lower.includes('snare') || lower.includes('clap')) return '#D97706';
    return '#2563EB';
  };

  return (
    <div className="panel p-4">
      <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
        <div className="min-w-0">
          <h4 className="text-sm font-semibold" style={{ color: 'var(--ink)' }}>
            {title}
          </h4>
          <div className="flex items-center gap-2 mt-1">
            {props.presetLabel && (
              <span
                className="text-xs font-medium px-2 py-0.5 rounded"
                style={{ background: 'var(--surface-alt)', color: 'var(--ink-soft)' }}
              >
                {props.presetLabel}
              </span>
            )}
            <span className="inline-flex items-center gap-1 text-xs mono" style={{ color: 'var(--ink-muted)' }}>
              <Volume2 size={13} strokeWidth={1.75} aria-hidden="true" />
              {bpm} BPM
            </span>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <label className="sr-only" htmlFor={bpmInputId}>
            Tempo in BPM
          </label>
          <input
            id={bpmInputId}
            type="number"
            min={40}
            max={300}
            value={bpm}
            onChange={(e) => {
              const next = Number(e.target.value);
              if (Number.isFinite(next) && next >= 40 && next <= 300) setBpm(Math.round(next));
            }}
            className="mono text-xs font-semibold text-center rounded-lg px-2 min-h-[44px] lg:min-h-[38px]"
            style={{
              width: 72,
              background: 'var(--surface-alt)',
              border: '1px solid var(--border-strong)',
              color: 'var(--ink)'
            }}
            aria-label="Tempo BPM"
          />
          <button
            type="button"
            onClick={togglePlay}
            className="btn-primary inline-flex items-center gap-1.5 px-3.5 text-xs min-h-[44px] lg:min-h-[38px]"
          >
            {playing ? <Square size={14} strokeWidth={1.75} aria-hidden="true" /> : <Play size={14} strokeWidth={1.75} aria-hidden="true" />}
            {playing ? 'Stop' : 'Play'}
          </button>
          <button
            type="button"
            onClick={resetPattern}
            className="btn-secondary inline-flex items-center justify-center px-2.5 min-h-[44px] min-w-[44px] lg:min-h-[38px] lg:min-w-[38px]"
            title="Reset pattern"
            aria-label="Reset pattern"
          >
            <RotateCcw size={14} strokeWidth={1.75} aria-hidden="true" />
          </button>
        </div>
      </div>

      <div className="overflow-x-auto pb-1">
        <div className="min-w-[560px] space-y-2">
          <div className="grid gap-1.5 items-center" style={{ gridTemplateColumns: '76px repeat(16, minmax(0, 1fr))' }}>
            <span className="text-[11px] mono font-medium" style={{ color: 'var(--ink-muted)' }}>
              Step
            </span>
            {Array.from({ length: 16 }, (_, idx) => {
              const isBeat = idx % 4 === 0;
              const isNow = currentStep === idx;
              return (
                <span
                  key={idx}
                  className="text-center text-[11px] mono font-semibold"
                  style={{ color: isNow ? 'var(--active-dot)' : isBeat ? 'var(--ink)' : 'var(--ink-muted)' }}
                >
                  {idx + 1}
                </span>
              );
            })}
          </div>

          {tracks.map((track, ti) => {
            const accent = getTrackAccent(track.name);
            return (
              <div
                key={`${track.name}-${ti}`}
                className="grid gap-1.5 items-center"
                style={{ gridTemplateColumns: '76px repeat(16, minmax(0, 1fr))' }}
              >
                <span className="text-xs font-semibold truncate pr-1" style={{ color: 'var(--ink-soft)' }}>
                  {track.name}
                </span>
                {track.steps.map((val, si) => {
                  const isActive = val === 1;
                  const isNow = currentStep === si;
                  const isQuarter = si % 4 === 0;
                  return (
                    <button
                      key={si}
                      type="button"
                      onClick={() => toggleStep(ti, si)}
                      aria-label={`${track.name} step ${si + 1} ${isActive ? 'on' : 'off'}`}
                      aria-pressed={isActive}
                      className="rounded-md transition-colors h-11 lg:h-9"
                      style={{
                        background: isActive ? accent : isQuarter ? 'var(--surface-alt)' : 'var(--surface)',
                        border: isNow
                          ? '2px solid #EF4444'
                          : isActive
                            ? '1px solid transparent'
                            : '1px solid var(--border-strong)',
                        opacity: isActive ? (isNow ? 1 : 0.92) : 1
                      }}
                    />
                  );
                })}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

export default {
  type: 'step-sequencer',
  label: 'Step Sequencer',
  category: 'music',
  description:
    'Interactive 16-step percussion grid with live Web Audio API drum synthesis (kick, snare, hi-hat), editable BPM, pad toggling, and reset.',
  demoTitle: 'DnB Two-Step (172 BPM)',
  demoProps: {
    bpm: 172,
    presetLabel: 'DnB 172 BPM',
    tracks: [
      { name: 'Kick', steps: [1, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0] },
      { name: 'Snare', steps: [0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0] },
      { name: 'Hi-hat', steps: [1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1, 0] }
    ]
  },
  propsSchema: StepSequencerPropsSchema,
  Component: StepSequencerComponent
};
