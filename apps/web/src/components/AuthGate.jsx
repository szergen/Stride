import { useState } from 'react';
import { Moon, Sun, ArrowRight } from 'lucide-react';
import { api } from '../lib/api.js';

export function AuthGate({ onAuthenticated, onOpenCatalog, theme, onToggleTheme }) {
  const [mode, setMode] = useState('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [inviteCode, setInviteCode] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      const data =
        mode === 'login'
          ? await api.login({ email, password })
          : await api.register({ email, password, inviteCode });
      onAuthenticated(data.user);
    } catch (err) {
      setError(err.message || 'Authentication failed.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="min-h-screen flex flex-col lg:flex-row">
      <div
        className="lg:w-[44%] p-8 lg:p-14 flex flex-col justify-between"
        style={{ background: 'var(--rail-bg)', color: 'var(--rail-ink)' }}
      >
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5 text-xl font-bold tracking-tight">
            <span
              className="w-7 h-7 rounded-full flex items-center justify-center shrink-0"
              style={{ border: '3px solid #F59E0B' }}
            >
              <span className="w-2 h-2 rounded-full bg-slate-50" />
            </span>
            Stride
          </div>
          <button
            type="button"
            onClick={onToggleTheme}
            className="w-11 h-11 rounded-lg flex items-center justify-center"
            style={{ background: 'var(--rail-surface)', border: '1px solid var(--rail-border)', color: 'var(--rail-ink)' }}
            aria-label="Toggle light or dark theme"
          >
            {theme === 'dark' ? <Sun size={18} strokeWidth={1.75} /> : <Moon size={18} strokeWidth={1.75} />}
          </button>
        </div>

        <div className="my-10 lg:my-0 max-w-md">
          <h1 className="text-3xl lg:text-4xl font-bold tracking-tight leading-tight mb-4">
            Pick up your learning plan where you left off.
          </h1>
          <p className="text-base leading-relaxed mb-8" style={{ color: 'var(--rail-muted)' }}>
            Turn unstructured guides into a living route with Instant Resume, Living Recaps, focused practice widgets, a Proof Shelf, and a reflection journal.
          </p>
          <svg viewBox="0 0 360 72" className="w-full max-w-sm" aria-hidden="true">
            <line x1="24" y1="36" x2="152" y2="36" stroke="#22C55E" strokeWidth="6" strokeLinecap="round" />
            <line x1="152" y1="36" x2="332" y2="36" stroke="#3B82F6" strokeWidth="6" strokeLinecap="round" strokeOpacity="0.6" />
            <line x1="152" y1="36" x2="238" y2="36" stroke="#F59E0B" strokeWidth="6" strokeLinecap="round" />
            <circle cx="28" cy="36" r="7" fill="#22C55E" stroke="#FFFFFF" strokeWidth="2.5" />
            <circle cx="92" cy="36" r="7" fill="#22C55E" stroke="#FFFFFF" strokeWidth="2.5" />
            <circle cx="156" cy="36" r="11" fill="#F59E0B" stroke="#FFFFFF" strokeWidth="3" />
            <circle cx="242" cy="36" r="9" fill="#102347" stroke="#EF4444" strokeWidth="3.5" />
            <circle cx="328" cy="36" r="7" fill="#102347" stroke="#93C5FD" strokeWidth="2.5" />
          </svg>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 text-xs mono" style={{ color: 'var(--rail-muted)' }}>
          <span>Invite-only access · Light &amp; dark mode · iPad PWA ready</span>
          {onOpenCatalog && (
            <button
              type="button"
              onClick={onOpenCatalog}
              className="underline underline-offset-4 hover:text-white transition-colors min-h-[44px] lg:min-h-[32px]"
            >
              Browse Widget &amp; UI Catalog
            </button>
          )}
        </div>
      </div>

      <div className="flex-1 flex items-center justify-center p-6 sm:p-10" style={{ background: 'var(--bg)' }}>
        <div className="panel w-full max-w-md p-6 sm:p-8">
          <div className="inline-flex w-full p-1 rounded-lg mb-6" style={{ background: 'var(--surface-alt)', border: '1px solid var(--border)' }}>
            <button
              type="button"
              onClick={() => { setMode('login'); setError(''); }}
              className={`flex-1 py-2.5 px-3 rounded-md text-sm font-semibold min-h-[44px] ${mode === 'login' ? 'btn-primary' : ''}`}
              style={mode !== 'login' ? { color: 'var(--ink-soft)' } : undefined}
            >
              Sign in
            </button>
            <button
              type="button"
              onClick={() => { setMode('register'); setError(''); }}
              className={`flex-1 py-2.5 px-3 rounded-md text-sm font-semibold min-h-[44px] ${mode === 'register' ? 'btn-primary' : ''}`}
              style={mode !== 'register' ? { color: 'var(--ink-soft)' } : undefined}
            >
              Use invite code
            </button>
          </div>

          <h2 className="text-xl font-bold mb-1.5">
            {mode === 'login' ? 'Welcome back' : 'Create your account'}
          </h2>
          <p className="text-sm mb-6" style={{ color: 'var(--ink-muted)' }}>
            {mode === 'login'
              ? 'Sign in with your Stride email and password.'
              : 'Registration is invite-only while Stride is in early release.'}
          </p>

          <form onSubmit={handleSubmit} className="flex flex-col gap-4">
            <label className="flex flex-col gap-1.5 text-sm font-medium">
              <span>Email</span>
              <input
                type="email"
                required
                autoComplete="email"
                className="field"
                placeholder="you@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </label>

            <label className="flex flex-col gap-1.5 text-sm font-medium">
              <span>Password</span>
              <input
                type="password"
                required
                minLength={8}
                autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                className="field"
                placeholder="Minimum 8 characters"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
            </label>

            {mode === 'register' && (
              <label className="flex flex-col gap-1.5 text-sm font-medium">
                <span>Invite code</span>
                <input
                  type="text"
                  required
                  className="field mono uppercase"
                  placeholder="STRIDE-XXXXXXXX"
                  value={inviteCode}
                  onChange={(e) => setInviteCode(e.target.value)}
                />
              </label>
            )}

            {error && (
              <div className="pill-target rounded-lg px-3.5 py-2.5 text-sm font-medium" role="alert">
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={busy}
              className="btn-primary w-full min-h-[46px] px-4 flex items-center justify-center gap-2 text-sm mt-1"
            >
              <span>{busy ? 'Working...' : mode === 'login' ? 'Sign in' : 'Create account'}</span>
              <ArrowRight size={16} strokeWidth={2} />
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
