import { Bot, BookOpen, Cpu, Shield } from 'lucide-react';
import { Badge } from './ui/Badge.jsx';

export function PluginsPanel({ runtimeStatus, quota }) {
  const agents = runtimeStatus?.agents || [];
  const skills = runtimeStatus?.skills || [];
  const mcps = runtimeStatus?.mcps || [];

  const isOwner = quota?.tier === 'owner';
  const tokenPct =
    !isOwner && quota?.monthlyTokenLimit
      ? Math.min(100, Math.round(((quota.tokensUsedPeriod || 0) / quota.monthlyTokenLimit) * 100))
      : 0;

  return (
    <div className="flex flex-col gap-5">
      <div className="panel p-5 sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h1 className="text-xl font-bold" style={{ color: 'var(--ink)' }}>
              Plugins &amp; AI Runtime
            </h1>
            <p className="text-sm mt-1" style={{ color: 'var(--ink-muted)' }}>
              Declarative agents, reusable SKILL.md modules, optional MCP servers, and monthly token quota status.
            </p>
          </div>
          <Badge variant={runtimeStatus?.configured ? 'done' : 'active'}>
            {runtimeStatus?.configured ? `Gemini ready · ${runtimeStatus.model}` : 'GEMINI_API_KEY not set'}
          </Badge>
        </div>

        {quota && (
          <div
            className="mt-5 pt-4 border-t grid grid-cols-1 sm:grid-cols-2 gap-4"
            style={{ borderColor: 'var(--border)' }}
          >
            <div>
              <div className="text-xs font-semibold mb-1" style={{ color: 'var(--ink-muted)' }}>
                Courses quota
              </div>
              <div className="mono text-sm font-semibold" style={{ color: 'var(--ink)' }}>
                {isOwner ? 'Unlimited (owner tier)' : `${quota.coursesUsed} / ${quota.maxCourses} courses`}
              </div>
            </div>
            <div>
              <div className="flex items-center justify-between text-xs font-semibold mb-1" style={{ color: 'var(--ink-muted)' }}>
                <span>Monthly AI tokens</span>
                {!isOwner && quota.monthlyTokenLimit != null && (
                  <span className="mono">{tokenPct}%</span>
                )}
              </div>
              <div className="mono text-sm font-semibold" style={{ color: 'var(--ink)' }}>
                {isOwner
                  ? 'Unlimited (owner tier)'
                  : `${(quota.tokensUsedPeriod || 0).toLocaleString()} / ${(quota.monthlyTokenLimit || 0).toLocaleString()}`}
              </div>
              {!isOwner && quota.monthlyTokenLimit != null && (
                <div className="mt-2 h-1.5 w-full rounded-full overflow-hidden" style={{ background: 'var(--surface-alt)' }}>
                  <div
                    className="h-full rounded-full transition-all duration-200"
                    style={{ width: `${tokenPct}%`, background: tokenPct >= 90 ? 'var(--target-dot)' : 'var(--up-dot)' }}
                  />
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <section className="panel p-5">
          <div className="flex items-center gap-2 mb-3">
            <Bot size={16} strokeWidth={1.75} style={{ color: 'var(--ink-soft)' }} aria-hidden="true" />
            <h2 className="text-base font-bold" style={{ color: 'var(--ink)' }}>
              Agents ({agents.length})
            </h2>
          </div>
          {agents.length === 0 ? (
            <p className="text-sm" style={{ color: 'var(--ink-muted)' }}>No agents loaded.</p>
          ) : (
            <div className="flex flex-col divide-y" style={{ borderColor: 'var(--border)' }}>
              {agents.map((agent) => (
                <div key={agent.id} className="py-3 first:pt-0 last:pb-0 flex flex-col gap-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-sm font-semibold" style={{ color: 'var(--ink)' }}>{agent.name}</span>
                    <Badge variant="neutral" className="mono">{agent.id}</Badge>
                  </div>
                  <p className="text-xs leading-relaxed" style={{ color: 'var(--ink-muted)' }}>
                    {agent.description}
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {agent.skills.map((s) => (
                      <Badge key={s} variant="upcoming">skill: {s}</Badge>
                    ))}
                    {agent.builtinTools.map((t) => (
                      <Badge key={t} variant="neutral" className="mono">{t}</Badge>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        <section className="panel p-5">
          <div className="flex items-center gap-2 mb-3">
            <BookOpen size={16} strokeWidth={1.75} style={{ color: 'var(--ink-soft)' }} aria-hidden="true" />
            <h2 className="text-base font-bold" style={{ color: 'var(--ink)' }}>
              Skills ({skills.length})
            </h2>
          </div>
          {skills.length === 0 ? (
            <p className="text-sm" style={{ color: 'var(--ink-muted)' }}>No skills discovered.</p>
          ) : (
            <div className="flex flex-col divide-y" style={{ borderColor: 'var(--border)' }}>
              {skills.map((skill) => (
                <div key={skill.name} className="py-3 first:pt-0 last:pb-0">
                  <div className="mono text-xs font-semibold" style={{ color: 'var(--ink)' }}>{skill.name}</div>
                  <p className="text-xs mt-1 leading-relaxed" style={{ color: 'var(--ink-muted)' }}>
                    {skill.description}
                  </p>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>

      <section className="panel p-5">
        <div className="flex items-center gap-2 mb-3">
          <Cpu size={16} strokeWidth={1.75} style={{ color: 'var(--ink-soft)' }} aria-hidden="true" />
          <h2 className="text-base font-bold" style={{ color: 'var(--ink)' }}>
            MCP Servers ({mcps.length})
          </h2>
        </div>
        {mcps.length === 0 ? (
          <p className="text-sm" style={{ color: 'var(--ink-muted)' }}>No MCP servers configured.</p>
        ) : (
          <div className="flex flex-col divide-y" style={{ borderColor: 'var(--border)' }}>
            {mcps.map((srv) => (
              <div key={srv.id} className="py-3 first:pt-0 last:pb-0 flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="mono text-sm font-semibold" style={{ color: 'var(--ink)' }}>{srv.id}</span>
                    <Badge variant={srv.status === 'connected' ? 'done' : srv.status === 'error' ? 'target' : 'neutral'}>
                      {srv.status}
                    </Badge>
                    {srv.ownerOnly && (
                      <Badge variant="active">
                        <Shield size={11} strokeWidth={1.75} aria-hidden="true" />
                        owner-only
                      </Badge>
                    )}
                  </div>
                  {srv.description && (
                    <p className="text-xs mt-1" style={{ color: 'var(--ink-muted)' }}>{srv.description}</p>
                  )}
                  {srv.reason && (
                    <p className="text-xs mt-0.5 mono" style={{ color: 'var(--ink-muted)' }}>{srv.reason}</p>
                  )}
                </div>
                <span className="mono text-xs" style={{ color: 'var(--ink-muted)' }}>
                  {srv.transport} · {srv.toolCount} tools
                </span>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
