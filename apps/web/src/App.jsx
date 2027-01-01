import { useCallback, useEffect, useState } from 'react';
import { RefreshCw } from 'lucide-react';
import { api, ApiError } from './lib/api.js';
import { useTheme } from './lib/theme.js';
import { findActiveSessionEntry, summarizeCourseClient } from './lib/route-helpers.js';
import { AuthGate } from './components/AuthGate.jsx';
import { InvitePanel } from './components/InvitePanel.jsx';
import { AppShell } from './components/AppShell.jsx';
import { CourseLibrary } from './components/CourseLibrary.jsx';
import { CourseHome } from './components/CourseHome.jsx';
import { SessionMode } from './components/SessionMode.jsx';
import { ReferencesHistory } from './components/ReferencesHistory.jsx';
import { JournalProofView } from './components/JournalProofView.jsx';
import { CoachPreviewDrawer } from './components/CoachPreviewDrawer.jsx';
import { WidgetCatalog } from './components/WidgetCatalog.jsx';

function isCatalogPath(pathname) {
  return pathname === '/widgets' || pathname === '/widgets/' || pathname === '/catalog' || pathname === '/catalog/';
}

const IS_DEV_DEMO =
  import.meta.env.DEV &&
  typeof window !== 'undefined' &&
  new URLSearchParams(window.location.search).get('preview') === 'demo';

const DEMO_JOURNAL = [
  {
    id: 'demo-j-1',
    courseId: 'koala-sampler-techno-dnb',
    sessionId: 'koala-w1-d2',
    title: 'Speaker check on 132 BPM Techno loop',
    body: 'Offbeat hi-hat sounded sharp on laptop speakers at 132 BPM. Try 55% swing or a slight high-cut in Week 2.',
    tags: ['mix-note'],
    createdAt: '2026-12-31T20:15:00.000Z',
    updatedAt: '2026-12-31T20:15:00.000Z'
  },
  {
    id: 'demo-j-2',
    courseId: 'koala-sampler-techno-dnb',
    sessionId: 'koala-w1-d1',
    title: 'First impression of Koala pads',
    body: 'Wired headphones removed all pad latency. Tapping a steady pulse made 172 BPM feel way less intimidating.',
    tags: ['reflection'],
    createdAt: '2026-12-30T19:40:00.000Z',
    updatedAt: '2026-12-30T19:40:00.000Z'
  }
];

