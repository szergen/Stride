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
import { StudyCoachDrawer } from './components/StudyCoachDrawer.jsx';
import { PluginsPanel } from './components/PluginsPanel.jsx';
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
  const [runtimeStatus, setRuntimeStatus] = useState(null);

  const [courses, setCourses] = useState([]);
  const [activeCourseId, setActiveCourseId] = useState(null);
  const [activeCourse, setActiveCourse] = useState(null);
  const [journalEntries, setJournalEntries] = useState([]);
  const [revisions, setRevisions] = useState([]);

  const [conversations, setConversations] = useState([]);
  const [activeConversationId, setActiveConversationId] = useState(null);
  const [chatMessages, setChatMessages] = useState([]);
  const [streaming, setStreaming] = useState(false);
  const [streamingText, setStreamingText] = useState('');
  const [streamingTools, setStreamingTools] = useState([]);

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
    const [coursesRes, quotaRes, runtimeRes] = await Promise.all([
      api.listCourses(),
      api.quota().catch(() => null),
      api.runtimeStatus().catch(() => null)
    ]);
    const list = coursesRes.courses || [];
    setCourses(list);
    if (quotaRes) setQuota(quotaRes.quota || quotaRes);
    if (runtimeRes) setRuntimeStatus(runtimeRes);

    const targetId =
      preferredCourseId && list.some((c) => c.id === preferredCourseId)
        ? preferredCourseId
        : list[0]?.id || null;

    if (!targetId) {
      setActiveCourseId(null);
      setActiveCourse(null);
      setJournalEntries([]);
      setRevisions([]);
      setConversations([]);
      setActiveConversationId(null);
      setChatMessages([]);
      setActiveView('courses');
      return;
    }

    const [detailRes, journalRes, convRes] = await Promise.all([
      api.getCourse(targetId),
      api.listJournal(targetId).catch(() => ({ entries: [] })),
      api.listConversations(targetId).catch(() => ({ conversations: [] }))
    ]);
    setActiveCourseId(targetId);
    setActiveCourse(detailRes.course);
    setRevisions(detailRes.revisions || []);
    setJournalEntries(journalRes.entries || []);
    const activeSess = findActiveSessionEntry(detailRes.course);
    setActiveSessionId(activeSess?.session.id || null);

    const convList = convRes.conversations || [];
    setConversations(convList);
    if (convList.length > 0) {
      const firstId = convList[0].id;
      setActiveConversationId(firstId);
      const msgRes = await api.getConversationMessages(firstId).catch(() => ({ messages: [] }));
      setChatMessages(msgRes.messages || []);
    } else {
      setActiveConversationId(null);
      setChatMessages([]);
    }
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
    setQuota(null);
    setRuntimeStatus(null);
    setCourses([]);
    setActiveCourse(null);
    setActiveCourseId(null);
    setJournalEntries([]);
    setRevisions([]);
    setConversations([]);
    setActiveConversationId(null);
    setChatMessages([]);
    setCoachOpen(false);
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

  const handleGeneratePreview = async (payload) => {
    if (IS_DEV_DEMO) {
      return { ok: false, error: 'Sign in with a real account and GEMINI_API_KEY to generate courses.' };
    }
    try {
      const res = await api.generateCoursePreview(payload);
      api.quota().then((q) => setQuota(q.quota || q)).catch(() => {});
      return { ok: true, previewCourse: res.previewCourse, usage: res.usage };
    } catch (err) {
      return { ok: false, error: err.message || 'Generation failed.' };
    }
  };

  const handleSelectConversation = async (conversationId) => {
    setActiveConversationId(conversationId);
    try {
      const res = await api.getConversationMessages(conversationId);
      setChatMessages(res.messages || []);
      if (res.revisions) setRevisions(res.revisions);
    } catch (err) {
      notify(err.message || 'Could not load conversation.');
    }
  };

  const handleCreateConversation = async () => {
    if (!activeCourse || IS_DEV_DEMO) return null;
    try {
      const res = await api.createConversation(activeCourse.id, {
        title: `Thread ${conversations.length + 1}`,
        sessionId: activeSessionId || undefined
      });
      setConversations((prev) => [res.conversation, ...prev]);
      setActiveConversationId(res.conversation.id);
      setChatMessages([]);
      return res.conversation;
    } catch (err) {
      notify(err.message || 'Could not create conversation.');
      return null;
    }
  };

  const handleDeleteConversation = async (conversationId) => {
    try {
      await api.deleteConversation(conversationId);
      const remaining = conversations.filter((c) => c.id !== conversationId);
      setConversations(remaining);
      if (remaining.length > 0) {
        await handleSelectConversation(remaining[0].id);
      } else {
        setActiveConversationId(null);
        setChatMessages([]);
      }
      notify('Conversation deleted.');
    } catch (err) {
      notify(err.message || 'Could not delete conversation.');
    }
  };

  const handleSendMessage = async (text) => {
    if (!activeCourse || IS_DEV_DEMO) return;
    let convId = activeConversationId;
    if (!convId) {
      const created = await handleCreateConversation();
      if (!created) return;
      convId = created.id;
    }

    const tempId = `tmp-${Date.now()}`;
    const tempUserMsg = {
      id: tempId,
      conversationId: convId,
      role: 'user',
      content: text,
      createdAt: new Date().toISOString()
    };
    setChatMessages((prev) => [...prev, tempUserMsg]);
    setStreaming(true);
    setStreamingText('');
    setStreamingTools([]);

    let accText = '';
    let streamStarted = false;
    try {
      await api.streamConversationMessage(
        convId,
        { content: text, sessionId: activeSessionId || undefined },
        {
          onEvent: (event, data) => {
            if (event === 'start' && data?.userMessageId) {
              streamStarted = true;
              setChatMessages((prev) =>
                prev.map((m) => (m.id === tempId ? { ...m, id: data.userMessageId } : m))
              );
            } else if (event === 'delta' && data?.text) {
              streamStarted = true;
              accText += data.text;
              setStreamingText(accText);
            } else if (event === 'tool') {
              streamStarted = true;
              setStreamingTools((prev) => [...prev, data]);
            } else if (event === 'revision' && data) {
              setRevisions((prev) => [data, ...prev.filter((r) => r.id !== data.id)]);
              if (data.status === 'applied') {
                api.getCourse(activeCourse.id).then((d) => {
                  setActiveCourse(d.course);
                  setRevisions(d.revisions || []);
                  setCourses((prev) =>
                    prev.map((c) => (c.id === d.course.id ? summarizeCourseClient(d.course) : c))
                  );
                }).catch(() => {});
              }
            } else if (event === 'done' && data?.message) {
              setChatMessages((prev) => [...prev, data.message]);
              api.quota().then((q) => setQuota(q.quota || q)).catch(() => {});
            } else if (event === 'error') {
              notify(data?.error || 'Study Coach encountered an error.');
            }
          }
        }
      );
    } catch (err) {
      if (!streamStarted) {
        setChatMessages((prev) => prev.filter((m) => m.id !== tempId));
      }
      notify(err.message || 'Could not send message.');
    } finally {
      setStreaming(false);
      setStreamingText('');
      setStreamingTools([]);
    }
  };

  const handleRefreshRecap = async () => {
    if (!activeCourse) return;
    if (IS_DEV_DEMO) {
      notify('Connect GEMINI_API_KEY in a signed-in workspace to refresh recaps.');
      return;
    }
    setSaving(true);
    try {
      const res = await api.refreshRecap(activeCourse.id);
      setActiveCourse(res.course);
      setCourses((prev) =>
        prev.map((c) => (c.id === res.course.id ? summarizeCourseClient(res.course) : c))
      );
      setRevisions((prev) => [res.revision, ...prev]);
      api.quota().then((q) => setQuota(q.quota || q)).catch(() => {});
      notify('Living Recap refreshed.');
    } catch (err) {
      notify(err.message || 'Could not refresh Living Recap.');
    } finally {
      setSaving(false);
    }
  };

  const handleApplyRevision = async (revisionId) => {
    if (!activeCourse) return { ok: false };
    try {
      const res = await api.applyRevision(activeCourse.id, revisionId);
      setActiveCourse(res.course);
      setCourses((prev) =>
        prev.map((c) => (c.id === res.course.id ? summarizeCourseClient(res.course) : c))
      );
      setRevisions((prev) => prev.map((r) => (r.id === revisionId ? res.revision : r)));
      notify('Plan patch applied.');
      return { ok: true };
    } catch (err) {
      notify(err.message || 'Could not apply patch.');
      return { ok: false, status: err.status, error: err.message };
    }
  };

  const handleRejectRevision = async (revisionId) => {
    if (!activeCourse) return;
    try {
      const res = await api.rejectRevision(activeCourse.id, revisionId);
      setRevisions((prev) => prev.map((r) => (r.id === revisionId ? res.revision : r)));
      notify('Plan patch dismissed.');
    } catch (err) {
      notify(err.message || 'Could not reject patch.');
    }
  };

  const handleUndoRecap = async (revisionId) => {
    if (!activeCourse) return;
    try {
      const res = await api.undoRecapRevision(activeCourse.id, revisionId);
      setActiveCourse(res.course);
      setCourses((prev) =>
        prev.map((c) => (c.id === res.course.id ? summarizeCourseClient(res.course) : c))
      );
      setRevisions((prev) => [res.revision, ...prev]);
      notify('Previous recap restored.');
    } catch (err) {
      notify(err.message || 'Could not undo recap.');
    }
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

  const pendingRevisionsCount = revisions.filter((r) => r.status === 'pending_approval').length;
  const latestRecapRevision = revisions.find((r) => r.status === 'applied' && r.previousRecap) || null;
  const activeSessionEntry = activeCourse ? findActiveSessionEntry(activeCourse) : null;

  return (
    <AppShell
      user={user}
      course={activeCourse}
      coursesCount={courses.length}
      journalCount={journalEntries.length}
      activeView={activeView}
      pendingRevisionsCount={pendingRevisionsCount}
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
          aiConfigured={Boolean(runtimeStatus?.configured) && !IS_DEV_DEMO}
          errorMessage={libraryError}
          busy={saving}
          onSelectCourse={handleSelectCourse}
          onSeedKoala={handleSeedKoala}
          onCreateCourse={handleCreateCourse}
          onImportJson={handleImportJson}
          onGeneratePreview={handleGeneratePreview}
          onExportCourse={handleExportCourse}
          onDeleteCourse={handleDeleteCourse}
        />
      )}

      {activeView === 'plugins' && (
        <PluginsPanel runtimeStatus={runtimeStatus} quota={quota} />
      )}

      {activeView === 'invites' && user.tier === 'owner' && <InvitePanel onNotify={notify} />}

      {activeView === 'plan' && activeCourse && (
        <CourseHome
          course={activeCourse}
          journalEntries={journalEntries}
          latestRecapRevision={latestRecapRevision}
          onOpenSession={handleOpenSession}
          onOpenView={setActiveView}
          onOpenCoach={() => setCoachOpen(true)}
          onRefreshRecap={handleRefreshRecap}
          onUndoRecap={handleUndoRecap}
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

      <StudyCoachDrawer
        open={coachOpen}
        course={activeCourse}
        runtimeStatus={runtimeStatus}
        quota={quota}
        conversations={conversations}
        activeConversationId={activeConversationId}
        messages={chatMessages}
        revisions={revisions}
        streaming={streaming}
        streamingText={streamingText}
        streamingTools={streamingTools}
        activeSessionLabel={activeSessionEntry?.shortLabel || ''}
        demoMode={IS_DEV_DEMO}
        onClose={() => setCoachOpen(false)}
        onSelectConversation={handleSelectConversation}
        onCreateConversation={handleCreateConversation}
        onDeleteConversation={handleDeleteConversation}
        onSendMessage={handleSendMessage}
        onRefreshRecap={handleRefreshRecap}
        onApplyRevision={handleApplyRevision}
        onRejectRevision={handleRejectRevision}
        onUndoRecap={handleUndoRecap}
      />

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
