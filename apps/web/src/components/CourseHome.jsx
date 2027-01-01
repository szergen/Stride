import { useEffect, useState } from 'react';
import { ArrowDown, ArrowRight, ArrowUp, Check, Pencil, Plus, Target, Trash2 } from 'lucide-react';
import { CourseRouteMap } from './CourseRouteMap.jsx';
import {
  collectReferences,
  findActiveSessionEntry,
  findLastCompletedSessionEntry,
  formatShortDate
} from '../lib/route-helpers.js';

function cloneCourse(course) {
  return JSON.parse(JSON.stringify(course));
}

function uid(prefix) {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
}

export function CourseHome({
  course,
  journalEntries = [],
  latestRecapRevision = null,
  onOpenSession,
  onOpenView,
  onOpenCoach,
  onRefreshRecap,
  onUndoRecap,
  onSavePlan,
  saving
}) {
  const activeEntry = findActiveSessionEntry(course);
  const lastDone = findLastCompletedSessionEntry(course);

  const [selectedModuleId, setSelectedModuleId] = useState(activeEntry?.mod.id || course.modules[0]?.id || '');
  const [editing, setEditing] = useState(false);

  const [newSessionTitle, setNewSessionTitle] = useState('');
  const [newMilestoneTitle, setNewMilestoneTitle] = useState('');
  const [newTargetTitle, setNewTargetTitle] = useState('');
  const [newWeekTitle, setNewWeekTitle] = useState('');

  useEffect(() => {
    if (!course.modules.some((m) => m.id === selectedModuleId)) {
      setSelectedModuleId(activeEntry?.mod.id || course.modules[0]?.id || '');
    }
  }, [course.id, course.modules, selectedModuleId, activeEntry?.mod.id]);

  const activeMod = course.modules.find((m) => m.id === selectedModuleId) || course.modules[0];
  const visibleSessions = (activeMod?.sessions || []).filter((s) => s.status !== 'archived');

  const msDone = (activeMod?.milestones || []).filter((m) => m.completed).length;
  const msTotal = (activeMod?.milestones || []).length;
  const msPct = msTotal === 0 ? 0 : Math.round((msDone / msTotal) * 100);

  const activeModRemaining = activeEntry
    ? activeEntry.mod.sessions.filter((s) => s.status !== 'completed' && s.status !== 'archived').length
    : 0;

  const refsUnlocked = collectReferences(course, 'sofar').length;
  const completedCount = course.modules.reduce(
    (sum, m) => sum + m.sessions.filter((s) => s.status === 'completed').length,
    0
  );
  const latestNote = journalEntries[0] || null;

  const mutatePlan = (mutator, rationale) => {
    const next = cloneCourse(course);
    mutator(next);
    onSavePlan(next, rationale);
  };

  const handleToggleMilestone = (milestoneId) => {
    mutatePlan((draft) => {
      const mod = draft.modules.find((m) => m.id === activeMod.id);
      const ms = mod?.milestones.find((m) => m.id === milestoneId);
      if (!ms) return;
      ms.completed = !ms.completed;
      if (ms.completed) ms.completedAt = new Date().toISOString();
      else delete ms.completedAt;
    }, 'Updated milestone status');
  };

  const handleAddSession = () => {
    const trimmed = newSessionTitle.trim();
    if (!trimmed || !activeMod) return;
    mutatePlan((draft) => {
      const mod = draft.modules.find((m) => m.id === activeMod.id);
      const nextNum = mod.sessions.length + 1;
      mod.sessions.push({
        id: uid('sess'),
        order: nextNum,
        label: `Day ${nextNum}`,
        title: trimmed,
        estimatedMinutes: 30,
        resources: [],
        drills: [],
        widgets: [],
        status: 'pending'
      });
    }, `Added session "${trimmed}"`);
    setNewSessionTitle('');
  };

  const handleRenameSession = (sessionId, nextTitle) => {
    const trimmed = nextTitle.trim();
    if (!trimmed) return;
    mutatePlan((draft) => {
      const mod = draft.modules.find((m) => m.id === activeMod.id);
      const sess = mod?.sessions.find((s) => s.id === sessionId);
      if (sess && sess.title !== trimmed) sess.title = trimmed;
    }, `Renamed session to "${trimmed}"`);
  };

  const handleMoveSession = (sessionId, delta) => {
    mutatePlan((draft) => {
      const mod = draft.modules.find((m) => m.id === activeMod.id);
      if (!mod) return;
      const idx = mod.sessions.findIndex((s) => s.id === sessionId);
      const swapIdx = idx + delta;
      if (idx < 0 || swapIdx < 0 || swapIdx >= mod.sessions.length) return;
      if (mod.sessions[idx].status === 'completed' || mod.sessions[swapIdx].status === 'completed') return;
      const temp = mod.sessions[idx];
      mod.sessions[idx] = mod.sessions[swapIdx];
      mod.sessions[swapIdx] = temp;
      mod.sessions.forEach((s, i) => {
        s.order = i + 1;
      });
    }, 'Reordered sessions');
  };

  const handleDeleteSession = (sessionId) => {
    mutatePlan((draft) => {
      const mod = draft.modules.find((m) => m.id === activeMod.id);
      if (!mod) return;
      const target = mod.sessions.find((s) => s.id === sessionId);
      if (!target || target.status === 'completed') return;
      mod.sessions = mod.sessions.filter((s) => s.id !== sessionId);
      mod.sessions.forEach((s, i) => {
        s.order = i + 1;
      });
    }, 'Removed session');
  };

  const handleAddMilestone = () => {
    const trimmed = newMilestoneTitle.trim();
    if (!trimmed || !activeMod) return;
    mutatePlan((draft) => {
      const mod = draft.modules.find((m) => m.id === activeMod.id);
      mod.milestones.push({
        id: uid('ms'),
        title: trimmed,
        moduleId: mod.id,
        completed: false
      });
    }, `Added milestone "${trimmed}"`);
    setNewMilestoneTitle('');
  };

  const handleAddTarget = () => {
    const trimmed = newTargetTitle.trim();
    if (!trimmed || !activeMod) return;
    mutatePlan((draft) => {
      const mod = draft.modules.find((m) => m.id === activeMod.id);
      mod.practiceTargets.push({
        id: uid('pt'),
        title: trimmed,
        scope: 'module',
        moduleId: mod.id,
        completed: false,
        artifacts: []
      });
    }, `Added practice target "${trimmed}"`);
    setNewTargetTitle('');
  };

  const handleAddWeek = () => {
    const trimmed = newWeekTitle.trim();
    if (!trimmed) return;
    const newId = uid('mod');
    mutatePlan((draft) => {
      const order = draft.modules.length + 1;
      draft.modules.push({
        id: newId,
        order,
        title: trimmed,
        goal: 'Define module focus and add sessions.',
        sessions: [],
        milestones: [],
        practiceTargets: [],
        widgets: []
      });
    }, `Added module "${trimmed}"`);
    setNewWeekTitle('');
    setSelectedModuleId(newId);
  };

  return (
    <div className="flex flex-col gap-4 sm:gap-5">
      <CourseRouteMap
        course={course}
        activeSessionId={activeEntry?.session.id}
        onOpenSession={onOpenSession}
      />

      {/* Instant Resume + Living Recap Band */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-[1.4fr_1fr_1fr] gap-4">
        <div
          className="panel p-5 flex flex-col justify-between gap-4 md:col-span-2 xl:col-span-1"
          style={{ borderColor: 'var(--active-border)' }}
        >
          <div>
            <div className="flex flex-wrap items-center gap-2 text-[12.5px] mb-2" style={{ color: 'var(--ink-muted)' }}>
              <span className="pill-active px-2.5 py-0.5 rounded-full text-xs font-semibold">
                {activeEntry?.session.status === 'completed' ? 'All caught up' : 'Up next'}
              </span>
              {activeEntry?.session.estimatedMinutes && (
                <span className="mono">{activeEntry.session.estimatedMinutes}m</span>
              )}
            </div>
            <h1 className="text-[19px] sm:text-[21px] font-bold leading-snug mb-1.5" style={{ color: 'var(--ink)' }}>
              {activeEntry
                ? `Week ${activeEntry.mod.order} · ${activeEntry.session.label}: ${activeEntry.session.title}`
                : course.title}
            </h1>
            <p className="text-[13.5px] leading-relaxed" style={{ color: 'var(--ink-soft)' }}>
              {activeEntry?.session.goal || activeEntry?.session.exercise || course.description}
            </p>
            {lastDone && (
              <p className="text-xs mono mt-2.5 truncate" style={{ color: 'var(--ink-muted)' }}>
                Last done: {lastDone.shortLabel} · {lastDone.session.title}
              </p>
            )}
          </div>
          <div className="flex flex-wrap items-center gap-2.5">
            {activeEntry && (
              <button
                type="button"
                onClick={() => onOpenSession(activeEntry.session.id)}
                className="btn-primary inline-flex items-center gap-2 px-4 text-sm min-h-[44px]"
              >
                <span>Continue Session</span>
                <ArrowRight size={15} strokeWidth={2} aria-hidden="true" />
              </button>
            )}
            <button
              type="button"
              onClick={onOpenCoach}
              className="btn-secondary px-4 text-sm min-h-[44px]"
            >
              {activeEntry ? `Ask Coach about ${activeEntry.session.label.replace(/^Day\s+/i, 'D')}` : 'Ask Coach'}
            </button>
          </div>
        </div>

        <div className="panel p-5 flex flex-col justify-between gap-3">
          <div>
            <h2 className="text-[15.5px] font-bold mb-2.5" style={{ color: 'var(--ink)' }}>
              Learned so far
            </h2>
            <p className="text-[13.5px] leading-relaxed" style={{ color: 'var(--ink-soft)' }}>
              {course.recapLearned || 'Complete your first session to start building your living recap.'}
            </p>
          </div>
          <div className="text-xs mono" style={{ color: 'var(--ink-muted)' }}>
            {lastDone ? `Updated after ${lastDone.shortLabel}` : `Updated ${formatShortDate(course.recapUpdatedAt)}`}
          </div>
        </div>

        <div className="panel p-5 flex flex-col justify-between gap-3">
          <div>
            <div className="flex items-center justify-between gap-2 mb-2.5">
              <h2 className="text-[15.5px] font-bold" style={{ color: 'var(--ink)' }}>
                Up next
              </h2>
              <div className="flex items-center gap-1">
                {latestRecapRevision?.previousRecap && onUndoRecap && (
                  <button
                    type="button"
                    disabled={saving}
                    onClick={() => onUndoRecap(latestRecapRevision.id)}
                    className="btn-ghost mono text-xs px-2 py-1"
                  >
                    Undo
                  </button>
                )}
                {onRefreshRecap && (
                  <button
                    type="button"
                    disabled={saving}
                    onClick={onRefreshRecap}
                    className="btn-ghost mono text-xs px-2 py-1"
                  >
                    Refresh
                  </button>
                )}
              </div>
            </div>
            <p className="text-[13.5px] leading-relaxed" style={{ color: 'var(--ink-soft)' }}>
              {course.recapNext || 'Choose your next session below to keep moving forward.'}
            </p>
          </div>
          <div className="text-xs mono" style={{ color: 'var(--ink-muted)' }}>
            {activeEntry
              ? `${activeModRemaining} ${activeModRemaining === 1 ? 'session' : 'sessions'} left in ${activeEntry.wkLabel}`
              : 'Ready to start'}
          </div>
        </div>
      </div>

      {/* Main Plan Grid */}
      <div className="grid grid-cols-1 xl:grid-cols-[1.65fr_1fr] gap-4 items-start">
        <div className="panel p-5">
          <div className="flex flex-wrap items-start justify-between gap-3 mb-4">
            <div className="min-w-0">
              <h2 className="text-[16px] font-bold" style={{ color: 'var(--ink)' }}>
                {activeMod?.title || 'Course Plan'}
              </h2>
              <p className="text-[12.5px] mt-0.5" style={{ color: 'var(--ink-muted)' }}>
                {activeMod?.goal || 'Click any session to open or review.'}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setEditing((v) => !v)}
              className={`${editing ? 'btn-primary' : 'btn-secondary'} inline-flex items-center gap-1.5 px-3.5 text-xs min-h-[44px] lg:min-h-[38px]`}
            >
              {editing ? <Check size={14} strokeWidth={2} aria-hidden="true" /> : <Pencil size={14} strokeWidth={1.75} aria-hidden="true" />}
              <span>{editing ? 'Done editing' : 'Edit Plan'}</span>
            </button>
          </div>

          {/* Week Switcher Pills */}
          <div className="flex flex-wrap gap-2 mb-4">
            {course.modules.map((mod) => {
              const active = mod.id === activeMod?.id;
              const modActive = mod.sessions.filter((s) => s.status !== 'archived');
              const modDone = modActive.filter((s) => s.status === 'completed').length;
              return (
                <button
                  key={mod.id}
                  type="button"
                  onClick={() => setSelectedModuleId(mod.id)}
                  className="px-3 py-1.5 rounded-lg border text-[13px] font-semibold inline-flex items-center gap-1.5 min-h-[44px] lg:min-h-[38px] transition-colors"
                  style={
                    active
                      ? { background: 'var(--primary)', borderColor: 'var(--primary)', color: 'var(--primary-ink)' }
                      : { background: 'var(--surface-alt)', borderColor: 'var(--border)', color: 'var(--ink-soft)' }
                  }
                >
                  <span>W{mod.order}</span>
                  <span className="mono text-[11px] opacity-85">
                    {modDone}/{modActive.length}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Session List */}
          <div className="flex flex-col">
            {visibleSessions.length === 0 ? (
              <p className="text-sm py-6 text-center" style={{ color: 'var(--ink-muted)' }}>
                No sessions in this module yet. Toggle Edit Plan to add one.
              </p>
            ) : (
              visibleSessions.map((session, idx) => {
                const isNext = session.id === activeEntry?.session.id;
                const nextIsActive = visibleSessions[idx + 1]?.id === activeEntry?.session.id;
                const showBottomBorder = idx < visibleSessions.length - 1 && !isNext && !nextIsActive;
                const isDone = session.status === 'completed';
                const badgeBg = isDone ? '#15803D' : isNext ? '#B45309' : '#2563EB';
                const shortDay = session.label.replace(/^Day\s+/i, 'D');
                return (
                  <div
                    key={session.id}
                    onClick={!editing ? () => onOpenSession(session.id) : undefined}
                    role={!editing ? 'button' : undefined}
                    tabIndex={!editing ? 0 : undefined}
                    onKeyDown={
                      !editing
                        ? (e) => {
                            if (e.key === 'Enter' || e.key === ' ') {
                              e.preventDefault();
                              onOpenSession(session.id);
                            }
                          }
                        : undefined
                    }
                    className={`flex flex-wrap sm:flex-nowrap items-center gap-3 py-3 px-2.5 rounded-lg transition-colors ${showBottomBorder ? 'border-b rounded-b-none' : ''} ${!editing ? 'cursor-pointer hover:bg-[var(--surface-alt)]' : ''}`}
                    style={{
                      background: isNext && !editing ? 'var(--active-bg)' : undefined,
                      borderColor: showBottomBorder ? 'var(--border)' : 'transparent',
                      margin: isNext && !editing ? '2px 0' : undefined
                    }}
                  >
                    <span
                      className="w-11 h-7 rounded-md inline-flex items-center justify-center mono text-[11px] font-semibold text-white shrink-0"
                      style={{ background: badgeBg }}
                    >
                      {shortDay}
                    </span>

                    <div className="flex-1 min-w-0">
                      {editing && !isDone ? (
                        <input
                          defaultValue={session.title}
                          onBlur={(e) => handleRenameSession(session.id, e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') e.currentTarget.blur();
                          }}
                          className="field py-1.5 text-sm min-h-[40px]"
                          aria-label={`Edit title for ${session.label}`}
                        />
                      ) : (
                        <>
                          <div className="text-sm font-semibold truncate" style={{ color: 'var(--ink)' }}>
                            {session.title}
                          </div>
                          <div className="text-xs mt-0.5" style={{ color: 'var(--ink-muted)' }}>
                            {session.resources.length} {session.resources.length === 1 ? 'link' : 'links'}
                            {session.drills.length > 0 ? ` · ${session.drills.filter((d) => d.completed).length}/${session.drills.length} drills` : ''}
                          </div>
                        </>
                      )}
                    </div>

                    <span className="text-xs mono shrink-0" style={{ color: 'var(--ink-muted)' }}>
                      {session.estimatedMinutes ? `${session.estimatedMinutes}m` : ''}
                    </span>

                    <span
                      className={`text-xs font-semibold px-2.5 py-1 rounded-full shrink-0 ${
                        isDone ? 'pill-done' : isNext ? 'pill-active' : 'pill-up'
                      }`}
                    >
                      {isDone ? 'Done' : isNext ? 'Active' : 'Upcoming'}
                    </span>

                    {editing && !isDone && (
                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          disabled={idx === 0 || visibleSessions[idx - 1]?.status === 'completed' || saving}
                          onClick={() => handleMoveSession(session.id, -1)}
                          className="w-11 h-11 lg:w-9 lg:h-9 rounded-md border flex items-center justify-center disabled:opacity-35"
                          style={{ borderColor: 'var(--border)', background: 'var(--surface)' }}
                          aria-label="Move session up"
                        >
                          <ArrowUp size={14} strokeWidth={1.75} aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          disabled={idx === visibleSessions.length - 1 || saving}
                          onClick={() => handleMoveSession(session.id, 1)}
                          className="w-11 h-11 lg:w-9 lg:h-9 rounded-md border flex items-center justify-center disabled:opacity-35"
                          style={{ borderColor: 'var(--border)', background: 'var(--surface)' }}
                          aria-label="Move session down"
                        >
                          <ArrowDown size={14} strokeWidth={1.75} aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          disabled={saving}
                          onClick={() => handleDeleteSession(session.id)}
                          className="w-11 h-11 lg:w-9 lg:h-9 rounded-md border flex items-center justify-center"
                          style={{ borderColor: 'var(--target-border)', color: 'var(--target)', background: 'var(--target-bg)' }}
                          aria-label="Delete session"
                        >
                          <Trash2 size={14} strokeWidth={1.75} aria-hidden="true" />
                        </button>
                      </div>
                    )}
                  </div>
                );
              })
            )}
          </div>

          {editing && (
            <div className="mt-4 pt-4 border-t flex flex-col gap-3" style={{ borderColor: 'var(--border)' }}>
              <div className="flex flex-col sm:flex-row gap-2">
                <input
                  className="field"
                  placeholder="Add session title (e.g., Extra Breakbeat Drill)"
                  value={newSessionTitle}
                  onChange={(e) => setNewSessionTitle(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') handleAddSession();
                  }}
                />
                <button
                  type="button"
                  disabled={saving || !newSessionTitle.trim()}
                  onClick={handleAddSession}
                  className="btn-primary px-4 text-sm min-h-[44px] inline-flex items-center justify-center gap-1.5 shrink-0"
                >
                  <Plus size={15} strokeWidth={2} aria-hidden="true" />
                  <span>Add session</span>
                </button>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                <div className="flex gap-1.5">
                  <input
                    className="field text-xs"
                    placeholder="New milestone..."
                    value={newMilestoneTitle}
                    onChange={(e) => setNewMilestoneTitle(e.target.value)}
                  />
                  <button
                    type="button"
                    disabled={saving || !newMilestoneTitle.trim()}
                    onClick={handleAddMilestone}
                    className="btn-secondary px-3 text-xs min-h-[44px] shrink-0"
                    aria-label="Add milestone"
                  >
                    +
                  </button>
                </div>
                <div className="flex gap-1.5">
                  <input
                    className="field text-xs"
                    placeholder="New target..."
                    value={newTargetTitle}
                    onChange={(e) => setNewTargetTitle(e.target.value)}
                  />
                  <button
                    type="button"
                    disabled={saving || !newTargetTitle.trim()}
                    onClick={handleAddTarget}
                    className="btn-secondary px-3 text-xs min-h-[44px] shrink-0"
                    aria-label="Add target"
                  >
                    +
                  </button>
                </div>
                <div className="flex gap-1.5">
                  <input
                    className="field text-xs"
                    placeholder="New week title..."
                    value={newWeekTitle}
                    onChange={(e) => setNewWeekTitle(e.target.value)}
                  />
                  <button
                    type="button"
                    disabled={saving || !newWeekTitle.trim()}
                    onClick={handleAddWeek}
                    className="btn-secondary px-3 text-xs min-h-[44px] shrink-0"
                    aria-label="Add week"
                  >
                    +
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Right Side Stack */}
        <div className="flex flex-col gap-4">
          <div className="panel p-5">
            <div className="flex items-center justify-between gap-2 mb-3">
              <h2 className="text-[15.5px] font-bold" style={{ color: 'var(--ink)' }}>
                Week {activeMod?.order || 1} Milestones
              </h2>
              <span className="mono text-xs" style={{ color: 'var(--ink-muted)' }}>
                {msDone}/{msTotal}
              </span>
            </div>

            {activeMod?.milestones?.length > 0 ? (
              <div className="flex flex-col gap-2.5">
                {activeMod.milestones.map((ms) => (
                  <label
                    key={ms.id}
                    className="flex items-start gap-2.5 text-[13.5px] leading-snug cursor-pointer min-h-[28px]"
                    style={{ color: ms.completed ? 'var(--ink-muted)' : 'var(--ink-soft)' }}
                  >
                    <input
                      type="checkbox"
                      checked={ms.completed}
                      disabled={saving}
                      onChange={() => handleToggleMilestone(ms.id)}
                      className="w-[18px] h-[18px] mt-0.5 shrink-0 cursor-pointer accent-[#15803D]"
                    />
                    <span className={ms.completed ? 'line-through' : ''}>{ms.title}</span>
                  </label>
                ))}
              </div>
            ) : (
              <p className="text-xs" style={{ color: 'var(--ink-muted)' }}>
                No milestones added for this week yet.
              </p>
            )}

            <div className="mt-3.5 h-[7px] w-full rounded-full overflow-hidden" style={{ background: 'var(--surface-alt)' }}>
              <div className="h-full transition-all duration-200" style={{ width: `${msPct}%`, background: '#15803D' }} />
            </div>

            {activeMod?.practiceTargets?.[0] && (
              <div
                className="mt-3.5 px-3 py-2.5 rounded-lg text-xs font-semibold flex items-start gap-2"
                style={{
                  background: activeMod.practiceTargets[0].completed ? 'var(--done-bg)' : 'var(--target-bg)',
                  border: `1px solid ${activeMod.practiceTargets[0].completed ? 'var(--done-border)' : 'var(--target-border)'}`,
                  color: activeMod.practiceTargets[0].completed ? 'var(--done)' : 'var(--target)'
                }}
              >
                <Target size={15} strokeWidth={1.75} className="shrink-0 mt-0.5" aria-hidden="true" />
                <span>Target: {activeMod.practiceTargets[0].title}</span>
              </div>
            )}
          </div>

          <div className="panel p-5">
            <div className="flex items-center justify-between gap-2 mb-2">
              <h2 className="text-[15.5px] font-bold" style={{ color: 'var(--ink)' }}>
                References &amp; Completed
              </h2>
              <button
                type="button"
                onClick={() => onOpenView('references')}
                className="btn-ghost text-xs px-2 py-1"
              >
                View all
              </button>
            </div>
            <p className="text-[13.5px] leading-relaxed" style={{ color: 'var(--ink-soft)' }}>
              {refsUnlocked} {refsUnlocked === 1 ? 'link' : 'links'} unlocked through{' '}
              {activeEntry?.shortLabel || 'now'} (guides, videos, and interactive references).
            </p>
            <div className="mt-3 flex items-center justify-between gap-2">
              <span className="mono text-xs" style={{ color: 'var(--ink-muted)' }}>
                {completedCount} {completedCount === 1 ? 'session' : 'sessions'} completed
              </span>
              {lastDone && (
                <button
                  type="button"
                  onClick={() => onOpenSession(lastDone.session.id)}
                  className="btn-ghost text-xs px-2 py-1"
                >
                  Review {lastDone.session.label.replace(/^Day\s+/i, 'D')}
                </button>
              )}
            </div>
          </div>

          <div className="panel p-5">
            <div className="flex items-center justify-between gap-2 mb-2">
              <h2 className="text-[15.5px] font-bold" style={{ color: 'var(--ink)' }}>
                Latest Journal Note
              </h2>
              <button
                type="button"
                onClick={() => onOpenView('journal')}
                className="btn-ghost text-xs px-2 py-1"
              >
                Open Journal
              </button>
            </div>
            {latestNote ? (
              <>
                <p className="text-[13.5px] leading-relaxed" style={{ color: 'var(--ink-soft)' }}>
                  &ldquo;{latestNote.body}&rdquo;
                </p>
                <div className="mt-3 flex items-center justify-between gap-2">
                  <div className="flex flex-wrap gap-1.5">
                    {(latestNote.tags || []).slice(0, 2).map((tag) => (
                      <span key={tag} className="pill-up text-[11.5px] font-semibold px-2.5 py-0.5 rounded-full">
                        {tag}
                      </span>
                    ))}
                  </div>
                  <span className="mono text-xs" style={{ color: 'var(--ink-muted)' }}>
                    {formatShortDate(latestNote.createdAt)}
                  </span>
                </div>
              </>
            ) : (
              <p className="text-[13.5px]" style={{ color: 'var(--ink-muted)' }}>
                No journal notes yet. Capture a quick reflection after your next practice session.
              </p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
