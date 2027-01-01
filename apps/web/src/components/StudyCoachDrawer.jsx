import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Bot,
  CheckCircle2,
  Plus,
  RotateCcw,
  Send,
  ShieldCheck,
  Sparkles,
  Trash2,
  Wrench,
  X
} from 'lucide-react';
import { Badge } from './ui/Badge.jsx';
import { Button } from './ui/Button.jsx';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle
} from './ui/Dialog.jsx';

const QUICK_PROMPTS = [
  'Give me 2 extra drills for my current session',
  'Explain what to focus on right now',
  'Adapt upcoming weeks from my journal notes'
];

function describePatchOp(op) {
  switch (op.op) {
    case 'add_drills':
      return `Add ${op.drills?.length || 0} drill(s) to ${op.sessionId}`;
    case 'add_resource':
      return `Add resource "${op.resource?.title || 'link'}" to ${op.sessionId}`;
    case 'insert_session':
      return `Insert session "${op.session?.title || 'Session'}" in ${op.moduleId}`;
    case 'update_upcoming_session':
      return `Update upcoming session ${op.sessionId}`;
    case 'reorder_upcoming_sessions':
      return `Reorder upcoming sessions in ${op.moduleId}`;
    case 'add_module':
      return `Add module "${op.module?.title || 'Module'}"`;
    case 'add_milestone':
      return `Add milestone "${op.milestone?.title || 'Milestone'}" to ${op.moduleId}`;
    case 'add_practice_target':
      return `Add practice target "${op.practiceTarget?.title || 'Target'}"`;
    case 'archive_upcoming_item':
      return `Archive upcoming ${op.itemType} (${op.itemId})`;
    case 'update_recap':
      return 'Update Living Recap ("Learned so far" & "Up next")';
    default:
      return op.op || 'Plan update';
  }
}

