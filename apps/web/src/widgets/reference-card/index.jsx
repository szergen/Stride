import { BookOpen } from 'lucide-react';
import { ReferenceCardPropsSchema } from '@stride/schema';

function ReferenceCardComponent({ title, props }) {
  return (
    <div className="panel overflow-hidden">
      <div
        className="flex items-center gap-2 px-4 py-3 border-b"
        style={{ borderColor: 'var(--border)', background: 'var(--surface-alt)' }}
      >
        <BookOpen size={15} strokeWidth={1.75} style={{ color: 'var(--ink-soft)' }} aria-hidden="true" />
        <h4 className="text-sm font-semibold" style={{ color: 'var(--ink)' }}>
          {title}
        </h4>
      </div>
      <div className="divide-y" style={{ borderColor: 'var(--border)' }}>
        {props.items.map((item, idx) => (
          <div
            key={`${item.label}-${idx}`}
            className="grid grid-cols-1 sm:grid-cols-[150px_1fr] gap-1 sm:gap-4 px-4 py-3 items-baseline"
            style={{ borderColor: 'var(--border)' }}
          >
            <span className="text-xs font-semibold mono" style={{ color: 'var(--ink)' }}>
              {item.label}
            </span>
            <div className="min-w-0">
              <p className="text-sm" style={{ color: 'var(--ink-soft)' }}>
                {item.value}
              </p>
              {item.note && (
                <p className="text-xs mt-0.5" style={{ color: 'var(--ink-muted)' }}>
                  {item.note}
                </p>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export default {
  type: 'reference-card',
  label: 'Reference Card',
  propsSchema: ReferenceCardPropsSchema,
  Component: ReferenceCardComponent
};