function triggerDownload(filename, content, mimeType) {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

export default function App() {
  const { theme, toggleTheme } = useTheme();
  const [pathname, setPathname] = useState(() =>
    typeof window !== 'undefined' ? window.location.pathname : '/'
  );
  const onCatalogRoute = isCatalogPath(pathname);

  const [user, setUser] = useState(null);
  const [checking, setChecking] = useState(() => !onCatalogRoute);
  const [authChecked, setAuthChecked] = useState(false);
  const [quota, setQuota] = useState(null);

  const [courses, setCourses] = useState([]);
  const [activeCourseId, setActiveCourseId] = useState(null);
  const [activeCourse, setActiveCourse] = useState(null);
  const [journalEntries, setJournalEntries] = useState([]);

  const [activeView, setActiveView] = useState('plan');
  const [activeSessionId, setActiveSessionId] = useState(null);
  const [coachOpen, setCoachOpen] = useState(false);

  const [saving, setSaving] = useState(false);
  const [libraryError, setLibraryError] = useState('');
  const [conflictBanner, setConflictBanner] = useState(false);
  const [toast, setToast] = useState('');

  const notify = useCallback((message) => {
    setToast(message);
    window.clearTimeout(window.__strideToastTimer);
    window.__strideToastTimer = window.setTimeout(() => setToast(''), 2800);
  }, []);

  const loadWorkspace = useCallback(async (preferredCourseId = null) => {
    const [coursesRes, quotaRes] = await Promise.all([api.listCourses(), api.quota().catch(() => null)]);
    const list = coursesRes.courses || [];
    setCourses(list);
    if (quotaRes) setQuota(quotaRes.quota || quotaRes);

    const targetId =
      preferredCourseId && list.some((c) => c.id === preferredCourseId)
        ? preferredCourseId
        : list[0]?.id || null;

    if (!targetId) {
      setActiveCourseId(null);
      setActiveCourse(null);
      setJournalEntries([]);
      setActiveView('courses');
      return;
    }

    const [detailRes, journalRes] = await Promise.all([
      api.getCourse(targetId),
      api.listJournal(targetId).catch(() => ({ entries: [] }))
    ]);
    setActiveCourseId(targetId);
    setActiveCourse(detailRes.course);
    setJournalEntries(journalRes.entries || []);
    const activeSess = findActiveSessionEntry(detailRes.course);
    setActiveSessionId(activeSess?.session.id || null);
  }, []);

  const navigatePath = useCallback((nextPath) => {
    if (typeof window !== 'undefined' && window.location.pathname !== nextPath) {
      window.history.pushState({}, '', nextPath);
    }
    setPathname(nextPath);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  useEffect(() => {
    const onPopState = () => setPathname(window.location.pathname);
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  useEffect(() => {
    if (onCatalogRoute) return;
    if (authChecked) {
      setChecking(false);
      return;
    }

    setChecking(true);
    if (import.meta.env.DEV && IS_DEV_DEMO) {
      import('../../../packages/schema/fixtures/koala-sampler-course.json').then((mod) => {
        const fixture = JSON.parse(JSON.stringify(mod.default || mod));
        setUser({ id: 'demo-owner', email: 'demo@stride.local', tier: 'owner' });
        setQuota({ tier: 'owner', maxCourses: null, coursesUsed: 1 });
        setCourses([fixture]);
        setActiveCourseId(fixture.id);
        setActiveCourse(fixture);
        setJournalEntries(DEMO_JOURNAL);
        setActiveSessionId(findActiveSessionEntry(fixture)?.session.id || null);
        const requestedView = new URLSearchParams(window.location.search).get('view');
        const allowedViews = ['plan', 'session', 'references', 'journal', 'courses'];
        setActiveView(allowedViews.includes(requestedView) ? requestedView : 'plan');
        setAuthChecked(true);
        setChecking(false);
      });
      return;
    }

    api.me()
      .then(async (d) => {
        setUser(d.user);
        await loadWorkspace();
      })
      .catch(() => setUser(null))
      .finally(() => {
        setAuthChecked(true);
        setChecking(false);
      });
  }, [onCatalogRoute, authChecked, loadWorkspace]);

  const handleAuthenticated = async (authedUser) => {
    setUser(authedUser);
    try {
      await loadWorkspace();
    } catch (err) {
      notify(err.message || 'Could not load workspace.');
    }
  };

  const handleLogout = async () => {
    try {
      await api.logout();
    } catch {
      // ignore logout transport error
    }
    setUser(null);
    setCourses([]);
    setActiveCourse(null);
    setActiveCourseId(null);
    setJournalEntries([]);
    setActiveView('plan');
  };

  const handleSelectCourse = async (courseId) => {
    if (IS_DEV_DEMO) {
      setActiveView('plan');
      return;
    }
    try {
      setLibraryError('');
      await loadWorkspace(courseId);
      setActiveView('plan');
      setConflictBanner(false);
    } catch (err) {
      notify(err.message);
    }
  };

  const handleSeedKoala = async () => {
    setLibraryError('');
    setSaving(true);
    try {
      const res = await api.seedKoala();
      await loadWorkspace(res.course.id);
      setActiveView('plan');
      notify('Loaded Koala Sampler course.');
    } catch (err) {
      if (err instanceof ApiError && err.status === 402) {
        setLibraryError(err.message || 'Free tier is limited to 1 course.');
      } else {
        setLibraryError(err.message || 'Could not load Koala Sampler demo.');
      }
    } finally {
      setSaving(false);
    }
  };

  const handleCreateCourse = async (payload) => {
    setLibraryError('');
    setSaving(true);
    try {
      const now = new Date().toISOString();
      const courseId = `course-${Date.now().toString(36)}`;
      const modId = `mod-${Date.now().toString(36)}`;
      const res = await api.createCourse({
        course: {
          id: courseId,
          userId: user.id,
          title: payload.title,
          domain: payload.domain,
          description: payload.description || '',
          status: 'active',
          version: 1,
          sourceType: 'generated',
          recapLearned: '',
          recapNext: 'Add your first session to get started.',
          recapUpdatedAt: now,
          overarchingTargets: [],
          modules: [
            {
              id: modId,
              order: 1,
              title: payload.firstModuleTitle || 'Week 1: Getting Started',
              goal: 'Outline your first sessions and practice targets.',
              sessions: [],
              milestones: [],
              practiceTargets: [],
              widgets: []
            }
          ],
          createdAt: now,
          updatedAt: now
        }
      });
      await loadWorkspace(res.course.id);
      setActiveView('plan');
      notify(`Created "${res.course.title}".`);
      return true;
    } catch (err) {
      setLibraryError(err.message || 'Could not create course.');
      return false;
    } finally {
      setSaving(false);
    }
  };

  const handleImportJson = async (courseJson) => {
    setLibraryError('');
    setSaving(true);
    try {
      const res = await api.createCourse({ course: { ...courseJson, userId: user.id } });
      await loadWorkspace(res.course.id);
      setActiveView('plan');
      notify(`Imported "${res.course.title}".`);
      return true;
    } catch (err) {
      setLibraryError(err.message || 'Could not import course.');
      return false;
    } finally {
      setSaving(false);
    }
  };

  const handleExportCourse = async (courseId, format, title) => {
    try {
      const raw = await api.exportCourse(courseId, format);
      const slug = (title || 'stride-course').toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 48);
      triggerDownload(
        `${slug}.${format}`,
        raw,
        format === 'json' ? 'application/json' : 'text/markdown'
      );
      notify(`Exported ${format.toUpperCase()} backup.`);
    } catch (err) {
      notify(err.message || 'Export failed.');
    }
  };

  const handleDeleteCourse = async (courseId) => {
    setSaving(true);
    try {
      await api.deleteCourse(courseId);
      await loadWorkspace();
      notify('Course deleted.');
    } catch (err) {
      notify(err.message || 'Delete failed.');
    } finally {
      setSaving(false);
    }
  };

  const handleSavePlan = async (nextCourse, rationale = 'Manual plan edit') => {
    if (!activeCourse) return;
    if (IS_DEV_DEMO) {
      const bumped = { ...nextCourse, version: activeCourse.version + 1, updatedAt: new Date().toISOString() };
      setActiveCourse(bumped);
      setCourses([bumped]);
      notify(rationale);
      return;
    }

    setSaving(true);
    setConflictBanner(false);
    try {
      const res = await api.savePlan(activeCourse.id, {
        expectedVersion: activeCourse.version,
        course: nextCourse,
        rationale
      });
      setActiveCourse(res.course);
      setCourses((prev) => prev.map((c) => (c.id === res.course.id ? summarizeCourseClient(res.course) : c)));
      notify(`Saved (v${res.course.version}).`);
    } catch (err) {
      if (err instanceof ApiError && err.status === 409) {
        setConflictBanner(true);
        notify('Plan was updated elsewhere. Reload to get the latest version.');
      } else {
        notify(err.message || 'Failed to save plan changes.');
      }
    } finally {
      setSaving(false);
    }
  };

  const handleToggleDrill = async (sessionId, drillId) => {
    if (!activeCourse) return;
    const next = JSON.parse(JSON.stringify(activeCourse));
    for (const mod of next.modules) {
      const sess = mod.sessions.find((s) => s.id === sessionId);
      const drill = sess?.drills.find((d) => d.id === drillId);
      if (drill) {
        drill.completed = !drill.completed;
        if (drill.completed) drill.completedAt = new Date().toISOString();
        else delete drill.completedAt;
        break;
      }
    }
    await handleSavePlan(next, 'Updated drill completion');
  };

  const handleWrapUp = async (sessionId, payload) => {
    if (!activeCourse) return;
    if (IS_DEV_DEMO) {
      const next = JSON.parse(JSON.stringify(activeCourse));
      for (const mod of next.modules) {
        const sess = mod.sessions.find((s) => s.id === sessionId);
        if (sess && payload.markCompleted) {
          sess.status = 'completed';
          sess.completedAt = new Date().toISOString();
        }
        for (const msId of payload.milestoneIds || []) {
          const ms = mod.milestones.find((m) => m.id === msId);
          if (ms) {
            ms.completed = true;
            ms.completedAt = new Date().toISOString();
          }
        }
      }
      next.version += 1;
      setActiveCourse(next);
      setCourses([next]);
      if (payload.journalNote) {
        setJournalEntries((prev) => [
          {
            id: `demo-j-${Date.now()}`,
            courseId: next.id,
            sessionId,
            title: 'Session wrap-up note',
            body: payload.journalNote,
            tags: [payload.journalTag || 'reflection'],
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString()
          },
          ...prev
        ]);
      }
      setActiveSessionId(findActiveSessionEntry(next)?.session.id || sessionId);
      notify('Session wrapped up.');
      return true;
    }

    setSaving(true);
    try {
      const res = await api.wrapUpSession(activeCourse.id, sessionId, payload);
      setActiveCourse(res.course);
      setCourses((prev) => prev.map((c) => (c.id === res.course.id ? summarizeCourseClient(res.course) : c)));
      if (res.journalEntry) {
        setJournalEntries((prev) => [res.journalEntry, ...prev]);
      }
      setActiveSessionId(findActiveSessionEntry(res.course)?.session.id || sessionId);
      notify('Session wrapped up and saved.');
      return true;
    } catch (err) {
      notify(err.message || 'Wrap-up failed.');
      return false;
    } finally {
      setSaving(false);
    }
  };

  const handleOpenSession = (sessionId) => {
    setActiveSessionId(sessionId);
    setActiveView('session');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleCreateJournal = async (payload) => {
    if (!activeCourse) return;
    if (IS_DEV_DEMO) {
      const now = new Date().toISOString();
      setJournalEntries((prev) => [
        {
          id: `demo-j-${Date.now()}`,
          courseId: activeCourse.id,
          title: payload.title,
          body: payload.body,
          tags: payload.tags || [],
          createdAt: now,
          updatedAt: now
        },
        ...prev
      ]);
      notify('Journal note saved.');
      return true;
    }

    setSaving(true);
    try {
      const res = await api.createJournal(activeCourse.id, payload);
      setJournalEntries((prev) => [res.entry, ...prev]);
      notify('Journal note saved.');
      return true;
    } catch (err) {
      notify(err.message || 'Could not save journal note.');
      return false;
    } finally {
      setSaving(false);
    }
  };

  const handleUpdateJournal = async (entryId, payload) => {
    if (IS_DEV_DEMO) {
      setJournalEntries((prev) =>
        prev.map((e) => (e.id === entryId ? { ...e, ...payload, updatedAt: new Date().toISOString() } : e))
      );
      notify('Journal note updated.');
      return true;
    }

    setSaving(true);
    try {
      const res = await api.updateJournal(entryId, payload);
      setJournalEntries((prev) => prev.map((e) => (e.id === entryId ? res.entry : e)));
      notify('Journal note updated.');
      return true;
    } catch (err) {
      notify(err.message || 'Could not update journal note.');
      return false;
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteJournal = async (entryId) => {
    if (IS_DEV_DEMO) {
      setJournalEntries((prev) => prev.filter((e) => e.id !== entryId));
      notify('Journal note deleted.');
      return;
    }

    setSaving(true);
    try {
      await api.deleteJournal(entryId);
      setJournalEntries((prev) => prev.filter((e) => e.id !== entryId));
      notify('Journal note deleted.');
    } catch (err) {
      notify(err.message || 'Could not delete journal note.');
    } finally {
      setSaving(false);
    }
  };

  const handleAddArtifact = async (targetId, payload) => {
    if (!activeCourse) return;
    if (IS_DEV_DEMO) {
      const now = new Date().toISOString();
      const next = JSON.parse(JSON.stringify(activeCourse));
      const allTargets = [
        ...next.overarchingTargets,
        ...next.modules.flatMap((m) => m.practiceTargets)
      ];
      const target = allTargets.find((t) => t.id === targetId);
      if (target) {
        target.artifacts.push({
          id: `demo-art-${Date.now()}`,
          practiceTargetId: targetId,
          title: payload.title,
          ...(payload.url ? { url: payload.url } : {}),
          ...(payload.note ? { note: payload.note } : {}),
          createdAt: now
        });
        target.completed = true;
        target.completedAt = now;
      }
      setActiveCourse(next);
      setCourses([next]);
      notify('Proof attached.');
      return true;
    }

    setSaving(true);
    try {
      const res = await api.addArtifact(activeCourse.id, targetId, payload);
      setActiveCourse(res.course);
      setCourses((prev) => prev.map((c) => (c.id === res.course.id ? summarizeCourseClient(res.course) : c)));
      notify('Proof attached.');
      return true;
    } catch (err) {
      notify(err.message || 'Could not attach proof.');
      return false;
    } finally {
      setSaving(false);
    }
  };

  const handleRemoveArtifact = async (targetId, artifactId) => {
    if (!activeCourse) return;
    if (IS_DEV_DEMO) {
      const next = JSON.parse(JSON.stringify(activeCourse));
      const allTargets = [
        ...next.overarchingTargets,
        ...next.modules.flatMap((m) => m.practiceTargets)
      ];
      const target = allTargets.find((t) => t.id === targetId);
      if (target) {
        target.artifacts = target.artifacts.filter((a) => a.id !== artifactId);
      }
      setActiveCourse(next);
      setCourses([next]);
      notify('Artifact removed.');
      return;
    }

    setSaving(true);
    try {
      const res = await api.removeArtifact(activeCourse.id, targetId, artifactId);
      setActiveCourse(res.course);
      setCourses((prev) => prev.map((c) => (c.id === res.course.id ? summarizeCourseClient(res.course) : c)));
      notify('Artifact removed.');
    } catch (err) {
      notify(err.message || 'Could not remove artifact.');
    } finally {
      setSaving(false);
    }
  };

  if (onCatalogRoute) {
    return (
      <WidgetCatalog
        theme={theme}
        onToggleTheme={toggleTheme}
        onOpenApp={() => navigatePath('/')}
      />
    );
  }

  if (checking) {
    return (
      <div className="min-h-screen flex items-center justify-center" style={{ background: 'var(--bg)', color: 'var(--ink-muted)' }}>
        <span className="text-sm font-medium">Loading Stride...</span>
      </div>
    );
  }

  if (!user) {
    return (
      <AuthGate
        onAuthenticated={handleAuthenticated}
        onOpenCatalog={() => navigatePath('/widgets')}
        theme={theme}
        onToggleTheme={toggleTheme}
      />
    );
  }

  return (
    <AppShell
      user={user}
      course={activeCourse}
      coursesCount={courses.length}
      journalCount={journalEntries.length}
      activeView={activeView}
      onNavigate={(view) => {
        setActiveView(view);
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }}
      onOpenCatalog={() => navigatePath('/widgets')}
      onOpenCoach={() => setCoachOpen(true)}
      onLogout={handleLogout}
      theme={theme}
      onToggleTheme={toggleTheme}
      demoMode={IS_DEV_DEMO}
    >
      {conflictBanner && activeCourse && (
        <div
          className="pill-active rounded-xl px-4 py-3 flex flex-wrap items-center justify-between gap-3 text-sm"
          role="alert"
        >
          <span>This plan changed in another tab or session. Reload to sync before saving more edits.</span>
          <button
            type="button"
            onClick={() => handleSelectCourse(activeCourse.id)}
            className="btn-secondary inline-flex items-center gap-1.5 px-3 text-xs min-h-[38px]"
          >
            <RefreshCw size={14} strokeWidth={1.75} aria-hidden="true" />
            <span>Reload latest</span>
          </button>
        </div>
      )}

      {activeView === 'courses' && (
        <CourseLibrary
          courses={courses}
          activeCourseId={activeCourseId}
          quota={quota}
          errorMessage={libraryError}
          busy={saving}
          onSelectCourse={handleSelectCourse}
          onSeedKoala={handleSeedKoala}
          onCreateCourse={handleCreateCourse}
          onImportJson={handleImportJson}
          onExportCourse={handleExportCourse}
          onDeleteCourse={handleDeleteCourse}
        />
      )}

      {activeView === 'invites' && user.tier === 'owner' && <InvitePanel onNotify={notify} />}

      {activeView === 'plan' && activeCourse && (
        <CourseHome
          course={activeCourse}
          journalEntries={journalEntries}
          onOpenSession={handleOpenSession}
          onOpenView={setActiveView}
          onOpenCoach={() => setCoachOpen(true)}
          onSavePlan={handleSavePlan}
          saving={saving}
        />
      )}

      {activeView === 'session' && activeCourse && (
        <SessionMode
          course={activeCourse}
          sessionId={activeSessionId}
          onSelectSession={handleOpenSession}
          onBackToPlan={() => setActiveView('plan')}
          onToggleDrill={handleToggleDrill}
          onWrapUp={handleWrapUp}
          onOpenCoach={() => setCoachOpen(true)}
          saving={saving}
        />
      )}

      {activeView === 'references' && activeCourse && (
        <ReferencesHistory course={activeCourse} onOpenSession={handleOpenSession} />
      )}

      {activeView === 'journal' && activeCourse && (
        <JournalProofView
          course={activeCourse}
          journalEntries={journalEntries}
          busy={saving}
          onCreateJournal={handleCreateJournal}
          onUpdateJournal={handleUpdateJournal}
          onDeleteJournal={handleDeleteJournal}
          onAddArtifact={handleAddArtifact}
          onRemoveArtifact={handleRemoveArtifact}
        />
      )}

      <CoachPreviewDrawer open={coachOpen} course={activeCourse} onClose={() => setCoachOpen(false)} />

      {toast && (
        <div
          role="status"
          className="fixed bottom-20 sm:bottom-6 left-1/2 -translate-x-1/2 px-4 py-2.5 rounded-lg text-[13px] font-semibold text-white z-50 shadow-lg"
          style={{ background: '#102347', border: '1px solid #2A4C8E' }}
        >
          {toast}
        </div>
      )}
    </AppShell>
  );
}
