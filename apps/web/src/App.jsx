import { useEffect, useState } from 'react';
import { api } from './lib/api.js';
import { useTheme } from './lib/theme.js';
import { AuthGate } from './components/AuthGate.jsx';

export default function App() {
  const { theme, toggleTheme } = useTheme();
  const [user, setUser] = useState(null);
  const [checking, setChecking] = useState(true);

  useEffect(() => {
    api.me()
      .then((d) => setUser(d.user))
      .catch(() => setUser(null))
      .finally(() => setChecking(false));
  }, []);

  if (checking) {
    return (
      <div className="min-h-screen flex items-center justify-center" style={{ background: 'var(--bg)', color: 'var(--ink-muted)' }}>
        <span className="text-sm font-medium">Loading Stride...</span>
      </div>
    );
  }

  if (!user) {
    return <AuthGate onAuthenticated={setUser} theme={theme} onToggleTheme={toggleTheme} />;
  }

  return (
    <div className="min-h-screen p-8" style={{ background: 'var(--bg)', color: 'var(--ink)' }}>
      <h1 className="text-2xl font-bold">Welcome, {user.email}</h1>
    </div>
  );
}
