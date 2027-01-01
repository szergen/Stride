export function flattenSessions(course) {
  if (!course) return [];
  const items = [];
  for (const mod of course.modules) {
    const wkLabel = `W${mod.order}`;
    for (const session of mod.sessions) {
      items.push({ mod, session, wkLabel, shortLabel: `${wkLabel}·${session.label.replace(/^Day\s+/i, 'D')}` });
    }
  }
  return items;
}

export function findActiveSessionEntry(course) {
  const flat = flattenSessions(course);
  if (flat.length === 0) return null;
  return (
    flat.find((e) => e.session.status === 'in_progress') ||
    flat.find((e) => e.session.status === 'pending') ||
    flat[flat.length - 1]
  );
}

export function findLastCompletedSessionEntry(course) {
  const completed = flattenSessions(course).filter((e) => e.session.status === 'completed');
  if (completed.length === 0) return null;
  return completed[completed.length - 1];
}

export function findSessionById(course, sessionId) {
  return flattenSessions(course).find((e) => e.session.id === sessionId) || null;
}

export function deriveCourseStats(course) {
  const flat = flattenSessions(course);
  const activeSessions = flat.filter((e) => e.session.status !== 'archived');
  const completedSessions = activeSessions.filter((e) => e.session.status === 'completed').length;
  const totalSessions = activeSessions.length;
  const progressPct = totalSessions === 0 ? 0 : Math.round((completedSessions / totalSessions) * 100);

  const targets = [
    ...(course?.overarchingTargets || []),
    ...(course?.modules || []).flatMap((m) => m.practiceTargets || [])
  ];
  const shippedTargets = targets.filter((t) => t.completed).length;

  return {
    totalModules: course?.modules?.length || 0,
    totalSessions,
    completedSessions,
    progressPct,
    totalTargets: targets.length,
    shippedTargets
  };
}

export function collectReferences(course, scope = 'sofar') {
  if (!course) return [];
  const flat = flattenSessions(course);
  const activeEntry = findActiveSessionEntry(course);
  const activeIdx = activeEntry ? flat.findIndex((e) => e.session.id === activeEntry.session.id) : -1;

  const refs = [];
  flat.forEach((entry, idx) => {
    const isUnlocked =
      entry.session.status === 'completed' ||
      entry.session.status === 'in_progress' ||
      (activeIdx !== -1 && idx <= activeIdx);
    if (scope === 'sofar' && !isUnlocked) return;

    for (const res of entry.session.resources) {
      refs.push({
        ...res,
        sessionId: entry.session.id,
        sessionStatus: entry.session.status,
        sourceLabel: entry.shortLabel,
        moduleTitle: entry.mod.title
      });
    }
  });
  return refs;
}

export function formatShortDate(iso) {
  if (!iso) return '';
  try {
    return new Date(iso).toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
  } catch {
    return '';
  }
}
