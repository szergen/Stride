import {
  BookOpen,
  Cpu,
  FolderKanban,
  KeyRound,
  Link2,
  LogOut,
  MessageSquare,
  Moon,
  Play,
  Puzzle,
  Route,
  Sun
} from 'lucide-react';
import { collectReferences, deriveCourseStats, findActiveSessionEntry } from '../lib/route-helpers.js';

export function AppShell({
  user,
  course,
  coursesCount,
  journalCount,
  activeView,
  pendingRevisionsCount = 0,
  onNavigate,
  onOpenCatalog,
  onOpenCoach,
  onLogout,
  theme,
  onToggleTheme,
  demoMode = false,
  children
}) {
  const isOwner = user?.tier === 'owner';
  const stats = course ? deriveCourseStats(course) : null;
  const activeEntry = course ? findActiveSessionEntry(course) : null;
  const refsCount = course ? collectReferences(course, 'sofar').length : 0;

  const primaryNav = [
    { id: 'plan', label: 'Route & Plan', short: 'Plan', Icon: Route, count: activeEntry?.wkLabel || '' },
    {
      id: 'session',
      label: 'Session Mode',
      short: 'Session',
      Icon: Play,
      count: activeEntry ? activeEntry.session.label.replace(/^Day\s+/i, 'D') : ''
    },
    { id: 'references', label: 'References', short: 'Refs', Icon: Link2, count: course ? String(refsCount) : '' },
    { id: 'journal', label: 'Journal & Proof', short: 'Journal', Icon: BookOpen, count: course ? String(journalCount) : '' }
  ];

  const mobileTabs = [
    ...primaryNav,
    { id: 'coach', label: 'Coach', short: 'Coach', Icon: MessageSquare, action: onOpenCoach }
  ];

  const shortTitle = (title) => {
    if (!title) return 'Stride';
    const match = title.match(/[–-]\s*(.+)$/);
    return match ? match[1].trim() : title;
  };

  return (
    <div className="min-h-screen flex w-full">
      {/* Desktop Midnight-Enamel Rail */}
      <aside
        className="hidden lg:flex w-[236px] shrink-0 flex-col justify-between px-3.5 py-5 sticky top-0 h-screen border-r"
        style={{
          background: 'var(--rail-bg)',
          color: 'var(--rail-ink)',
          borderColor: 'var(--rail-border)'
        }}
      >
        <div className="flex flex-col">
          <div className="flex items-center gap-2.5 text-[19px] font-bold tracking-tight px-2.5 mb-5">
            <span
              className="w-[26px] h-[26px] rounded-full flex items-center justify-center shrink-0"
              style={{ border: '3px solid #F59E0B' }}
            >
              <span className="w-2 h-2 rounded-full bg-slate-50" />
            </span>
            <span>Stride</span>
          </div>

          <div
            className="text-[11px] font-semibold uppercase tracking-[0.08em] px-2.5 pt-3 pb-1.5"
            style={{ color: 'var(--rail-muted)' }}
          >
            Course Line
          </div>
          {primaryNav.map(({ id, label, Icon, count }) => {
            const active = activeView === id;
            const disabled = !course;
            return (
              <button
                key={id}
                type="button"
                disabled={disabled}
                aria-current={active ? 'page' : undefined}
                onClick={() => onNavigate(id)}
                className="w-full flex items-center justify-between gap-2 px-3 py-2.5 rounded-lg text-sm text-left mb-0.5 min-h-[40px] transition-colors disabled:opacity-45 disabled:cursor-not-allowed"
                style={{
                  background: active ? 'var(--rail-active)' : 'transparent',
                  fontWeight: active ? 600 : 500,
                  color: 'var(--rail-ink)'
                }}
              >
                <span className="flex items-center gap-2.5">
                  <Icon size={17} strokeWidth={1.75} aria-hidden="true" />
                  <span>{label}</span>
                </span>
                {count && (
                  <span className="mono text-[11px]" style={{ color: 'var(--rail-muted)' }}>
                    {count}
                  </span>
                )}
              </button>
            );
          })}

          <div
            className="text-[11px] font-semibold uppercase tracking-[0.08em] px-2.5 pt-5 pb-1.5"
            style={{ color: 'var(--rail-muted)' }}
          >
            Workspace
          </div>
          <button
            type="button"
            onClick={onOpenCoach}
            className="w-full flex items-center justify-between gap-2 px-3 py-2.5 rounded-lg text-sm font-medium text-left mb-0.5 min-h-[40px] transition-colors"
            style={{ color: 'var(--rail-ink)' }}
          >
            <span className="flex items-center gap-2.5">
              <MessageSquare size={17} strokeWidth={1.75} aria-hidden="true" />
              <span>Study Coach</span>
            </span>
            {pendingRevisionsCount > 0 && (
              <span className="w-2 h-2 rounded-full bg-amber-400" aria-label={`${pendingRevisionsCount} pending patches`} />
            )}
          </button>

          <button
            type="button"
            onClick={() => onNavigate('courses')}
            className="w-full flex items-center justify-between gap-2 px-3 py-2.5 rounded-lg text-sm text-left mb-0.5 min-h-[40px] transition-colors"
            style={{
              background: activeView === 'courses' ? 'var(--rail-active)' : 'transparent',
              fontWeight: activeView === 'courses' ? 600 : 500,
              color: 'var(--rail-ink)'
            }}
          >
            <span className="flex items-center gap-2.5">
              <FolderKanban size={17} strokeWidth={1.75} aria-hidden="true" />
              <span>All Courses</span>
            </span>
            <span className="mono text-[11px]" style={{ color: 'var(--rail-muted)' }}>
              {coursesCount}
            </span>
          </button>

          {onOpenCatalog && (
            <button
              type="button"
              onClick={onOpenCatalog}
              className="w-full flex items-center justify-between gap-2 px-3 py-2.5 rounded-lg text-sm font-medium text-left mb-0.5 min-h-[40px] transition-colors"
              style={{ color: 'var(--rail-ink)' }}
            >
              <span className="flex items-center gap-2.5">
                <Puzzle size={17} strokeWidth={1.75} aria-hidden="true" />
                <span>Widget Catalog</span>
              </span>
            </button>
          )}

          {!demoMode && (
            <button
              type="button"
              onClick={() => onNavigate('plugins')}
              className="w-full flex items-center justify-between gap-2 px-3 py-2.5 rounded-lg text-sm text-left mb-0.5 min-h-[40px] transition-colors"
              style={{
                background: activeView === 'plugins' ? 'var(--rail-active)' : 'transparent',
                fontWeight: activeView === 'plugins' ? 600 : 500,
                color: 'var(--rail-ink)'
              }}
            >
              <span className="flex items-center gap-2.5">
                <Cpu size={17} strokeWidth={1.75} aria-hidden="true" />
                <span>Plugins &amp; AI</span>
              </span>
            </button>
          )}

          {isOwner && !demoMode && (
            <button
              type="button"
              onClick={() => onNavigate('invites')}
              className="w-full flex items-center justify-between gap-2 px-3 py-2.5 rounded-lg text-sm text-left mb-0.5 min-h-[40px] transition-colors"
              style={{
                background: activeView === 'invites' ? 'var(--rail-active)' : 'transparent',
                fontWeight: activeView === 'invites' ? 600 : 500,
                color: 'var(--rail-ink)'
              }}
            >
              <span className="flex items-center gap-2.5">
                <KeyRound size={17} strokeWidth={1.75} aria-hidden="true" />
                <span>Invites</span>
              </span>
            </button>
          )}
        </div>

        <div className="pt-3.5 border-t flex flex-col gap-2.5" style={{ borderColor: 'var(--rail-border)' }}>
          <button
            type="button"
            onClick={onOpenCoach}
            className="w-full rounded-[10px] p-3 text-left transition-colors"
            style={{
              background: 'var(--rail-surface)',
              border: '1px solid var(--rail-border)',
              color: 'var(--rail-ink)'
            }}
          >
            <div className="text-[13px] font-semibold mb-0.5">Study Coach · Gemini</div>
            <div className="text-xs leading-snug" style={{ color: 'var(--rail-muted)' }}>
              {demoMode
                ? 'Preview workspace (sample course)'
                : pendingRevisionsCount > 0
                  ? `${pendingRevisionsCount} pending plan ${pendingRevisionsCount === 1 ? 'patch' : 'patches'}`
                  : 'Ask questions or adapt upcoming stops'}
            </div>
          </button>

          <div className="flex items-center justify-between px-1.5 text-xs" style={{ color: 'var(--rail-muted)' }}>
            <span className="mono truncate">
              {user?.tier === 'owner' ? 'Owner' : 'Free'}
              {course ? ` · v${course.version}` : ''}
            </span>
            {!demoMode && (
              <button
                type="button"
                onClick={onLogout}
                className="inline-flex items-center gap-1 hover:text-white transition-colors min-h-[32px]"
                title="Sign out"
              >
                <LogOut size={13} strokeWidth={1.75} aria-hidden="true" />
                <span>Sign out</span>
              </button>
            )}
          </div>
        </div>
      </aside>

      {/* Main Workspace */}
      <div className="flex-1 min-w-0 flex flex-col">
        <header
          className="sticky top-0 z-20 flex items-center justify-between px-3.5 sm:px-5 lg:px-7 gap-3 border-b pt-[env(safe-area-inset-top)] min-h-[calc(3.5rem+env(safe-area-inset-top))] sm:min-h-[62px] bg-[var(--rail-bg)] text-[var(--rail-ink)] border-[var(--rail-border)] sm:bg-[var(--surface)] sm:text-[var(--ink)] sm:border-[var(--border)]"
        >
          <div className="flex sm:hidden items-center justify-between w-full gap-2 py-1.5">
            <div className="flex items-center gap-2 min-w-0">
              <button
                type="button"
                onClick={() => onNavigate('courses')}
                className="w-11 h-11 rounded-lg flex items-center justify-center shrink-0"
                style={{ background: 'var(--rail-surface)', border: '1px solid var(--rail-border)', color: 'var(--rail-ink)' }}
                aria-label="All courses"
              >
                <FolderKanban size={17} strokeWidth={1.75} aria-hidden="true" />
              </button>
              <span className="text-[15px] font-bold truncate">
                {activeView === 'courses'
                  ? 'All Courses'
                  : activeView === 'invites'
                    ? 'Invite Codes'
                    : shortTitle(course?.title)}
              </span>
            </div>
            <div className="flex items-center gap-1.5 shrink-0">
              {isOwner && !demoMode && (
                <button
                  type="button"
                  onClick={() => onNavigate('invites')}
                  className="w-11 h-11 rounded-lg flex items-center justify-center shrink-0"
                  style={{ background: 'var(--rail-surface)', border: '1px solid var(--rail-border)', color: 'var(--rail-ink)' }}
                  aria-label="Invite codes"
                >
                  <KeyRound size={17} strokeWidth={1.75} aria-hidden="true" />
                </button>
              )}
              <button
                type="button"
                onClick={onToggleTheme}
                className="w-11 h-11 rounded-lg flex items-center justify-center shrink-0"
                style={{ background: 'var(--rail-surface)', border: '1px solid var(--rail-border)', color: 'var(--rail-ink)' }}
                aria-label="Toggle light or dark mode"
              >
                {theme === 'dark' ? <Sun size={17} strokeWidth={1.75} aria-hidden="true" /> : <Moon size={17} strokeWidth={1.75} aria-hidden="true" />}
              </button>
              {!demoMode && (
                <button
                  type="button"
                  onClick={onLogout}
                  className="w-11 h-11 rounded-lg flex items-center justify-center shrink-0"
                  style={{ background: 'var(--rail-surface)', border: '1px solid var(--rail-border)', color: 'var(--rail-ink)' }}
                  aria-label="Sign out"
                >
                  <LogOut size={17} strokeWidth={1.75} aria-hidden="true" />
                </button>
              )}
            </div>
          </div>

          <div className="hidden sm:flex items-center gap-3 min-w-0">
            <div className="min-w-0">
              <div className="text-[16px] font-bold truncate" style={{ color: 'var(--ink)' }}>
                {activeView === 'courses'
                  ? 'All Courses'
                  : activeView === 'invites'
                    ? 'Invite Codes'
                    : activeView === 'plugins'
                      ? 'Plugins & AI Runtime'
                      : course?.title || 'Stride Workspace'}
              </div>
              {course && !['courses', 'invites', 'plugins'].includes(activeView) && stats && (
                <div className="text-[12.5px] mono truncate" style={{ color: 'var(--ink-muted)' }}>
                  {stats.totalModules} {stats.totalModules === 1 ? 'Module' : 'Modules'} · {stats.totalSessions} Sessions ·{' '}
                  {stats.progressPct}% complete · Plan v{course.version}
                </div>
              )}
            </div>
          </div>

          <div className="hidden sm:flex items-center gap-2.5 shrink-0">
            {pendingRevisionsCount > 0 && (
              <button
                type="button"
                onClick={onOpenCoach}
                className="pill-active inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold min-h-[36px]"
              >
                <span className="w-2 h-2 rounded-full bg-amber-500" aria-hidden="true" />
                <span>Review Coach patch</span>
              </button>
            )}
            <button
              type="button"
              onClick={onToggleTheme}
              className="w-10 h-10 rounded-lg border flex items-center justify-center transition-colors"
              style={{ background: 'var(--surface)', borderColor: 'var(--border)', color: 'var(--ink)' }}
              title="Toggle light or dark mode"
              aria-label="Toggle light or dark mode"
            >
              {theme === 'dark' ? <Sun size={17} strokeWidth={1.75} aria-hidden="true" /> : <Moon size={17} strokeWidth={1.75} aria-hidden="true" />}
            </button>
            <button
              type="button"
              onClick={onOpenCoach}
              className="btn-secondary inline-flex items-center gap-1.5 px-3.5 text-[13.5px] min-h-[40px]"
            >
              <MessageSquare size={15} strokeWidth={1.75} aria-hidden="true" />
              <span>Coach</span>
            </button>
            {!demoMode && (
              <button
                type="button"
                onClick={onLogout}
                className="lg:hidden btn-ghost inline-flex items-center justify-center w-11 h-11 rounded-lg border"
                style={{ borderColor: 'var(--border)', color: 'var(--ink)' }}
                aria-label="Sign out"
                title="Sign out"
              >
                <LogOut size={16} strokeWidth={1.75} aria-hidden="true" />
              </button>
            )}
          </div>
        </header>

        {/* Tablet Horizontal Tabs */}
        <nav
          className="hidden sm:flex lg:hidden border-b px-5 gap-1 overflow-x-auto"
          style={{ background: 'var(--surface)', borderColor: 'var(--border)' }}
          aria-label="Course navigation"
        >
          {primaryNav.map(({ id, label }) => {
            const active = activeView === id;
            return (
              <button
                key={id}
                type="button"
                disabled={!course}
                aria-current={active ? 'page' : undefined}
                onClick={() => onNavigate(id)}
                className="px-3.5 py-3 text-[13.5px] font-semibold whitespace-nowrap min-h-[44px] border-b-2 transition-colors disabled:opacity-45"
                style={{
                  color: active ? 'var(--ink)' : 'var(--ink-muted)',
                  borderBottomColor: active ? 'var(--active-dot)' : 'transparent'
                }}
              >
                {label}
              </button>
            );
          })}
          <button
            type="button"
            onClick={() => onNavigate('courses')}
            className="px-3.5 py-3 text-[13.5px] font-semibold whitespace-nowrap min-h-[44px] border-b-2 transition-colors"
            style={{
              color: activeView === 'courses' ? 'var(--ink)' : 'var(--ink-muted)',
              borderBottomColor: activeView === 'courses' ? 'var(--active-dot)' : 'transparent'
            }}
          >
            Courses
          </button>
          {onOpenCatalog && (
            <button
              type="button"
              onClick={onOpenCatalog}
              className="px-3.5 py-3 text-[13.5px] font-semibold whitespace-nowrap min-h-[44px] border-b-2 transition-colors"
              style={{ color: 'var(--ink-muted)', borderBottomColor: 'transparent' }}
            >
              Widgets
            </button>
          )}
          {!demoMode && (
            <button
              type="button"
              onClick={() => onNavigate('plugins')}
              className="px-3.5 py-3 text-[13.5px] font-semibold whitespace-nowrap min-h-[44px] border-b-2 transition-colors"
              style={{
                color: activeView === 'plugins' ? 'var(--ink)' : 'var(--ink-muted)',
                borderBottomColor: activeView === 'plugins' ? 'var(--active-dot)' : 'transparent'
              }}
            >
              Plugins
            </button>
          )}

          {isOwner && !demoMode && (
            <button
              type="button"
              onClick={() => onNavigate('invites')}
              className="px-3.5 py-3 text-[13.5px] font-semibold whitespace-nowrap min-h-[44px] border-b-2 transition-colors"
              style={{
                color: activeView === 'invites' ? 'var(--ink)' : 'var(--ink-muted)',
                borderBottomColor: activeView === 'invites' ? 'var(--active-dot)' : 'transparent'
              }}
            >
              Invites
            </button>
          )}
        </nav>

        <main className="flex-1 w-full max-w-[1220px] px-3.5 sm:px-5 lg:px-7 pt-4 sm:pt-6 pb-24 sm:pb-10 flex flex-col gap-4 sm:gap-5">
          {children}
        </main>
      </div>

      {/* Mobile Bottom 5-Tab Navigation */}
      <nav
        className="grid sm:hidden grid-cols-5 fixed bottom-0 left-0 right-0 h-[calc(4rem+env(safe-area-inset-bottom))] pb-[env(safe-area-inset-bottom)] z-30 border-t"
        style={{
          background: 'var(--rail-bg)',
          borderColor: 'var(--rail-border)'
        }}
        aria-label="Primary navigation"
      >
        {mobileTabs.map(({ id, short, Icon, action }) => {
          const active = activeView === id;
          const disabled = !course && id !== 'coach';
          return (
            <button
              key={id}
              type="button"
              disabled={disabled}
              aria-current={active ? 'page' : undefined}
              onClick={action ? action : () => onNavigate(id)}
              className="relative flex flex-col items-center justify-center gap-0.5 text-[11px] font-semibold min-h-[44px] disabled:opacity-40"
              style={{ color: active ? '#FFFFFF' : 'var(--rail-muted)' }}
            >
              {active && (
                <span
                  className="absolute top-0 left-[18%] right-[18%] h-[3px] rounded-b"
                  style={{ background: '#F59E0B' }}
                />
              )}
              <Icon size={18} strokeWidth={1.75} aria-hidden="true" />
              <span>{short}</span>
            </button>
          );
        })}
      </nav>
    </div>
  );
}
