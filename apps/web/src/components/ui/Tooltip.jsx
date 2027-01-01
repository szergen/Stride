import * as TooltipPrimitive from '@radix-ui/react-tooltip';
import { cn } from '../../lib/cn.js';

export const TooltipProvider = TooltipPrimitive.Provider;
export const Tooltip = TooltipPrimitive.Root;
export const TooltipTrigger = TooltipPrimitive.Trigger;

export function TooltipContent({ className, sideOffset = 6, ...props }) {
  return (
    <TooltipPrimitive.Portal>
      <TooltipPrimitive.Content
        sideOffset={sideOffset}
        className={cn(
          'z-50 max-w-xs rounded-lg border border-[var(--rail-border)] bg-[var(--rail-bg)] px-3 py-2 text-xs font-medium text-[var(--rail-ink)] shadow-lg',
          className
        )}
        {...props}
      />
    </TooltipPrimitive.Portal>
  );
}
