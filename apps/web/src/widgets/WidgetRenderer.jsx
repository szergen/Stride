import { AlertCircle, Puzzle } from 'lucide-react';
import './registerBuiltins.js';
import { defaultWidgetRegistry, resolveWidgetConfig } from './widgetRegistry.js';

export function WidgetRenderer({ config, registry = defaultWidgetRegistry }) {
  const resolved = resolveWidgetConfig(config, registry);

  if (resolved.mode === 'render') {
    const { Component } = resolved.widget;
    return <Component title={config.title || resolved.widget.label} props={resolved.props} widgetId={config.id} />;
  }

  if (resolved.mode === 'invalid_props') {
    return (
      <div className="panel p-4" role="status">
        <div className="flex items-start gap-3">
          <div
            className="w-9 h-9 rounded-lg flex items-center justify-center shrink-0"
            style={{ background: 'var(--active-bg)', color: 'var(--active)', border: '1px solid var(--active-border)' }}
          >
            <AlertCircle size={18} strokeWidth={1.75} aria-hidden="true" />
          </div>
          <div className="min-w-0">
            <h4 className="text-sm font-semibold" style={{ color: 'var(--ink)' }}>
              {config?.title || resolved.widget.label} needs updated settings
            </h4>
            <p className="text-xs mt-1" style={{ color: 'var(--ink-muted)' }}>
              {resolved.reason}
            </p>
            {resolved.issues?.length > 0 && (
              <ul className="mt-2 space-y-1 text-xs mono" style={{ color: 'var(--ink-soft)' }}>
                {resolved.issues.slice(0, 3).map((issue, idx) => (
                  <li key={`${issue.path}-${idx}`}>
                    {issue.path ? `${issue.path}: ` : ''}
                    {issue.message}
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="panel p-4" role="status">
      <div className="flex items-start gap-3">
        <div
          className="w-9 h-9 rounded-lg flex items-center justify-center shrink-0"
          style={{ background: 'var(--surface-alt)', color: 'var(--ink-muted)', border: '1px solid var(--border)' }}
        >
          <Puzzle size={18} strokeWidth={1.75} aria-hidden="true" />
        </div>
        <div className="min-w-0">
          <h4 className="text-sm font-semibold" style={{ color: 'var(--ink)' }}>
            {config?.title || 'Unavailable practice widget'}
          </h4>
          <p className="text-xs mt-1" style={{ color: 'var(--ink-muted)' }}>
            {resolved.reason} You can continue practicing with the exercise and drills above.
          </p>
          <div className="mt-2 inline-flex items-center px-2 py-0.5 rounded text-xs mono" style={{ background: 'var(--surface-alt)', color: 'var(--ink-soft)' }}>
            type: {resolved.widgetType}
          </div>
        </div>
      </div>
    </div>
  );
}
