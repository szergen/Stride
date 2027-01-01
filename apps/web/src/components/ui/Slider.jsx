import * as SliderPrimitive from '@radix-ui/react-slider';
import { cn } from '../../lib/cn.js';

export function Slider({ className, ...props }) {
  return (
    <SliderPrimitive.Root
      className={cn(
        'relative flex w-full touch-none select-none items-center min-h-[44px]',
        className
      )}
      {...props}
    >
      <SliderPrimitive.Track className="relative h-2 w-full grow overflow-hidden rounded-full bg-[var(--surface-alt)] border border-[var(--border)]">
        <SliderPrimitive.Range className="absolute h-full bg-[var(--up-dot)]" />
      </SliderPrimitive.Track>
      <SliderPrimitive.Thumb
        className="block h-6 w-6 rounded-full border-2 border-[var(--up-dot)] bg-[var(--surface)] shadow-sm transition-transform hover:scale-105 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--up-dot)] disabled:pointer-events-none disabled:opacity-50"
      />
    </SliderPrimitive.Root>
  );
}
