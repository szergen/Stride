import { forwardRef } from 'react';
import { cva } from 'class-variance-authority';
import { cn } from '../../lib/cn.js';

const buttonVariants = cva(
  'inline-flex items-center justify-center gap-2 rounded-lg font-semibold transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--up-dot)] disabled:pointer-events-none disabled:opacity-55',
  {
    variants: {
      variant: {
        primary: 'bg-[var(--primary)] text-[var(--primary-ink)] hover:bg-[var(--primary-hover)]',
        secondary: 'bg-[var(--surface)] text-[var(--ink)] border border-[var(--border-strong)] hover:bg-[var(--surface-alt)]',
        ghost: 'bg-transparent text-[var(--ink-soft)] hover:bg-[var(--surface-alt)] hover:text-[var(--ink)]',
        danger: 'bg-[var(--target-bg)] text-[var(--target)] border border-[var(--target-border)] hover:opacity-90'
      },
      size: {
        sm: 'text-xs px-3 min-h-[44px] lg:min-h-[36px]',
        md: 'text-sm px-4 min-h-[44px] lg:min-h-[40px]',
        icon: 'min-h-[44px] min-w-[44px] lg:min-h-[38px] lg:min-w-[38px] p-0'
      }
    },
    defaultVariants: {
      variant: 'primary',
      size: 'md'
    }
  }
);

export const Button = forwardRef(function Button(
  { className, variant, size, type = 'button', ...props },
  ref
) {
  return (
    <button
      ref={ref}
      type={type}
      className={cn(buttonVariants({ variant, size }), className)}
      {...props}
    />
  );
});

export { buttonVariants };
