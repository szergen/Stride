import { useMemo, useState } from 'react';
import {
  CheckCircle2,
  Download,
  ExternalLink,
  FileText,
  Search,
  Sliders,
  Video,
  Wrench
} from 'lucide-react';
import { collectReferences, flattenSessions, safeExternalUrl } from '../lib/route-helpers.js';

const TYPE_OPTIONS = ['all', 'video', 'interactive', 'article', 'download', 'tool'];

function ResourceTypeIcon({ type }) {
  if (type === 'video') return <Video size={15} strokeWidth={1.75} aria-hidden="true" />;
  if (type === 'interactive') return <Sliders size={15} strokeWidth={1.75} aria-hidden="true" />;
  if (type === 'download') return <Download size={15} strokeWidth={1.75} aria-hidden="true" />;
  if (type === 'tool') return <Wrench size={15} strokeWidth={1.75} aria-hidden="true" />;
  return <FileText size={15} strokeWidth={1.75} aria-hidden="true" />;
}

export function ReferencesHistory({ course, onOpenSession }) {
  const [scope, setScope] = useState('sofar');
  const [typeFilter, setTypeFilter] = useState('all');
  const [query, setQuery] = useState('');

  const scopedRefs = useMemo(() => collectReferences(course, scope), [course, scope]);
  const allRefs = useMemo(() => collectReferences(course, 'all'), [course]);

  const filteredRefs = useMemo(() => {
    const q = query.trim().toLowerCase();
    return scopedRefs.filter((ref) => {
      if (typeFilter !== 'all' && ref.type !== typeFilter) return false;
      if (!q) return true;
      return (
        ref.title.toLowerCase().includes(q) ||
        (ref.note || '').toLowerCase().includes(q) ||
        ref.sourceLabel.toLowerCase().includes(q) ||
        ref.moduleTitle.toLowerCase().includes(q)
      );
    });
  }, [scopedRefs, typeFilter, query]);

  const completedSessions = useMemo(
    () => flattenSessions(course).filter((e) => e.session.status === 'completed'),
    [course]
  );

  return (
    <div className="grid grid-cols-1 xl:grid-cols-[1.45fr_1fr] gap-4 sm:gap-5 items-start">
      {/* All References So Far */}
      <div className="panel p-5">
        <div className="flex flex-wrap items-start justify-between gap-2 mb-3">
          <div>
            <h1 className="text-[17px] font-bold" style={{ color: 'var(--ink)' }}>
              All References So Far
            </h1>
            <p className="text-[12.5px] mt-0.5" style={{ color: 'var(--ink-muted)' }}>
              {scope === 'sofar'
                ? 'Links and guides from completed and active sessions'
                : 'Every link across all modules in this course'}
            </p>
          </div>
          <span className="mono text-xs" style={{ color: 'var(--ink-muted)' }}>
            {filteredRefs.length} {filteredRefs.length === 1 ? 'link' : 'links'}
          </span>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 mb-3">
          <div
            className="inline-flex p-1 rounded-lg"
            style={{ background: 'var(--surface-alt)', border: '1px solid var(--border)' }}
            role="group"
            aria-label="Reference scope"
          >
            <button
              type="button"
              onClick={() => setScope('sofar')}
              className={`px-3 py-1.5 rounded-md text-xs font-semibold min-h-[44px] lg:min-h-[36px] ${scope === 'sofar' ? 'btn-primary' : ''}`}
              style={scope !== 'sofar' ? { color: 'var(--ink-soft)' } : undefined}
            >
              Up to now ({collectReferences(course, 'sofar').length})
            </button>
            <button
              type="button"
              onClick={() => setScope('all')}
              className={`px-3 py-1.5 rounded-md text-xs font-semibold min-h-[44px] lg:min-h-[36px] ${scope === 'all' ? 'btn-primary' : ''}`}
              style={scope !== 'all' ? { color: 'var(--ink-soft)' } : undefined}
            >
              Entire course ({allRefs.length})
            </button>
          </div>

          <div className="relative flex-1 min-w-[200px] max-w-full sm:max-w-[260px]">
            <Search
              size={15}
              strokeWidth={1.75}
              className="absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
              style={{ color: 'var(--ink-muted)' }}
              aria-hidden="true"
            />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Filter title, topic, or week..."
              aria-label="Filter references"
              className="field pl-9 py-2 min-h-[40px] text-xs"
            />
          </div>
        </div>

        <div className="flex flex-wrap gap-1.5 mb-4">
          {TYPE_OPTIONS.map((t) => {
            const active = typeFilter === t;
            return (
              <button
                key={t}
                type="button"
                onClick={() => setTypeFilter(t)}
                className="px-3 py-1 rounded-full text-xs font-semibold border min-h-[44px] lg:min-h-[34px] capitalize transition-colors"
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

        {filteredRefs.length === 0 ? (
          <p className="text-sm py-8 text-center" style={{ color: 'var(--ink-muted)' }}>
            No references match your current filters.
          </p>
        ) : (
          <div className="flex flex-col divide-y" style={{ borderColor: 'var(--border)' }}>
            {filteredRefs.map((ref) => {
              const statusClass =
                ref.sessionStatus === 'completed'
                  ? 'pill-done'
                  : ref.sessionStatus === 'in_progress'
                    ? 'pill-active'
                    : 'pill-up';
              const statusText =
                ref.sessionStatus === 'completed'
                  ? 'Done'
                  : ref.sessionStatus === 'in_progress'
                    ? 'Active'
                    : 'Upcoming';
              return (
                <div
                  key={`${ref.sessionId}-${ref.id}`}
                  className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5"
                  style={{ borderColor: 'var(--border)' }}
                >
                  <div className="flex items-start gap-2.5 min-w-0">
                    <span className="mt-0.5 shrink-0" style={{ color: 'var(--ink-soft)' }}>
                      <ResourceTypeIcon type={ref.type} />
                    </span>
                    <div className="min-w-0">
                      {safeExternalUrl(ref.url) ? (
                        <a
                          href={safeExternalUrl(ref.url)}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-sm font-semibold inline-flex items-center gap-1.5 hover:underline"
                          style={{ color: 'var(--ink)' }}
                        >
                          <span>{ref.title}</span>
                          <ExternalLink size={13} strokeWidth={1.75} style={{ color: 'var(--up)' }} aria-hidden="true" />
                        </a>
                      ) : (
                        <span className="text-sm font-semibold" style={{ color: 'var(--ink)' }}>
                          {ref.title}
                        </span>
                      )}
                      {ref.note && (
                        <p className="text-xs mt-0.5" style={{ color: 'var(--ink-muted)' }}>
                          {ref.note}
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5 shrink-0 pl-6 sm:pl-0">
                    {(ref.durationHint || ref.timestampHint) && (
                      <span
                        className="mono text-[11px] font-semibold px-2 py-0.5 rounded"
                        style={{ background: 'var(--surface-alt)', color: 'var(--ink-soft)' }}
                      >
                        {ref.timestampHint ? `start ${ref.timestampHint}` : ref.durationHint}
                      </span>
                    )}
                    <button
                      type="button"
                      onClick={() => onOpenSession(ref.sessionId)}
                      className="mono text-[11.5px] font-semibold px-2.5 py-1 rounded border transition-colors min-h-[44px] lg:min-h-[28px]"
                      style={{
                        background: 'var(--surface)',
                        borderColor: 'var(--border-strong)',
                        color: 'var(--ink-soft)'
                      }}
                      title={`Open ${ref.sourceLabel} in Session Mode`}
                    >
                      {ref.sourceLabel}
                    </button>
                    <span className={`text-[11.5px] font-semibold px-2 py-0.5 rounded-full ${statusClass}`}>
                      {statusText}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Completed So Far Archive */}
      <div className="panel p-5">
        <div className="flex items-start justify-between gap-2 mb-3">
          <div>
            <h2 className="text-[16px] font-bold" style={{ color: 'var(--ink)' }}>
              Completed So Far
            </h2>
            <p className="text-[12.5px] mt-0.5" style={{ color: 'var(--ink-muted)' }}>
              Review exercises and drills from finished sessions
            </p>
          </div>
          <span className="mono text-xs" style={{ color: 'var(--ink-muted)' }}>
            {completedSessions.length} done
          </span>
        </div>

        {completedSessions.length === 0 ? (
          <p className="text-sm py-8 text-center" style={{ color: 'var(--ink-muted)' }}>
            Finished sessions will appear here for quick review.
          </p>
        ) : (
          <div className="flex flex-col divide-y" style={{ borderColor: 'var(--border)' }}>
            {completedSessions.map((entry) => {
              const drillsDone = entry.session.drills.filter((d) => d.completed).length;
              const drillsTotal = entry.session.drills.length;
              return (
                <div
                  key={entry.session.id}
                  className="py-3.5 flex flex-col gap-2"
                  style={{ borderColor: 'var(--border)' }}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <CheckCircle2 size={15} strokeWidth={1.75} style={{ color: 'var(--done)' }} aria-hidden="true" />
                        <span className="mono text-xs font-semibold" style={{ color: 'var(--done)' }}>
                          {entry.shortLabel}
                        </span>
                      </div>
                      <h3 className="text-sm font-semibold mt-0.5" style={{ color: 'var(--ink)' }}>
                        {entry.session.title}
                      </h3>
                    </div>
                    <button
                      type="button"
                      onClick={() => onOpenSession(entry.session.id)}
                      className="btn-secondary px-3 text-xs min-h-[44px] lg:min-h-[38px] shrink-0"
                    >
                      Review
                    </button>
                  </div>
                  <div className="flex flex-wrap items-center gap-3 text-xs mono" style={{ color: 'var(--ink-muted)' }}>
                    {drillsTotal > 0 && (
                      <span>
                        {drillsDone}/{drillsTotal} drills
                      </span>
                    )}
                    <span>
                      {entry.session.resources.length}{' '}
                      {entry.session.resources.length === 1 ? 'link' : 'links'}
                    </span>
                    {entry.session.estimatedMinutes && <span>{entry.session.estimatedMinutes}m</span>}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
