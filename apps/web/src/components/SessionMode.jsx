import { useEffect, useState } from 'react';
import {
  ArrowLeft,
  Download,
  ExternalLink,
  FileText,
  Layers,
  Play,
  Sliders,
  Video,
  Wrench
} from 'lucide-react';
import { WidgetRenderer } from '../widgets/WidgetRenderer.jsx';
import { findActiveSessionEntry, findSessionById, flattenSessions, safeExternalUrl } from '../lib/route-helpers.js';

function ResourceIcon({ type }) {
  if (type === 'video') return <Video size={16} strokeWidth={1.75} aria-hidden="true" />;
  if (type === 'interactive') return <Sliders size={16} strokeWidth={1.75} aria-hidden="true" />;
  if (type === 'download') return <Download size={16} strokeWidth={1.75} aria-hidden="true" />;
  if (type === 'tool') return <Wrench size={16} strokeWidth={1.75} aria-hidden="true" />;
  return <FileText size={16} strokeWidth={1.75} aria-hidden="true" />;
}

export function SessionMode({
  course,
  sessionId,
  onSelectSession,
  onBackToPlan,
  onToggleDrill,
  onWrapUp,
  onOpenCoach,
  saving
}) {
  const activeEntry = findActiveSessionEntry(course);
  const currentEntry = findSessionById(course, sessionId) || activeEntry;
  const flat = flattenSessions(course).filter((e) => e.session.status !== 'archived');

  const [wrapOpen, setWrapOpen] = useState(false);
  const [markCompleted, setMarkCompleted] = useState(true);
  const [selectedMilestones, setSelectedMilestones] = useState([]);
  const [journalNote, setJournalNote] = useState('');
  const [journalTag, setJournalTag] = useState('reflection');

  useEffect(() => {
    setWrapOpen(false);
    setMarkCompleted(true);
    setJournalNote('');
    const uncompleted = (currentEntry?.mod.milestones || []).filter((m) => !m.completed);
    setSelectedMilestones(uncompleted.length > 0 ? [uncompleted[0].id] : []);
  }, [currentEntry?.session.id]);

  if (!currentEntry) {
    return (
      <div className="panel p-8 text-center">
        <p className="text-sm" style={{ color: 'var(--ink-muted)' }}>
          No sessions available in this course yet.
        </p>
      </div>
    );
  }

  const { mod, session } = currentEntry;
  const isCurrent = activeEntry && session.id === activeEntry.session.id;
  const isCompleted = session.status === 'completed';

  const currentGroup = flat.filter((e) => activeEntry && e.session.id === activeEntry.session.id);
  const completedGroup = flat.filter((e) => e.session.status === 'completed' && (!activeEntry || e.session.id !== activeEntry.session.id));
  const upcomingGroup = flat.filter((e) => e.session.status === 'pending' && (!activeEntry || e.session.id !== activeEntry.session.id));

  const widgets = session.widgets?.length ? session.widgets : mod.widgets || [];

  const handleConfirmWrapUp = async () => {
    const ok = await onWrapUp(session.id, {
      markCompleted,
      milestoneIds: selectedMilestones,
      journalNote: journalNote.trim() || undefined,
      journalTag
    });
    if (ok !== false) {
      setWrapOpen(false);
      setJournalNote('');
    }
  };

  return (
    <div className="flex flex-col gap-4 sm:gap-5">
      {/* Header Panel */}
      <div className="panel p-5">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-3">
          <button
            type="button"
            onClick={onBackToPlan}
            className="btn-ghost inline-flex items-center gap-1.5 text-sm pl-0 pr-2 py-1.5 min-h-[40px]"
          >
            <ArrowLeft size={16} strokeWidth={1.75} aria-hidden="true" />
            <span>Back to Route &amp; Plan</span>
          </button>

          <div className="flex flex-wrap items-center gap-2">
            <select
              aria-label="Switch session"
              value={session.id}
              onChange={(e) => onSelectSession(e.target.value)}
              className="field min-h-[44px] py-2 w-auto min-w-[220px] max-w-full"
            >
              {currentGroup.length > 0 && (
                <optgroup label="Current">
                  {currentGroup.map((e) => (
                    <option key={e.session.id} value={e.session.id}>
                      {e.shortLabel}: {e.session.title}
                    </option>
                  ))}
                </optgroup>
              )}
              {completedGroup.length > 0 && (
                <optgroup label="Completed">
                  {completedGroup.map((e) => (
                    <option key={e.session.id} value={e.session.id}>
                      {e.shortLabel}: {e.session.title}
                    </option>
                  ))}
                </optgroup>
              )}
              {upcomingGroup.length > 0 && (
                <optgroup label="Upcoming">
                  {upcomingGroup.map((e) => (
                    <option key={e.session.id} value={e.session.id}>
                      {e.shortLabel}: {e.session.title}
                    </option>
                  ))}
                </optgroup>
              )}
            </select>

            {!isCurrent && activeEntry && (
              <button
                type="button"
                onClick={() => onSelectSession(activeEntry.session.id)}
                className="btn-primary inline-flex items-center gap-1.5 px-3.5 text-xs min-h-[44px]"
              >
                <Play size={13} strokeWidth={2} aria-hidden="true" />
                <span>Jump to current ({activeEntry.shortLabel})</span>
              </button>
            )}
          </div>
        </div>

        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2 mb-1.5">
              <span
                className={`text-xs font-semibold px-2.5 py-0.5 rounded-full ${
                  isCompleted ? 'pill-done' : isCurrent ? 'pill-active' : 'pill-up'
                }`}
              >
                {isCompleted ? 'Completed · Reviewing' : isCurrent ? 'Current session' : 'Upcoming'}
              </span>
              {session.estimatedMinutes && (
                <span className="mono text-xs" style={{ color: 'var(--ink-muted)' }}>
                  {session.estimatedMinutes} min
                </span>
              )}
            </div>
            <h1 className="text-xl sm:text-2xl font-bold leading-snug" style={{ color: 'var(--ink)' }}>
              Week {mod.order} · {session.label}: {session.title}
            </h1>
            {session.goal && (
              <p className="text-sm mt-1" style={{ color: 'var(--ink-muted)' }}>
                Goal: {session.goal}
              </p>
            )}
          </div>

          {!isCompleted && (
            <button
              type="button"
              onClick={() => setWrapOpen((v) => !v)}
              className="btn-primary px-4 text-sm min-h-[44px] shrink-0"
            >
              Wrap up session
            </button>
          )}
        </div>

        {wrapOpen && (
          <div
            className="mt-4 pt-4 border-t flex flex-col gap-3"
            style={{ borderColor: 'var(--border)' }}
          >
            <h2 className="text-[15px] font-bold">Wrap up {session.label}</h2>
            <label className="flex items-start gap-2.5 text-sm cursor-pointer">
              <input
                type="checkbox"
                checked={markCompleted}
                onChange={(e) => setMarkCompleted(e.target.checked)}
                className="w-[18px] h-[18px] mt-0.5 accent-[#15803D]"
              />
              <span>
                Mark <strong>{session.label}: {session.title}</strong> as completed
              </span>
            </label>

            {mod.milestones
              .filter((m) => !m.completed)
              .map((ms) => {
                const checked = selectedMilestones.includes(ms.id);
                return (
                  <label key={ms.id} className="flex items-start gap-2.5 text-sm cursor-pointer">
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() =>
                        setSelectedMilestones((prev) =>
                          prev.includes(ms.id) ? prev.filter((id) => id !== ms.id) : [...prev, ms.id]
                        )
                      }
                      className="w-[18px] h-[18px] mt-0.5 accent-[#15803D]"
                    />
                    <span>Tick milestone: {ms.title}</span>
                  </label>
                );
              })}

            <div className="flex flex-col sm:flex-row gap-2">
              <textarea
                className="field min-h-[78px]"
                placeholder="Optional quick reflection (saved to your Learning Journal)..."
                value={journalNote}
                onChange={(e) => setJournalNote(e.target.value)}
              />
              <select
                value={journalTag}
                onChange={(e) => setJournalTag(e.target.value)}
                aria-label="Journal note tag"
                className="field sm:w-40 self-start"
              >
                <option value="reflection">reflection</option>
                <option value="mix-note">mix-note</option>
                <option value="blocker">blocker</option>
                <option value="idea">idea</option>
              </select>
            </div>

            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                disabled={saving}
                onClick={handleConfirmWrapUp}
                className="btn-primary px-4 text-sm min-h-[44px]"
              >
                Complete &amp; Save
              </button>
              <button
                type="button"
                onClick={() => setWrapOpen(false)}
                className="btn-secondary px-4 text-sm min-h-[44px]"
              >
                Cancel
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Session Workspace Grid */}
      <div className="grid grid-cols-1 xl:grid-cols-[1.1fr_1fr] gap-4 items-start">
        <div className="flex flex-col gap-4">
          <div className="panel p-5">
            <div className="flex items-center justify-between gap-2 mb-3">
              <h2 className="text-[15.5px] font-bold">Resources</h2>
              <span className="mono text-xs" style={{ color: 'var(--ink-muted)' }}>
                {session.resources.length} {session.resources.length === 1 ? 'link' : 'links'}
              </span>
            </div>

            {session.resources.length === 0 ? (
              <p className="text-sm" style={{ color: 'var(--ink-muted)' }}>
                No external links for this session. Focus on the exercise below.
              </p>
            ) : (
              <div className="flex flex-col divide-y" style={{ borderColor: 'var(--border)' }}>
                {session.resources.map((res) => {
                  const href = safeExternalUrl(res.url);
                  if (!href) return null;
                  return (
                  <a
                    key={res.id}
                    href={href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 py-3 transition-opacity hover:opacity-85 min-h-[48px]"
                    style={{ borderColor: 'var(--border)' }}
                  >
                    <div className="flex items-start gap-2.5 min-w-0">
                      <span className="mt-0.5 shrink-0" style={{ color: 'var(--ink-soft)' }}>
                        <ResourceIcon type={res.type} />
                      </span>
                      <div className="min-w-0">
                        <div className="text-sm font-semibold" style={{ color: 'var(--ink)' }}>
                          {res.title}
                        </div>
                        {res.note && (
                          <div className="text-xs mt-0.5" style={{ color: 'var(--ink-muted)' }}>
                            {res.note}
                          </div>
                        )}
                      </div>
                    </div>
                    <div className="flex items-center gap-2 shrink-0 pl-6 sm:pl-0">
                      {(res.durationHint || res.timestampHint) && (
                        <span
                          className="mono text-[11px] font-semibold px-2 py-0.5 rounded"
                          style={{ background: 'var(--surface-alt)', color: 'var(--ink-soft)' }}
                        >
                          {res.timestampHint ? `start ${res.timestampHint}` : res.durationHint}
                        </span>
                      )}
                      <ExternalLink size={14} strokeWidth={1.75} style={{ color: 'var(--up)' }} aria-hidden="true" />
                    </div>
                  </a>
                  );
                })}
              </div>
            )}
          </div>

          <div className="panel p-5">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
              <h2 className="text-[15.5px] font-bold">Core Exercise &amp; Drills</h2>
              <button
                type="button"
                onClick={onOpenCoach}
                className="btn-ghost text-xs px-2 py-1"
              >
                + Ask Coach for drills
              </button>
            </div>

            {session.exercise && (
              <p className="text-sm leading-relaxed mb-4" style={{ color: 'var(--ink-soft)' }}>
                {session.exercise}
              </p>
            )}

            {session.drills.length === 0 ? (
              <p className="text-xs" style={{ color: 'var(--ink-muted)' }}>
                No extra drills listed yet.
              </p>
            ) : (
              <div className="flex flex-col gap-2.5">
                {session.drills.map((drill) => (
                  <label
                    key={drill.id}
                    className="flex items-start gap-2.5 text-sm leading-snug cursor-pointer min-h-[28px]"
                    style={{ color: drill.completed ? 'var(--ink-muted)' : 'var(--ink-soft)' }}
                  >
                    <input
                      type="checkbox"
                      checked={drill.completed}
                      disabled={saving}
                      onChange={() => onToggleDrill(session.id, drill.id)}
                      className="w-[18px] h-[18px] mt-0.5 shrink-0 cursor-pointer accent-[#15803D]"
                    />
                    <span className="flex-1 min-w-0">
                      <span className={`font-medium ${drill.completed ? 'line-through' : ''}`}>{drill.title}</span>
                      {drill.origin === 'agent' && (
                        <span className="ml-2 pill-active text-[11px] font-semibold px-2 py-0.5 rounded-full">
                          coach
                        </span>
                      )}
                      {drill.description && (
                        <span className="block text-xs mt-0.5" style={{ color: 'var(--ink-muted)' }}>
                          {drill.description}
                        </span>
                      )}
                    </span>
                  </label>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Attached Domain Widgets */}
        <div className="flex flex-col gap-4">
          {widgets.length > 0 ? (
            widgets.map((widget) => <WidgetRenderer key={widget.id} config={widget} />)
          ) : (
            <div className="panel p-6 flex items-start gap-3">
              <div
                className="w-10 h-10 rounded-lg flex items-center justify-center shrink-0"
                style={{ background: 'var(--surface-alt)', color: 'var(--ink-muted)' }}
              >
                <Layers size={18} strokeWidth={1.75} aria-hidden="true" />
              </div>
              <div>
                <h2 className="text-sm font-bold">No practice widget attached</h2>
                <p className="text-xs mt-1 leading-relaxed" style={{ color: 'var(--ink-muted)' }}>
                  Sessions can embed interactive step sequencers, reference cards, or timers directly from the plan JSON.
                </p>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