export function StudyCoachDrawer({
  open,
  course,
  runtimeStatus,
  quota,
  conversations = [],
  activeConversationId,
  messages = [],
  revisions = [],
  streaming,
  streamingText,
  streamingTools = [],
  activeSessionLabel,
  demoMode = false,
  onClose,
  onSelectConversation,
  onCreateConversation,
  onDeleteConversation,
  onSendMessage,
  onRefreshRecap,
  onApplyRevision,
  onRejectRevision,
  onUndoRecap
}) {
  const [input, setInput] = useState('');
  const [reviewRev, setReviewRev] = useState(null);
  const [conflictMessage, setConflictMessage] = useState('');
  const [actionBusy, setActionBusy] = useState(false);

  const pendingRevisions = useMemo(
    () => (revisions || []).filter((r) => r.status === 'pending_approval'),
    [revisions]
  );

  const revisionsById = useMemo(() => {
    const map = new Map();
    for (const r of revisions || []) map.set(r.id, r);
    return map;
  }, [revisions]);

  if (!open) return null;

  const configured = Boolean(runtimeStatus?.configured) && !demoMode;
  const isOwner = quota?.tier === 'owner';
  const tokenText = isOwner
    ? 'Unlimited tokens'
    : quota?.monthlyTokenLimit != null
      ? `${(quota.tokensUsedPeriod || 0).toLocaleString()} / ${quota.monthlyTokenLimit.toLocaleString()} tokens`
      : '';

  const handleSubmit = async (e) => {
    e.preventDefault();
    const text = input.trim();
    if (!text || streaming) return;
    setInput('');
    await onSendMessage?.(text);
  };

  const handleQuickPrompt = async (text) => {
    if (streaming) return;
    await onSendMessage?.(text);
  };

  const handleApply = async (rev) => {
    setActionBusy(true);
    setConflictMessage('');
    try {
      const res = await onApplyRevision?.(rev.id);
      if (res?.ok) {
        setReviewRev(null);
      } else {
        setConflictMessage(res?.error || 'Could not apply patch.');
      }
    } finally {
      setActionBusy(false);
    }
  };

  const handleReject = async (rev) => {
    setActionBusy(true);
    setConflictMessage('');
    try {
      await onRejectRevision?.(rev.id);
      setReviewRev(null);
    } finally {
      setActionBusy(false);
    }
  };

  const handleRegenerate = async (rev) => {
    setReviewRev(null);
    setConflictMessage('');
    await onSendMessage?.(
      `The previous proposal ("${rev.rationale}") became outdated because the course changed. Please inspect the latest course state and propose an updated non-destructive patch.`
    );
  };

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end"
      role="dialog"
      aria-modal="true"
      aria-label="Study Coach"
    >
      <div className="absolute inset-0 bg-slate-950/50" onClick={onClose} />
      <aside
        className="relative w-full sm:w-[460px] max-w-full h-full flex flex-col"
        style={{
          background: 'var(--surface)',
          borderLeft: '1px solid var(--border-strong)',
          boxShadow: 'var(--shadow-drawer)'
        }}
      >
        {/* Header */}
        <div
          className="px-5 py-4 border-b flex items-center justify-between gap-3"
          style={{ borderColor: 'var(--border)' }}
        >
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <h2 className="text-base font-bold truncate" style={{ color: 'var(--ink)' }}>
                Study Coach
              </h2>
              <Badge variant={configured ? 'done' : 'neutral'}>
                {demoMode ? 'Preview' : configured ? 'Live' : 'Offline'}
              </Badge>
            </div>
            <p className="text-xs mono mt-0.5 truncate" style={{ color: 'var(--ink-muted)' }}>
              {course ? `Plan v${course.version}` : 'No course'}
              {activeSessionLabel ? ` · ${activeSessionLabel}` : ''}
              {tokenText ? ` · ${tokenText}` : ''}
            </p>
          </div>
          <Button variant="secondary" size="icon" onClick={onClose} aria-label="Close Study Coach">
            <X size={17} strokeWidth={1.75} aria-hidden="true" />
          </Button>
        </div>

        {/* Thread Bar */}
        {course && !demoMode && (
          <div
            className="px-4 py-2.5 border-b flex items-center gap-2 overflow-x-auto"
            style={{ background: 'var(--surface-alt)', borderColor: 'var(--border)' }}
          >
            <Button
              variant="secondary"
              size="sm"
              onClick={onCreateConversation}
              disabled={streaming}
              className="shrink-0"
            >
              <Plus size={14} strokeWidth={2} aria-hidden="true" />
              <span>New</span>
            </Button>
            {conversations.map((conv) => {
              const active = conv.id === activeConversationId;
              return (
                <div key={conv.id} className="inline-flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    disabled={streaming}
                    onClick={() => onSelectConversation?.(conv.id)}
                    className="px-3 rounded-lg text-xs font-semibold border min-h-[44px] lg:min-h-[34px] max-w-[180px] truncate transition-colors disabled:opacity-50"
                    style={
                      active
                        ? { background: 'var(--primary)', borderColor: 'var(--primary)', color: 'var(--primary-ink)' }
                        : { background: 'var(--surface)', borderColor: 'var(--border)', color: 'var(--ink-soft)' }
                    }
                  >
                    {conv.title}
                  </button>
                  {active && (
                    <button
                      type="button"
                      disabled={streaming}
                      onClick={() => onDeleteConversation?.(conv.id)}
                      className="inline-flex items-center justify-center rounded-md min-h-[44px] min-w-[36px] lg:min-h-[34px] lg:min-w-[30px] hover:bg-[var(--target-bg)] disabled:opacity-50"
                      style={{ color: 'var(--ink-muted)' }}
                      aria-label="Delete conversation"
                      title="Delete thread"
                    >
                      <Trash2 size={13} strokeWidth={1.75} aria-hidden="true" />
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        )}

        {/* Pending Approval Banner */}
        {pendingRevisions.length > 0 && (
          <div
            className="px-4 py-3 border-b flex items-center justify-between gap-2"
            style={{ background: 'var(--active-bg)', borderColor: 'var(--active-border)' }}
          >
            <div className="flex items-center gap-2 text-xs font-semibold" style={{ color: 'var(--active)' }}>
              <AlertTriangle size={15} strokeWidth={1.75} aria-hidden="true" />
              <span>
                {pendingRevisions.length} pending plan {pendingRevisions.length === 1 ? 'patch' : 'patches'}
              </span>
            </div>
            <Button
              variant="secondary"
              size="sm"
              onClick={() => {
                setConflictMessage('');
                setReviewRev(pendingRevisions[0]);
              }}
            >
              Review
            </Button>
          </div>
        )}

        {/* Messages */}
        <div className="flex-1 overflow-y-auto p-4 flex flex-col gap-3.5">
          {!configured && (
            <div
              className="rounded-xl p-4 text-sm leading-relaxed border"
              style={{
                background: 'var(--surface-alt)',
                borderColor: 'var(--border)',
                color: 'var(--ink-soft)'
              }}
            >
              <div className="flex items-center gap-2 font-semibold mb-1" style={{ color: 'var(--ink)' }}>
                <Bot size={16} strokeWidth={1.75} aria-hidden="true" />
                <span>{demoMode ? 'Demo preview mode' : 'GEMINI_API_KEY not configured'}</span>
              </div>
              <p className="text-xs leading-relaxed" style={{ color: 'var(--ink-muted)' }}>
                {demoMode
                  ? 'Sign in with a real account and set GEMINI_API_KEY in .env to stream live Gemini coaching and plan patches.'
                  : 'Add GEMINI_API_KEY to your server .env file and restart the API to enable live Study Coach streaming, Living Recap refreshes, and Plan Architect generation.'}
              </p>
            </div>
          )}

          {messages.length === 0 && !streaming && configured && (
            <div className="py-6 text-center">
              <Sparkles size={22} strokeWidth={1.75} className="mx-auto mb-2" style={{ color: 'var(--up-dot)' }} aria-hidden="true" />
              <p className="text-sm font-semibold" style={{ color: 'var(--ink)' }}>
                Ask about your course or adapt upcoming sessions
              </p>
              <p className="text-xs mt-1 max-w-xs mx-auto" style={{ color: 'var(--ink-muted)' }}>
                Completed sessions, drills, milestones, artifacts, and journal notes remain immutable.
              </p>
            </div>
          )}

          {messages.map((msg) => {
            const isUser = msg.role === 'user';
            const linkedRev = msg.planRevisionId ? revisionsById.get(msg.planRevisionId) : null;
            return (
              <div key={msg.id} className={`flex flex-col gap-1.5 ${isUser ? 'items-end' : 'items-start'}`}>
                <div
                  className="rounded-xl px-3.5 py-2.5 text-sm leading-relaxed max-w-[92%] whitespace-pre-wrap"
                  style={
                    isUser
                      ? { background: 'var(--primary)', color: 'var(--primary-ink)' }
                      : {
                          background: 'var(--surface-alt)',
                          border: '1px solid var(--border)',
                          color: 'var(--ink)'
                        }
                  }
                >
                  {msg.content}
                </div>

                {msg.toolCalls?.length > 0 && (
                  <div className="flex flex-wrap gap-1.5">
                    {msg.toolCalls.map((tc, idx) => (
                      <Badge key={`${msg.id}-tc-${idx}`} variant="neutral" className="mono">
                        <Wrench size={11} strokeWidth={1.75} aria-hidden="true" />
                        {tc.name}
                      </Badge>
                    ))}
                  </div>
                )}

                {linkedRev && (
                  <div
                    className="w-full max-w-[92%] rounded-xl p-3 border flex flex-col gap-2"
                    style={{
                      background: linkedRev.status === 'applied' ? 'var(--done-bg)' : linkedRev.status === 'rejected' ? 'var(--surface-alt)' : 'var(--active-bg)',
                      borderColor: linkedRev.status === 'applied' ? 'var(--done-border)' : linkedRev.status === 'rejected' ? 'var(--border)' : 'var(--active-border)'
                    }}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold" style={{ color: 'var(--ink)' }}>
                        {linkedRev.rationale}
                      </span>
                      <Badge
                        variant={
                          linkedRev.status === 'applied'
                            ? 'done'
                            : linkedRev.status === 'rejected'
                              ? 'neutral'
                              : 'active'
                        }
                      >
                        {linkedRev.status === 'pending_approval' ? 'Needs review' : linkedRev.status}
                      </Badge>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      {linkedRev.status === 'pending_approval' && (
                        <Button
                          variant="primary"
                          size="sm"
                          onClick={() => {
                            setConflictMessage('');
                            setReviewRev(linkedRev);
                          }}
                        >
                          Review &amp; Apply
                        </Button>
                      )}
                      {linkedRev.status === 'applied' && linkedRev.previousRecap && (
                        <Button
                          variant="secondary"
                          size="sm"
                          onClick={() => onUndoRecap?.(linkedRev.id)}
                        >
                          <RotateCcw size={13} strokeWidth={1.75} aria-hidden="true" />
                          Undo recap
                        </Button>
                      )}
                    </div>
                  </div>
                )}
              </div>
            );
          })}

          {streaming && (
            <div className="flex flex-col items-start gap-1.5">
              {streamingTools.length > 0 && (
                <div className="flex flex-wrap gap-1.5">
                  {streamingTools.map((tc, idx) => (
                    <Badge key={`stream-tc-${idx}`} variant="upcoming" className="mono">
                      <Wrench size={11} strokeWidth={1.75} aria-hidden="true" />
                      {tc.name}
                    </Badge>
                  ))}
                </div>
              )}
              <div
                className="rounded-xl px-3.5 py-2.5 text-sm leading-relaxed max-w-[92%] whitespace-pre-wrap"
                style={{
                  background: 'var(--surface-alt)',
                  border: '1px solid var(--border)',
                  color: 'var(--ink)'
                }}
              >
                {streamingText || 'Thinking...'}
              </div>
            </div>
          )}
        </div>

        {/* Quick Actions */}
        {course && configured && (
          <div
            className="px-4 py-2.5 border-t flex flex-wrap gap-1.5"
            style={{ background: 'var(--surface-alt)', borderColor: 'var(--border)' }}
          >
            {QUICK_PROMPTS.map((q) => (
              <button
                key={q}
                type="button"
                disabled={streaming}
                onClick={() => handleQuickPrompt(q)}
                className="px-2.5 py-1.5 rounded-lg text-xs font-semibold border min-h-[36px] transition-colors disabled:opacity-50"
                style={{
                  background: 'var(--surface)',
                  borderColor: 'var(--border-strong)',
                  color: 'var(--ink-soft)'
                }}
              >
                {q}
              </button>
            ))}
            <button
              type="button"
              disabled={streaming}
              onClick={onRefreshRecap}
              className="px-2.5 py-1.5 rounded-lg text-xs font-semibold border min-h-[36px] transition-colors disabled:opacity-50"
              style={{
                background: 'var(--surface)',
                borderColor: 'var(--border-strong)',
                color: 'var(--up)'
              }}
            >
              Refresh Living Recap
            </button>
          </div>
        )}

        {/* Composer */}
        <form
          onSubmit={handleSubmit}
          className="p-3.5 border-t flex items-center gap-2 pb-[calc(0.875rem+env(safe-area-inset-bottom))]"
          style={{ borderColor: 'var(--border)' }}
        >
          <input
            className="field text-sm"
            placeholder={configured ? 'Ask about this session or adapt upcoming weeks...' : 'Configure GEMINI_API_KEY to chat'}
            disabled={!configured || !course || streaming}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            aria-label="Message Study Coach"
          />
          <Button
            type="submit"
            variant="primary"
            size="icon"
            disabled={!configured || !course || streaming || !input.trim()}
            aria-label="Send message"
          >
            <Send size={16} strokeWidth={1.75} aria-hidden="true" />
          </Button>
        </form>
      </aside>

      {/* Non-Destructive Patch Review Modal (Radix Dialog) */}
      <Dialog
        open={Boolean(reviewRev)}
        onOpenChange={(isOpen) => {
          if (!isOpen) {
            setReviewRev(null);
            setConflictMessage('');
          }
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Review proposed plan update</DialogTitle>
            <DialogDescription>
              {reviewRev?.rationale} (targets plan v{reviewRev?.baseVersion})
            </DialogDescription>
          </DialogHeader>

          {conflictMessage && (
            <div className="pill-target rounded-lg px-3.5 py-2.5 text-sm font-medium mt-3" role="alert">
              {conflictMessage}
            </div>
          )}

          <ul className="mt-4 flex flex-col gap-2 text-sm">
            {(reviewRev?.patchOps || []).map((op, idx) => (
              <li
                key={idx}
                className="rounded-lg px-3 py-2 border"
                style={{
                  background: 'var(--surface-alt)',
                  borderColor: 'var(--border)',
                  color: 'var(--ink)'
                }}
              >
                <span className="mono text-xs font-semibold mr-2" style={{ color: 'var(--up)' }}>
                  {op.op}
                </span>
                <span>{describePatchOp(op)}</span>
              </li>
            ))}
          </ul>

          <div
            className="mt-4 rounded-lg p-3 border flex items-start gap-2 text-xs leading-relaxed"
            style={{
              background: 'var(--done-bg)',
              borderColor: 'var(--done-border)',
              color: 'var(--ink-soft)'
            }}
          >
            <ShieldCheck size={16} strokeWidth={1.75} className="shrink-0 mt-0.5" style={{ color: 'var(--done)' }} aria-hidden="true" />
            <span>
              Completed sessions, drills, milestones, proof artifacts, and journal entries remain untouched.
            </span>
          </div>

          <DialogFooter>
            {conflictMessage ? (
              <Button variant="primary" onClick={() => handleRegenerate(reviewRev)}>
                Regenerate patch
              </Button>
            ) : (
              <>
                <Button variant="danger" disabled={actionBusy} onClick={() => handleReject(reviewRev)}>
                  Reject
                </Button>
                <Button variant="primary" disabled={actionBusy} onClick={() => handleApply(reviewRev)}>
                  <CheckCircle2 size={15} strokeWidth={1.75} aria-hidden="true" />
                  Apply patch
                </Button>
              </>
            )}
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
