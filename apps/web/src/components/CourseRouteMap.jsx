import { findActiveSessionEntry, flattenSessions } from '../lib/route-helpers.js';

function shortNodeLabel(modOrder, label) {
  const cleaned = (label || '').replace(/^Day\s+/i, 'D').replace(/\s+/g, '');
  return `W${modOrder}·${cleaned}`;
}

function trimWords(text, maxChars) {
  const clean = String(text || '').replace(/\s+/g, ' ').trim();
  if (clean.length <= maxChars) return clean;
  const words = clean.split(' ');
  let out = '';
  for (const w of words) {
    const candidate = out ? `${out} ${w}` : w;
    if (candidate.length > maxChars) break;
    out = candidate;
  }
  return out ? out.replace(/[,&:;/-]+$/, '') : words[0];
}

function formatModuleStopLabel(mod) {
  if (mod.shortLabel) return mod.shortLabel;
  let s = (mod.title || '')
    .replace(/^Week\s+\d+:\s*/i, '')
    .replace(/\([^)]*\)/g, '')
    .replace(/^From\s+[^&]+?\s+to\s+/i, '')
    .replace(/\s*&.*$/, '')
    .replace(/\s*,.*$/, '')
    .replace(/\bBasic\s+/i, '')
    .trim();
  return `W${mod.order} · ${trimWords(s, 13)}`;
}

