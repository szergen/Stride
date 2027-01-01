import * as TabsPrimitive from '@radix-ui/react-tabs';
import { cn } from '../../lib/cn.js';

export const Tabs = TabsPrimitive.Root;

export function TabsList({ className, ...props }) {
  return (
    <TabsPrimitive.List
      className={cn(
        'inline-flex flex-wrap items-center gap-1 rounded-lg p-1 border border-[var(--border)] bg-[var(--surface-alt)]',
        className
      )}
      {...props}
    />
  );
}

export function TabsTrigger({ className, ...props }) {
  return (
    <TabsPrimitive.Trigger
      className={cn(
        'inline-flex items-center justify-center gap-1.5 rounded-md px-3.5 text-sm font-semibold min-h-[44px] lg:min-h-[38px] text-[var(--ink-soft)] transition-colors whitespace-nowrap focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--up-dot)] data-[state=active]:bg-[var(--primary)] data-[state=active]:text-[var(--primary-ink)] hover:text-[var(--ink)] data-[state=active]:hover:text-[var(--primary-ink)]',
        className
      )}
      {...props}
    />
  );
}

export function TabsContent({ className, ...props }) {
  return (
    <TabsPrimitive.Content
      className={cn(
        'mt-4 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--up-dot)]',
        className
      )}
      {...props}
    />
  );
}
