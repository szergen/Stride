import { useMemo, useState } from 'react';
import { CheckCircle2, ExternalLink, Paperclip, Pencil, Plus, Trash2 } from 'lucide-react';
import { flattenSessions, formatShortDate, safeExternalUrl } from '../lib/route-helpers.js';

const TAG_OPTIONS = ['all', 'mix-note', 'reflection', 'blocker', 'idea'];

export function JournalProofView({
  course,
  journalEntries = [],
  busy,
  onCreateJournal,
  onUpdateJournal,
  onDeleteJournal,
  onAddArtifact,
  onRemoveArtifact
}) {
  const [mobileTab, setMobileTab] = useState('journal');

  // Journal state
  const [tagFilter, setTagFilter] = useState('all');
  const [composerOpen, setComposerOpen] = useState(false);
  const [editingEntryId, setEditingEntryId] = useState(null);
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [tag, setTag] = useState('mix-note');

  // Proof Shelf state
  const [openTargetId, setOpenTargetId] = useState(null);
  const [artTitle, setArtTitle] = useState('');
  const [artUrl, setArtUrl] = useState('');
  const [artNote, setArtNote] = useState('');

  const sessionMap = useMemo(() => {
    const map = new Map();
    for (const entry of flattenSessions(course)) {
      map.set(entry.session.id, entry.shortLabel);
    }
    return map;
  }, [course]);

  const filteredEntries = useMemo(() => {
    if (tagFilter === 'all') return journalEntries;
    return journalEntries.filter((e) => (e.tags || []).includes(tagFilter));
  }, [journalEntries, tagFilter]);

  const targets = useMemo(() => {
    const list = [];
    for (const t of course.overarchingTargets || []) {
      list.push({ ...t, contextLabel: 'Course goal' });
    }
    for (const mod of course.modules || []) {
      for (const t of mod.practiceTargets || []) {
        list.push({ ...t, contextLabel: `Week ${mod.order}` });
      }
    }
    return list;
  }, [course]);

  const shippedCount = targets.filter((t) => t.completed).length;

  const resetJournalForm = () => {
    setTitle('');
    setBody('');
    setTag('mix-note');
    setEditingEntryId(null);
    setComposerOpen(false);
  };

  const handleEditEntry = (entry) => {
    setEditingEntryId(entry.id);
    setTitle(entry.title || '');
    setBody(entry.body || '');
    setTag(entry.tags?.[0] || 'reflection');
    setComposerOpen(true);
  };

  const handleSubmitJournal = async (e) => {
    e.preventDefault();
    if (!body.trim()) return;
    const ok = editingEntryId
      ? await onUpdateJournal(editingEntryId, {
          title: title.trim() || undefined,
          body: body.trim(),
          tags: [tag]
        })
      : await onCreateJournal({
          title: title.trim() || undefined,
          body: body.trim(),
          tags: [tag]
        });
    if (ok !== false) resetJournalForm();
  };

  const handleSubmitArtifact = async (e, targetId) => {
    e.preventDefault();
    if (!artTitle.trim()) return;
    const ok = await onAddArtifact(targetId, {
      title: artTitle.trim(),
      url: artUrl.trim() || undefined,
      note: artNote.trim() || undefined
    });
    if (ok !== false) {
      setArtTitle('');
      setArtUrl('');
      setArtNote('');
      setOpenTargetId(null);
    }
  };

  return (
    <div className="flex flex-col gap-4">
      {/* Mobile Segmented Switch */}
      <div
        className="flex sm:hidden p-1 rounded-lg"
        style={{ background: 'var(--surface-alt)', border: '1px solid var(--border)' }}
        role="group"
        aria-label="Journal or Proof Shelf"
      >
        <button
          type="button"
          onClick={() => setMobileTab('journal')}
          className={`flex-1 py-2 rounded-md text-sm font-semibold min-h-[42px] ${mobileTab === 'journal' ? 'btn-primary' : ''}`}
          style={mobileTab !== 'journal' ? { color: 'var(--ink-soft)' } : undefined}
        >
          Journal ({journalEntries.length})
        </button>
        <button
          type="button"
          onClick={() => setMobileTab('proof')}
          className={`flex-1 py-2 rounded-md text-sm font-semibold min-h-[42px] ${mobileTab === 'proof' ? 'btn-primary' : ''}`}
          style={mobileTab !== 'proof' ? { color: 'var(--ink-soft)' } : undefined}
        >
          Proof Shelf ({shippedCount}/{targets.length})
        </button>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-[1.15fr_1fr] gap-4 sm:gap-5 items-start">
        {/* Learning Journal */}
        <div className={`panel p-5 ${mobileTab !== 'journal' ? 'hidden sm:block' : ''}`}>
          <div className="flex flex-wrap items-start justify-between gap-3 mb-4">
            <div>
              <h1 className="text-[17px] font-bold" style={{ color: 'var(--ink)' }}>
                Learning Journal
              </h1>
              <p className="text-[12.5px] mt-0.5" style={{ color: 'var(--ink-muted)' }}>
                Session notes, mix tweaks, and questions saved with your course
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                if (composerOpen && !editingEntryId) {
                  resetJournalForm();
                } else {
                  setEditingEntryId(null);
                  setTitle('');
                  setBody('');
                  setTag('mix-note');
                  setComposerOpen(true);
                }
              }}
              className="btn-primary inline-flex items-center gap-1.5 px-3.5 text-xs min-h-[44px] lg:min-h-[38px]"
            >
              <Plus size={14} strokeWidth={2} aria-hidden="true" />
              <span>Add note</span>
            </button>
          </div>

          {composerOpen && (
            <form
              onSubmit={handleSubmitJournal}
              className="mb-4 pb-4 border-b flex flex-col gap-3"
              style={{ borderColor: 'var(--border)' }}
            >
              <input
                className="field text-sm"
                placeholder="Short title (optional, e.g., Kick EQ on headphones)"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
              />
              <textarea
                required
                className="field min-h-[88px] text-sm"
                placeholder="What clicked, what sounded muddy, or what to test next session?"
                value={body}
                onChange={(e) => setBody(e.target.value)}
              />
              <div className="flex flex-wrap items-center gap-2">
                <select
                  value={tag}
                  onChange={(e) => setTag(e.target.value)}
                  aria-label="Note tag"
                  className="field w-auto min-w-[140px]"
                >
                  <option value="mix-note">mix-note</option>
                  <option value="reflection">reflection</option>
                  <option value="blocker">blocker</option>
                  <option value="idea">idea</option>
                </select>
                <button type="submit" disabled={busy} className="btn-primary px-4 text-xs min-h-[44px]">
                  {editingEntryId ? 'Update note' : 'Save note'}
                </button>
                <button type="button" onClick={resetJournalForm} className="btn-secondary px-4 text-xs min-h-[44px]">
                  Cancel
                </button>
              </div>
            </form>
          )}

          <div className="flex flex-wrap gap-1.5 mb-4">
            {TAG_OPTIONS.map((t) => {
              const active = tagFilter === t;
              return (
                <button
                  key={t}
                  type="button"
                  onClick={() => setTagFilter(t)}
                  className="px-3 py-1 rounded-full text-xs font-semibold border min-h-[44px] lg:min-h-[34px] transition-colors"
                  style={
                    active
                      ? { background: 'var(--primary)', borderColor: 'var(--primary)', color: 'var(--primary-ink)' }
                      : { background: 'var(--surface-alt)', borderColor: 'var(--border)', color: 'var(--ink-soft)' }
                  }
                >
                  {t}
                </button>
              );
            })}
          </div>

          {filteredEntries.length === 0 ? (
            <p className="text-sm py-8 text-center" style={{ color: 'var(--ink-muted)' }}>
              No journal notes yet for this filter.
            </p>
          ) : (
            <div className="flex flex-col divide-y" style={{ borderColor: 'var(--border)' }}>
              {filteredEntries.map((entry) => {
                const sessionLabel = entry.sessionId ? sessionMap.get(entry.sessionId) : null;
                return (
                  <article key={entry.id} className="py-4 flex flex-col gap-2" style={{ borderColor: 'var(--border)' }}>
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <h2 className="text-sm font-bold" style={{ color: 'var(--ink)' }}>
                          {entry.title || 'Practice note'}
                        </h2>
                        <div className="flex flex-wrap items-center gap-2 mt-1">
                          {(entry.tags || []).map((t) => (
                            <span
                              key={t}
                              className={`text-[11px] font-semibold px-2 py-0.5 rounded-full ${
                                t === 'mix-note'
                                  ? 'pill-up'
                                  : t === 'blocker'
                                    ? 'pill-target'
                                    : t === 'idea'
                                      ? 'pill-active'
                                      : 'pill-done'
                              }`}
                            >
                              {t}
                            </span>
                          ))}
                          {sessionLabel && (
                            <span className="mono text-[11px]" style={{ color: 'var(--ink-muted)' }}>
                              {sessionLabel}
                            </span>
                          )}
                          <span className="mono text-[11px]" style={{ color: 'var(--ink-muted)' }}>
                            {formatShortDate(entry.createdAt)}
                          </span>
                        </div>
                      </div>
                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => handleEditEntry(entry)}
                          className="w-11 h-11 lg:w-9 lg:h-9 rounded-md flex items-center justify-center hover:bg-[var(--surface-alt)]"
                          style={{ color: 'var(--ink-muted)' }}
                          aria-label="Edit note"
                        >
                          <Pencil size={14} strokeWidth={1.75} aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => onDeleteJournal(entry.id)}
                          className="w-11 h-11 lg:w-9 lg:h-9 rounded-md flex items-center justify-center hover:bg-[var(--target-bg)]"
                          style={{ color: 'var(--ink-muted)' }}
                          aria-label="Delete note"
                        >
                          <Trash2 size={14} strokeWidth={1.75} aria-hidden="true" />
                        </button>
                      </div>
                    </div>
                    <p className="text-[13.5px] leading-relaxed whitespace-pre-wrap" style={{ color: 'var(--ink-soft)' }}>
                      {entry.body}
                    </p>
                  </article>
                );
              })}
            </div>
          )}
        </div>

        {/* Proof Shelf: Things I Made */}
        <div className={`panel p-5 ${mobileTab !== 'proof' ? 'hidden sm:block' : ''}`}>
          <div className="mb-4">
            <h2 className="text-[17px] font-bold" style={{ color: 'var(--ink)' }}>
              Proof Shelf: Things I Made
            </h2>
            <p className="text-[12.5px] mt-0.5 mono" style={{ color: 'var(--ink-muted)' }}>
              {shippedCount} of {targets.length} practice targets shipped
            </p>
          </div>

          {targets.length === 0 ? (
            <p className="text-sm py-8 text-center" style={{ color: 'var(--ink-muted)' }}>
              Add practice targets in Edit Plan mode to track what you build.
            </p>
          ) : (
            <div className="flex flex-col divide-y" style={{ borderColor: 'var(--border)' }}>
              {targets.map((target) => {
                const isOpen = openTargetId === target.id;
                return (
                  <div key={target.id} className="py-4 flex flex-col gap-2.5" style={{ borderColor: 'var(--border)' }}>
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2 mb-1">
                          <span className="mono text-[11px] font-semibold" style={{ color: 'var(--ink-muted)' }}>
                            {target.contextLabel}
                          </span>
                          {target.completed ? (
                            <span className="pill-done text-[11px] font-semibold px-2 py-0.5 rounded-full inline-flex items-center gap-1">
                              <CheckCircle2 size={12} strokeWidth={2} aria-hidden="true" />
                              Shipped
                            </span>
                          ) : (
                            <span className="pill-target text-[11px] font-semibold px-2 py-0.5 rounded-full">
                              Open target
                            </span>
                          )}
                        </div>
                        <h3 className="text-sm font-semibold leading-snug" style={{ color: 'var(--ink)' }}>
                          {target.title}
                        </h3>
                        {target.description && (
                          <p className="text-xs mt-0.5" style={{ color: 'var(--ink-muted)' }}>
                            {target.description}
                          </p>
                        )}
                      </div>
                      <button
                        type="button"
                        onClick={() => setOpenTargetId(isOpen ? null : target.id)}
                        className="btn-secondary px-3 text-xs min-h-[44px] lg:min-h-[38px] inline-flex items-center gap-1.5 shrink-0"
                      >
                        <Paperclip size={13} strokeWidth={1.75} aria-hidden="true" />
                        <span>Attach proof</span>
                      </button>
                    </div>

                    {target.artifacts?.length > 0 && (
                      <div className="flex flex-col gap-2 pl-2">
                        {target.artifacts.map((art) => (
                          <div
                            key={art.id}
                            className="flex items-start justify-between gap-2 rounded-lg px-3 py-2"
                            style={{ background: 'var(--done-bg)', border: '1px solid var(--done-border)' }}
                          >
                            <div className="min-w-0">
                              <div className="text-xs font-semibold" style={{ color: 'var(--ink)' }}>
                                {art.title}
                              </div>
                              {art.note && (
                                <p className="text-xs mt-0.5" style={{ color: 'var(--ink-soft)' }}>
                                  {art.note}
                                </p>
                              )}
                              {safeExternalUrl(art.url) && (
                                <a
                                  href={safeExternalUrl(art.url)}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="inline-flex items-center gap-1 text-xs font-semibold mt-1 hover:underline"
                                  style={{ color: 'var(--up)' }}
                                >
                                  <span>Open link</span>
                                  <ExternalLink size={12} strokeWidth={1.75} aria-hidden="true" />
                                </a>
                              )}
                            </div>
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() => onRemoveArtifact(target.id, art.id)}
                              className="w-11 h-11 lg:w-8 lg:h-8 rounded flex items-center justify-center shrink-0"
                              style={{ color: 'var(--ink-muted)' }}
                              aria-label={`Remove artifact ${art.title}`}
                            >
                              <Trash2 size={13} strokeWidth={1.75} aria-hidden="true" />
                            </button>
                          </div>
                        ))}
                      </div>
                    )}

                    {isOpen && (
                      <form
                        onSubmit={(e) => handleSubmitArtifact(e, target.id)}
                        className="mt-1 flex flex-col gap-2 pt-2 border-t"
                        style={{ borderColor: 'var(--border)' }}
                      >
                        <input
                          required
                          className="field text-xs"
                          placeholder="What did you make? (e.g., 60s Live FX Screen Jam)"
                          value={artTitle}
                          onChange={(e) => setArtTitle(e.target.value)}
                        />
                        <input
                          type="url"
                          className="field text-xs"
                          placeholder="Link URL (SoundCloud, YouTube, Drive... optional)"
                          value={artUrl}
                          onChange={(e) => setArtUrl(e.target.value)}
                        />
                        <textarea
                          className="field text-xs min-h-[64px]"
                          placeholder="Short note about what you tried or learned (optional)"
                          value={artNote}
                          onChange={(e) => setArtNote(e.target.value)}
                        />
                        <div className="flex items-center gap-2">
                          <button type="submit" disabled={busy} className="btn-primary px-3.5 text-xs min-h-[40px]">
                            Save proof
                          </button>
                          <button
                            type="button"
                            onClick={() => setOpenTargetId(null)}
                            className="btn-ghost px-3 text-xs min-h-[40px]"
                          >
                            Cancel
                          </button>
                        </div>
                      </form>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
