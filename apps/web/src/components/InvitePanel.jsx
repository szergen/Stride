import { useEffect, useState } from 'react';
import { Copy, Plus, Check } from 'lucide-react';
import { api } from '../lib/api.js';
import { formatShortDate } from '../lib/route-helpers.js';

export function InvitePanel({ onNotify }) {
  const [invites, setInvites] = useState([]);
  const [maxUses, setMaxUses] = useState(1);
  const [loading, setLoading] = useState(true);
  const [copiedId, setCopiedId] = useState(null);

  async function load() {
    setLoading(true);
    try {
      const data = await api.listInvites();
      setInvites(data.invites || []);
    } catch (err) {
      onNotify?.(err.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
  }, []);

  async function handleCreate(e) {
    e.preventDefault();
    try {
      await api.createInvite({ maxUses: Number(maxUses) || 1 });
      onNotify?.('Invite code created.');
      await load();
    } catch (err) {
      onNotify?.(err.message);
    }
  }

  function handleCopy(inv) {
    navigator.clipboard?.writeText(inv.code);
    setCopiedId(inv.id);
    onNotify?.(`Copied ${inv.code}`);
    setTimeout(() => setCopiedId(null), 1600);
  }

  return (
    <div className="panel p-5 sm:p-6 flex flex-col gap-5">
      <div className="flex items-start justify-between gap-4 flex-wrap">
        <div>
          <h2 className="text-lg font-bold">Invite Codes</h2>
          <p className="text-sm mt-0.5" style={{ color: 'var(--ink-muted)' }}>
            Share an invite code to let another learner create a free-tier Stride account.
          </p>
        </div>
        <form onSubmit={handleCreate} className="flex items-center gap-2">
          <label className="flex items-center gap-2 text-sm font-medium">
            <span style={{ color: 'var(--ink-muted)' }}>Max uses</span>
            <input
              type="number"
              min="1"
              max="50"
              value={maxUses}
              onChange={(e) => setMaxUses(e.target.value)}
              className="field mono w-20 text-center"
            />
          </label>
          <button type="submit" className="btn-primary min-h-[44px] px-4 inline-flex items-center gap-1.5 text-sm">
            <Plus size={16} strokeWidth={2} />
            <span>New invite</span>
          </button>
        </form>
      </div>

      {loading ? (
        <p className="text-sm" style={{ color: 'var(--ink-muted)' }}>Loading invite codes...</p>
      ) : invites.length === 0 ? (
        <p className="text-sm" style={{ color: 'var(--ink-muted)' }}>No invite codes generated yet.</p>
      ) : (
        <div className="flex flex-col divide-y" style={{ borderColor: 'var(--border)' }}>
          {invites.map((inv) => {
            const exhausted = inv.usedCount >= inv.maxUses;
            return (
              <div key={inv.id} className="py-3 flex items-center justify-between gap-3 flex-wrap">
                <div>
                  <div className="font-mono font-semibold text-sm">{inv.code}</div>
                  <div className="text-xs mono mt-0.5" style={{ color: 'var(--ink-muted)' }}>
                    {inv.usedCount}/{inv.maxUses} used · tier: {inv.assignedTier} · created {formatShortDate(inv.createdAt)}
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <span className={`text-xs font-semibold px-2.5 py-1 rounded-full ${exhausted ? 'pill-target' : 'pill-done'}`}>
                    {exhausted ? 'Used up' : 'Active'}
                  </span>
                  <button
                    type="button"
                    onClick={() => handleCopy(inv)}
                    className="btn-secondary min-h-[38px] px-3 text-xs inline-flex items-center gap-1.5"
                  >
                    {copiedId === inv.id ? <Check size={14} /> : <Copy size={14} />}
                    <span>{copiedId === inv.id ? 'Copied' : 'Copy'}</span>
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
