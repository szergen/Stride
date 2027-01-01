import { cva } from 'class-variance-authority';
import { cn } from '../../lib/cn.js';

const badgeVariants = cva(
  'inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-semibold border whitespace-nowrap',
  {
    variants: {
      variant: {
        done: 'bg-[var(--done-bg)] text-[var(--done)] border-[var(--done-border)]',
        active: 'bg-[var(--active-bg)] text-[var(--active)] border-[var(--active-border)]',
        upcoming: 'bg-[var(--up-bg)] text-[var(--up)] border-[var(--up-border)]',
        target: 'bg-[var(--target-bg)] text-[var(--target)] border-[var(--target-border)]',
        neutral: 'bg-[var(--surface-alt)] text-[var(--ink-soft)] border-[var(--border)]'
      }
    },
    defaultVariants: {
      variant: 'neutral'
    }
  }
);

export function Badge({ className, variant, ...props }) {
  return <span className={cn(badgeVariants({ variant }), className)} {...props} />;
}

export { badgeVariants };
