import { MessageSquare, ShieldCheck, Sparkles, X } from 'lucide-react';

const PLANNED_ACTIONS = [
  'Suggest extra drills tailored to your active session',
  'Refresh Living Recaps after completed sessions and journal notes',
  'Propose non-destructive plan patches for upcoming weeks with diff review',
  'Keep multiple saved conversation threads per course'
];

export function CoachPreviewDrawer({ open, course, onClose }) {
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex justify-end" role="dialog" aria-modal="true" aria-label="Study Coach preview">
      <div className="absolute inset-0 bg-slate-950/45" onClick={onClose} />
      <aside
        className="relative w-full sm:w-[440px] max-w-full h-full flex flex-col"
        style={{
          background: 'var(--surface)',
          borderLeft: '1px solid var(--border-strong)',
          boxShadow: 'var(--shadow-drawer)'
        }}
      >
        <div
          className="px-5 py-4 border-b flex items-center justify-between gap-3"
          style={{ borderColor: 'var(--border)' }}
        >
          <div>
            <h2 className="text-[16px] font-bold" style={{ color: 'var(--ink)' }}>
              Study Coach · Gemini
            </h2>
            <p className="text-xs mono mt-0.5" style={{ color: 'var(--ink-muted)' }}>
              Milestone 3 preview{course ? ` · Plan v${course.version}` : ''}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-10 h-10 rounded-lg border flex items-center justify-center"
            style={{ background: 'var(--surface)', borderColor: 'var(--border)', color: 'var(--ink)' }}
            aria-label="Close Study Coach"
          >
            <X size={18} strokeWidth={1.75} aria-hidden="true" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-5 flex flex-col gap-5">
          <div
            className="rounded-xl p-4"
            style={{ background: 'var(--surface-alt)', border: '1px solid var(--border)' }}
          >
            <div className="flex items-center gap-2 text-sm font-semibold mb-1.5" style={{ color: 'var(--ink)' }}>
              <MessageSquare size={16} strokeWidth={1.75} style={{ color: 'var(--active-dot)' }} aria-hidden="true" />
              <span>AI streaming connects in Milestone 3</span>
            </div>
            <p className="text-[13.5px] leading-relaxed" style={{ color: 'var(--ink-soft)' }}>
              Your course structure, session wrap-ups, journal entries, and proof artifacts are already saved in the database so the Gemini Study Coach can read them directly once enabled.
            </p>
          </div>

          <div>
            <h3 className="text-sm font-bold mb-3" style={{ color: 'var(--ink)' }}>
              Planned coach capabilities
            </h3>
            <ul className="flex flex-col gap-2.5">
              {PLANNED_ACTIONS.map((item) => (
                <li
                  key={item}
                  className="flex items-start gap-2.5 text-[13.5px] leading-snug"
                  style={{ color: 'var(--ink-soft)' }}
                >
                  <Sparkles size={15} strokeWidth={1.75} className="mt-0.5 shrink-0" style={{ color: 'var(--up-dot)' }} aria-hidden="true" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>

          <div
            className="rounded-xl p-4 flex items-start gap-2.5"
            style={{ background: 'var(--done-bg)', border: '1px solid var(--done-border)' }}
          >
            <ShieldCheck size={17} strokeWidth={1.75} className="mt-0.5 shrink-0" style={{ color: 'var(--done)' }} aria-hidden="true" />
            <p className="text-xs leading-relaxed" style={{ color: 'var(--ink-soft)' }}>
              Completed sessions, drills, milestones, artifacts, and journal notes remain immutable whenever Study Coach proposes a plan adjustment.
            </p>
          </div>
        </div>

        <div className="p-4 border-t" style={{ borderColor: 'var(--border)' }}>
          <button type="button" onClick={onClose} className="btn-secondary w-full min-h-[44px] text-sm">
            Back to workspace
          </button>
        </div>
      </aside>
    </div>
  );
}