function formatTargetStopLabel(target, maxChars = 16) {
  if (target?.shortLabel) return target.shortLabel;
  let s = String(target?.title || '')
    .replace(/\([^)]*\)/g, '')
    .replace(/["'“”]/g, '')
    .replace(/^(Recorded a|Record one|Record a|Build a|Publish or share your|Write down your|Finish and export your)\s+/i, '')
    .replace(/\b30[–-]60\s+seconds?\b/gi, '60s')
    .replace(/\bscreen-capture\b/gi, 'FX')
    .replace(/\bFX\s+jam\s+playing\s+live\s+FX.*$/i, 'FX Jam')
    .replace(/\bconcept\s+or\s+decide.*$/i, 'Plan')
    .replace(/\bcombining\b.*$/i, '')
    .replace(/\bfirst\s+track\b/gi, 'Publish Track #1')
    .trim();
  return trimWords(s, maxChars);
}

export function CourseRouteMap({ course, activeSessionId, onOpenSession }) {
  if (!course || !course.modules?.length) return null;

  const flat = flattenSessions(course).filter((e) => e.session.status !== 'archived');
  const activeEntry = findActiveSessionEntry(course);
  const currentId = activeEntry?.session.id || activeSessionId;

  const desktopStops = [];
  const activeModId = activeEntry?.mod.id || course.modules[0].id;

  course.modules.forEach((mod) => {
    const isCurrentMod = mod.id === activeModId;
    if (isCurrentMod) {
      mod.sessions
        .filter((s) => s.status !== 'archived')
        .forEach((session) => {
          const isNow = session.id === currentId;
          desktopStops.push({
            id: session.id,
            kind: isNow ? 'active' : session.status === 'completed' ? 'done' : 'upcoming',
            label: isNow
              ? `NOW: ${shortNodeLabel(mod.order, session.label)}`
              : shortNodeLabel(mod.order, session.label),
            position: 'top',
            sessionId: session.id,
            tooltip: `${session.label}: ${session.title}`
          });
        });
    } else {
      const firstSession = mod.sessions.find((s) => s.status !== 'archived');
      const allDone =
        mod.sessions.length > 0 &&
        mod.sessions.every((s) => s.status === 'completed' || s.status === 'archived');
      desktopStops.push({
        id: mod.id,
        kind: allDone ? 'done' : 'upcoming',
        label: formatModuleStopLabel(mod),
        position: 'top',
        sessionId: firstSession?.id || null,
        tooltip: mod.title
      });
    }

    if (mod.practiceTargets?.length > 0) {
      const target = mod.practiceTargets[0];
      const fallbackSession = mod.sessions.filter((s) => s.status !== 'archived').slice(-1)[0];
      desktopStops.push({
        id: target.id,
        kind: target.completed ? 'target-done' : 'target',
        label: formatTargetStopLabel(target, 16),
        position: 'bottom',
        sessionId: fallbackSession?.id || null,
        tooltip: `Target: ${target.title}`
      });
    }
  });

  const width = 1080;
  const startX = 52;
  const endX = width - 52;
  const stepX = desktopStops.length > 1 ? (endX - startX) / (desktopStops.length - 1) : 0;
  const coords = desktopStops.map((stop, idx) => ({
    ...stop,
    x: Math.round(desktopStops.length === 1 ? width / 2 : startX + idx * stepX)
  }));

  const activeIdx = coords.findIndex((c) => c.kind === 'active');
  const lastDoneIdx = coords.reduce(
    (acc, c, idx) => (c.kind === 'done' || c.kind === 'target-done' ? idx : acc),
    -1
  );
  const doneEndX = activeIdx > 0 ? coords[activeIdx].x : lastDoneIdx >= 0 ? coords[lastDoneIdx].x : startX;
  const activeEndX =
    activeIdx >= 0 && activeIdx < coords.length - 1
      ? Math.round((coords[activeIdx].x + coords[activeIdx + 1].x) * 0.5)
      : activeIdx >= 0
        ? coords[activeIdx].x
        : doneEndX;

  const flatActiveIdx = Math.max(0, flat.findIndex((e) => e.session.id === currentId));
  const sliceStart = Math.max(0, flatActiveIdx - 2);
  const slice = flat.slice(sliceStart, sliceStart + 3);
  const activeTarget = activeEntry?.mod.practiceTargets?.[0] || course.overarchingTargets?.[0];
  const mobileStops = slice.map((entry) => ({
    id: entry.session.id,
    kind: entry.session.id === currentId ? 'active' : entry.session.status === 'completed' ? 'done' : 'upcoming',
    label:
      entry.session.id === currentId
        ? `NOW: ${entry.session.label.replace(/^Day\s+/i, 'D')}`
        : entry.session.label.replace(/^Day\s+/i, 'D'),
    sessionId: entry.session.id,
    position: 'top'
  }));
  if (activeTarget) {
    mobileStops.push({
      id: activeTarget.id,
      kind: activeTarget.completed ? 'target-done' : 'target',
      label: formatTargetStopLabel(activeTarget, 14),
      sessionId: slice[slice.length - 1]?.session.id || null,
      position: 'bottom'
    });
  }

  const mStartX = 40;
  const mEndX = 312;
  const mStep = mobileStops.length > 1 ? (mEndX - mStartX) / (mobileStops.length - 1) : 0;
  const mCoords = mobileStops.map((stop, idx) => ({
    ...stop,
    x: Math.round(mobileStops.length === 1 ? 180 : mStartX + idx * mStep)
  }));
  const mActiveIdx = mCoords.findIndex((c) => c.kind === 'active');
  const mDoneEndX = mActiveIdx > 0 ? mCoords[mActiveIdx].x : mStartX;

  const targetCount = (course.modules || []).reduce(
    (sum, m) => sum + (m.practiceTargets?.length || 0),
    0
  );

  return (
    <div
      className="rounded-xl px-4 py-3.5 sm:px-6 sm:py-4"
      style={{
        background: 'var(--route-bg)',
        color: 'var(--route-ink)',
        border: '1px solid var(--route-border)'
      }}
    >
      <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
        <div className="text-[13.5px] font-bold text-slate-50">
          Course Route Map: {course.modules.length} {course.modules.length === 1 ? 'Module' : 'Modules'} &amp;{' '}
          {targetCount} {targetCount === 1 ? 'Target' : 'Targets'}
        </div>
        <div className="flex flex-wrap items-center gap-3.5 text-xs" style={{ color: 'var(--route-muted)' }}>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full" style={{ background: '#22C55E' }} />
            Done
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full" style={{ background: '#F59E0B' }} />
            Active
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full" style={{ background: '#3B82F6' }} />
            Upcoming
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span
              className="w-2.5 h-2.5 rounded-full"
              style={{ background: '#EF4444', border: '2px solid #FFFFFF' }}
            />
            Target
          </span>
        </div>
      </div>

      {/* Desktop & Tablet Full Map */}
      <svg
        viewBox={`0 0 ${width} 106`}
        className="hidden sm:block w-full h-auto"
        role="img"
        aria-label={`Course route map for ${course.title}`}
      >
        <line x1={startX} y1="50" x2={doneEndX} y2="50" stroke="#22C55E" strokeWidth="7" strokeLinecap="round" />
        <line
          x1={doneEndX}
          y1="50"
          x2={endX}
          y2="50"
          stroke="#3B82F6"
          strokeWidth="7"
          strokeLinecap="round"
          strokeOpacity="0.55"
        />
        {activeIdx >= 0 && (
          <line x1={doneEndX} y1="50" x2={activeEndX} y2="50" stroke="#F59E0B" strokeWidth="7" strokeLinecap="round" />
        )}

        {coords.map((node) => {
          const isClickable = Boolean(node.sessionId && onOpenSession);
          const textY = node.position === 'bottom' ? 86 : 25;
          let fill = 'var(--route-bg)';
          let stroke = '#93C5FD';
          let r = 8;
          let sw = 2.5;
          let textFill = '#BFDBFE';

          if (node.kind === 'done') {
            fill = '#22C55E';
            stroke = '#FFFFFF';
            textFill = '#86EFAC';
          } else if (node.kind === 'active') {
            fill = '#F59E0B';
            stroke = '#FFFFFF';
            r = 12;
            sw = 3.5;
            textFill = '#FDE68A';
          } else if (node.kind === 'target') {
            fill = 'var(--route-bg)';
            stroke = '#EF4444';
            r = 10;
            sw = 3.5;
            textFill = '#FCA5A5';
          } else if (node.kind === 'target-done') {
            fill = '#15803D';
            stroke = '#86EFAC';
            r = 10;
            sw = 3;
            textFill = '#86EFAC';
          }

          return (
            <g
              key={node.id}
              onClick={isClickable ? () => onOpenSession(node.sessionId) : undefined}
              style={{ cursor: isClickable ? 'pointer' : 'default' }}
            >
              <title>{node.tooltip}</title>
              <circle cx={node.x} cy="50" r={r} fill={fill} stroke={stroke} strokeWidth={sw} />
              <text
                x={node.x}
                y={textY}
                fill={textFill}
                fontSize={node.kind === 'active' ? '13.5' : '12.5'}
                fontWeight={node.kind === 'active' || node.kind === 'done' ? '700' : '600'}
                textAnchor="middle"
              >
                {node.label}
              </text>
            </g>
          );
        })}
      </svg>

      {/* Mobile Focused Corridor */}
      <svg
        viewBox="0 0 360 88"
        className="block sm:hidden w-full h-auto"
        role="img"
        aria-label={`Current corridor map for ${course.title}`}
      >
        <line x1={mStartX} y1="42" x2={mDoneEndX} y2="42" stroke="#22C55E" strokeWidth="6" strokeLinecap="round" />
        <line x1={mDoneEndX} y1="42" x2={mEndX} y2="42" stroke="#F59E0B" strokeWidth="6" strokeLinecap="round" />
        {mCoords.map((node) => {
          const isClickable = Boolean(node.sessionId && onOpenSession);
          const textY = node.position === 'bottom' ? 74 : 21;
          const fill =
            node.kind === 'done'
              ? '#22C55E'
              : node.kind === 'active'
                ? '#F59E0B'
                : node.kind === 'target-done'
                  ? '#15803D'
                  : 'var(--route-bg)';
          const stroke =
            node.kind === 'target' ? '#EF4444' : node.kind === 'target-done' ? '#86EFAC' : '#FFFFFF';
          const textFill =
            node.kind === 'done' || node.kind === 'target-done'
              ? '#86EFAC'
              : node.kind === 'active'
                ? '#FDE68A'
                : '#FCA5A5';

          return (
            <g
              key={node.id}
              onClick={isClickable ? () => onOpenSession(node.sessionId) : undefined}
              style={{ cursor: isClickable ? 'pointer' : 'default' }}
            >
              <circle
                cx={node.x}
                cy="42"
                r={node.kind === 'active' ? 11 : node.kind.startsWith('target') ? 9 : 7}
                fill={fill}
                stroke={stroke}
                strokeWidth={node.kind === 'active' || node.kind.startsWith('target') ? 3 : 2}
              />
              <text x={node.x} y={textY} fill={textFill} fontSize="11" fontWeight="700" textAnchor="middle">
                {node.label}
              </text>
            </g>
          );
        })}
      </svg>
    </div>
  );
}
