import { useMemo, useState } from 'react';
import {
  ArrowLeft,
  Check,
  Code2,
  Copy,
  Info,
  Moon,
  Puzzle,
  ShieldCheck,
  Sun
} from 'lucide-react';
import '../widgets/registerBuiltins.js';
import { buildWidgetDemoConfig, listWidgets } from '../widgets/widgetRegistry.js';
import { WidgetRenderer } from '../widgets/WidgetRenderer.jsx';
import { Button } from './ui/Button.jsx';
import { Badge } from './ui/Badge.jsx';
import { Tabs, TabsContent, TabsList, TabsTrigger } from './ui/Tabs.jsx';
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger
} from './ui/Dialog.jsx';
import { Slider } from './ui/Slider.jsx';
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger
} from './ui/Accordion.jsx';
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger
} from './ui/Tooltip.jsx';

const SIGNAL_SWATCHES = [
  { name: 'Done', varName: '--done-bg', inkVar: '--done', borderVar: '--done-border', meaning: 'Completed stops, verified artifacts' },
  { name: 'Active', varName: '--active-bg', inkVar: '--active', borderVar: '--active-border', meaning: 'Current session, focus target' },
  { name: 'Upcoming', varName: '--up-bg', inkVar: '--up', borderVar: '--up-border', meaning: 'Pending sessions, reference notes' },
  { name: 'Target', varName: '--target-bg', inkVar: '--target', borderVar: '--target-border', meaning: 'Practice targets, destructive actions' }
];

const UNKNOWN_WIDGET_CONFIG = {
  id: 'catalog-unknown-demo',
  widgetType: 'chord-wheel-v2',
  title: 'Harmonic Chord Wheel',
  props: { root: 'Am', mode: 'dorian' }
};

const INVALID_PROPS_CONFIG = {
  id: 'catalog-invalid-demo',
  widgetType: 'step-sequencer',
  title: 'Malformed Step Sequencer',
  props: { bpm: 999, tracks: [{ name: 'Kick', steps: [1, 0, 1] }] }
};

export function WidgetCatalog({ theme, onToggleTheme, onOpenApp }) {
  const widgets = useMemo(() => listWidgets(), []);
  const [openJsonMap, setOpenJsonMap] = useState({});
  const [copiedId, setCopiedId] = useState(null);
  const [swingValue, setSwingValue] = useState([55]);
  const [bpmValue, setBpmValue] = useState([132]);

  const toggleJson = (type) => {
    setOpenJsonMap((prev) => ({ ...prev, [type]: !prev[type] }));
  };

  const handleCopyJson = async (type, jsonText) => {
    try {
      await navigator.clipboard.writeText(jsonText);
      setCopiedId(type);
      window.setTimeout(() => setCopiedId((curr) => (curr === type ? null : curr)), 1600);
    } catch {
      // Clipboard API may be unavailable in restricted contexts
    }
  };

  return (
    <TooltipProvider delayDuration={180}>
      <div className="min-h-screen flex flex-col" style={{ background: 'var(--bg)', color: 'var(--ink)' }}>
        {/* Midnight-enamel public header */}
        <header
          className="sticky top-0 z-20 border-b pt-[env(safe-area-inset-top)]"
          style={{
            background: 'var(--rail-bg)',
            color: 'var(--rail-ink)',
            borderColor: 'var(--rail-border)'
          }}
        >
          <div className="max-w-6xl mx-auto px-4 sm:px-6 min-h-16 py-2.5 flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <span
                className="w-7 h-7 rounded-full flex items-center justify-center shrink-0"
                style={{ border: '3px solid #F59E0B' }}
                aria-hidden="true"
              >
                <span className="w-2 h-2 rounded-full bg-slate-50" />
              </span>
              <div className="min-w-0">
                <h1 className="text-base sm:text-lg font-bold tracking-tight truncate">
                  <span className="sm:hidden">Stride Catalog</span>
                  <span className="hidden sm:inline">Stride · Widget &amp; UI Catalog</span>
                </h1>
                <p className="hidden sm:block text-xs mono truncate" style={{ color: 'var(--rail-muted)' }}>
                  Public reference · {widgets.length} registered domain {widgets.length === 1 ? 'widget' : 'widgets'} · no sign-in required
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={onToggleTheme}
                className="inline-flex items-center justify-center rounded-lg min-h-[44px] min-w-[44px] lg:min-h-[38px] lg:min-w-[38px] transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--up-dot)]"
                style={{
                  background: 'var(--rail-surface)',
                  border: '1px solid var(--rail-border)',
                  color: 'var(--rail-ink)'
                }}
                aria-label="Toggle light or dark mode"
                title="Toggle light or dark mode"
              >
                {theme === 'dark' ? <Sun size={17} strokeWidth={1.75} aria-hidden="true" /> : <Moon size={17} strokeWidth={1.75} aria-hidden="true" />}
              </button>
              <button
                type="button"
                onClick={onOpenApp}
                className="inline-flex items-center gap-1.5 rounded-lg px-3.5 text-sm font-semibold min-h-[44px] lg:min-h-[38px] transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--up-dot)]"
                style={{
                  background: 'var(--rail-surface)',
                  border: '1px solid var(--rail-border)',
                  color: 'var(--rail-ink)'
                }}
              >
                <ArrowLeft size={15} strokeWidth={1.75} aria-hidden="true" />
                <span>Open App</span>
              </button>
            </div>
          </div>
        </header>

        <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 py-6 sm:py-8 flex flex-col gap-6">
          <div className="panel p-5 sm:p-6">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div className="max-w-2xl">
                <h2 className="text-xl sm:text-2xl font-bold tracking-tight" style={{ color: 'var(--ink)' }}>
                  Reusable widgets &amp; accessible primitives
                </h2>
                <p className="text-sm leading-relaxed mt-2" style={{ color: 'var(--ink-soft)' }}>
                  Every drop-in folder under <code className="mono text-xs px-1.5 py-0.5 rounded" style={{ background: 'var(--surface-alt)' }}>apps/web/src/widgets/</code> appears here automatically via Vite glob discovery. Copy any JSON config below when authoring courses or testing future Gemini agent outputs.
                </p>
              </div>
              <Badge variant="done">
                <ShieldCheck size={13} strokeWidth={2} aria-hidden="true" />
                Zod-validated props
              </Badge>
            </div>
          </div>

          <Tabs defaultValue="widgets" className="w-full">
            <TabsList aria-label="Catalog sections" className="flex-nowrap overflow-x-auto max-w-full">
              <TabsTrigger value="widgets" className="px-2.5 sm:px-3.5 text-xs sm:text-sm">
                <Puzzle size={15} strokeWidth={1.75} aria-hidden="true" />
                <span className="sm:hidden">Widgets ({widgets.length})</span>
                <span className="hidden sm:inline">Domain Widgets ({widgets.length})</span>
              </TabsTrigger>
              <TabsTrigger value="primitives" className="px-2.5 sm:px-3.5 text-xs sm:text-sm">
                <span className="sm:hidden">Primitives</span>
                <span className="hidden sm:inline">UI Primitives</span>
              </TabsTrigger>
              <TabsTrigger value="fallbacks" className="px-2.5 sm:px-3.5 text-xs sm:text-sm">
                <span className="sm:hidden">Fallbacks</span>
                <span className="hidden sm:inline">Fallback States</span>
              </TabsTrigger>
            </TabsList>

            {/* Tab 1: Auto-discovered Domain Widgets */}
            <TabsContent value="widgets" className="flex flex-col gap-5">
              {widgets.map((widget) => {
                const demoConfig = buildWidgetDemoConfig(widget);
                const jsonSnippet = JSON.stringify(demoConfig, null, 2);
                const isJsonOpen = Boolean(openJsonMap[widget.type]);
                const isCopied = copiedId === widget.type;

                return (
                  <section key={widget.type} className="panel p-5 sm:p-6 flex flex-col gap-4">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <h3 className="text-lg font-bold" style={{ color: 'var(--ink)' }}>
                            {widget.label}
                          </h3>
                          <Badge variant="neutral" className="mono">
                            {widget.type}
                          </Badge>
                          <Badge variant="upcoming" className="capitalize">
                            {widget.category}
                          </Badge>
                        </div>
                        {widget.description && (
                          <p className="text-sm mt-1.5 max-w-2xl leading-relaxed" style={{ color: 'var(--ink-muted)' }}>
                            {widget.description}
                          </p>
                        )}
                      </div>

                      <div className="flex flex-wrap items-center gap-2 shrink-0">
                        <Button
                          variant="secondary"
                          size="sm"
                          onClick={() => toggleJson(widget.type)}
                          aria-expanded={isJsonOpen}
                        >
                          <Code2 size={14} strokeWidth={1.75} aria-hidden="true" />
                          <span>{isJsonOpen ? 'Hide JSON' : 'Show JSON'}</span>
                        </Button>
                        <Button
                          variant="primary"
                          size="sm"
                          onClick={() => handleCopyJson(widget.type, jsonSnippet)}
                        >
                          {isCopied ? (
                            <Check size={14} strokeWidth={2} aria-hidden="true" />
                          ) : (
                            <Copy size={14} strokeWidth={1.75} aria-hidden="true" />
                          )}
                          <span>{isCopied ? 'Copied' : 'Copy JSON'}</span>
                        </Button>
                      </div>
                    </div>

                    {demoConfig && widget.demoProps ? (
                      <WidgetRenderer config={demoConfig} />
                    ) : (
                      <p className="text-sm" style={{ color: 'var(--ink-muted)' }}>
                        This widget has not declared <code className="mono text-xs">demoProps</code> yet.
                      </p>
                    )}

                    {isJsonOpen && (
                      <pre
                        className="mono text-xs rounded-lg p-4 overflow-x-auto border"
                        style={{
                          background: 'var(--surface-alt)',
                          borderColor: 'var(--border)',
                          color: 'var(--ink-soft)'
                        }}
                      >
                        <code>{jsonSnippet}</code>
                      </pre>
                    )}
                  </section>
                );
              })}
            </TabsContent>

            {/* Tab 2: Selective shadcn/ui (Radix) Primitives */}
            <TabsContent value="primitives" className="grid grid-cols-1 lg:grid-cols-2 gap-5">
              <section className="panel p-5 sm:p-6 flex flex-col gap-4">
                <div>
                  <h3 className="text-base font-bold" style={{ color: 'var(--ink)' }}>
                    Buttons &amp; Tooltips
                  </h3>
                  <p className="text-xs mt-1" style={{ color: 'var(--ink-muted)' }}>
                    Enamel Route Map variants with accessible focus rings and 44px mobile/tablet touch height.
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2.5">
                  <Button variant="primary">Primary</Button>
                  <Button variant="secondary">Secondary</Button>
                  <Button variant="ghost">Ghost</Button>
                  <Button variant="danger">Danger</Button>
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <Button variant="secondary" size="icon" aria-label="Show tooltip hint">
                        <Info size={16} strokeWidth={1.75} aria-hidden="true" />
                      </Button>
                    </TooltipTrigger>
                    <TooltipContent>
                      Radix tooltip handles hover, keyboard focus, and Escape cleanly.
                    </TooltipContent>
                  </Tooltip>
                </div>
              </section>

              <section className="panel p-5 sm:p-6 flex flex-col gap-4">
                <div>
                  <h3 className="text-base font-bold" style={{ color: 'var(--ink)' }}>
                    Four-Ink Signal Badges
                  </h3>
                  <p className="text-xs mt-1" style={{ color: 'var(--ink-muted)' }}>
                    Consistent semantic palette across light and dark modes.
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <Badge variant="done">Done</Badge>
                  <Badge variant="active">Active</Badge>
                  <Badge variant="upcoming">Upcoming</Badge>
                  <Badge variant="target">Target</Badge>
                  <Badge variant="neutral">Neutral</Badge>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 pt-2 border-t" style={{ borderColor: 'var(--border)' }}>
                  {SIGNAL_SWATCHES.map((swatch) => (
                    <div key={swatch.name} className="flex flex-col gap-1">
                      <div
                        className="h-9 rounded-lg border flex items-center justify-center text-xs font-semibold"
                        style={{
                          background: `var(${swatch.varName})`,
                          color: `var(${swatch.inkVar})`,
                          borderColor: `var(${swatch.borderVar})`
                        }}
                      >
                        {swatch.name}
                      </div>
                      <span className="text-xs leading-snug" style={{ color: 'var(--ink-muted)' }}>
                        {swatch.meaning}
                      </span>
                    </div>
                  ))}
                </div>
              </section>

              <section className="panel p-5 sm:p-6 flex flex-col gap-4">
                <div>
                  <h3 className="text-base font-bold" style={{ color: 'var(--ink)' }}>
                    Sliders (Audio &amp; Practice Controls)
                  </h3>
                  <p className="text-xs mt-1" style={{ color: 'var(--ink-muted)' }}>
                    Ready for future step-sequencer swing, tempo, and timer duration widgets.
                  </p>
                </div>

                <div className="flex flex-col gap-1.5">
                  <div className="flex items-center justify-between text-sm">
                    <span className="font-medium" style={{ color: 'var(--ink-soft)' }}>Tempo</span>
                    <span className="mono text-xs font-semibold" style={{ color: 'var(--ink)' }}>{bpmValue[0]} BPM</span>
                  </div>
                  <Slider
                    aria-label="Demo tempo slider"
                    value={bpmValue}
                    min={60}
                    max={200}
                    step={1}
                    onValueChange={setBpmValue}
                  />
                </div>

                <div className="flex flex-col gap-1.5">
                  <div className="flex items-center justify-between text-sm">
                    <span className="font-medium" style={{ color: 'var(--ink-soft)' }}>Swing</span>
                    <span className="mono text-xs font-semibold" style={{ color: 'var(--ink)' }}>{swingValue[0]}%</span>
                  </div>
                  <Slider
                    aria-label="Demo swing slider"
                    value={swingValue}
                    min={50}
                    max={66}
                    step={1}
                    onValueChange={setSwingValue}
                  />
                </div>
              </section>

              <section className="panel p-5 sm:p-6 flex flex-col gap-4">
                <div>
                  <h3 className="text-base font-bold" style={{ color: 'var(--ink)' }}>
                    Dialog &amp; Accordion
                  </h3>
                  <p className="text-xs mt-1" style={{ color: 'var(--ink-muted)' }}>
                    Accessible focus-trapped dialogs for upcoming plan patch reviews and collapsible notes.
                  </p>
                </div>

                <div>
                  <Dialog>
                    <DialogTrigger asChild>
                      <Button variant="primary">Preview Patch Dialog</Button>
                    </DialogTrigger>
                    <DialogContent>
                      <DialogHeader>
                        <DialogTitle>Review proposed plan update</DialogTitle>
                        <DialogDescription>
                          Sample Radix Dialog for Milestone 3 Study Coach patch reviews. Press Escape or click Close to dismiss.
                        </DialogDescription>
                      </DialogHeader>
                      <div
                        className="mt-4 rounded-lg p-3.5 text-sm border"
                        style={{
                          background: 'var(--done-bg)',
                          borderColor: 'var(--done-border)',
                          color: 'var(--ink-soft)'
                        }}
                      >
                        Completed sessions, drills, milestones, artifacts, and journal notes are never modified by agent patches.
                      </div>
                      <DialogFooter>
                        <DialogClose asChild>
                          <Button variant="secondary">Cancel</Button>
                        </DialogClose>
                        <DialogClose asChild>
                          <Button variant="primary">Apply patch</Button>
                        </DialogClose>
                      </DialogFooter>
                    </DialogContent>
                  </Dialog>
                </div>

                <Accordion type="single" collapsible className="pt-2 border-t" style={{ borderColor: 'var(--border)' }}>
                  <AccordionItem value="how-widgets-work">
                    <AccordionTrigger>How do new widgets join this catalog?</AccordionTrigger>
                    <AccordionContent>
                      Add a folder under <code className="mono text-xs">apps/web/src/widgets/&lt;name&gt;/index.jsx</code> exporting <code className="mono text-xs">type</code>, <code className="mono text-xs">label</code>, <code className="mono text-xs">description</code>, <code className="mono text-xs">category</code>, <code className="mono text-xs">demoTitle</code>, <code className="mono text-xs">demoProps</code>, <code className="mono text-xs">propsSchema</code>, and <code className="mono text-xs">Component</code>.
                    </AccordionContent>
                  </AccordionItem>
                  <AccordionItem value="how-agents-use">
                    <AccordionTrigger>How do Gemini agents use this registry?</AccordionTrigger>
                    <AccordionContent>
                      Agents emit structured JSON selecting a registered <code className="mono text-xs">widgetType</code> and matching props. Stride validates every config with Zod before rendering and falls back safely if a type is unknown.
                    </AccordionContent>
                  </AccordionItem>
                </Accordion>
              </section>
            </TabsContent>

            {/* Tab 3: Safe Fallback States */}
            <TabsContent value="fallbacks" className="grid grid-cols-1 lg:grid-cols-2 gap-5">
              <section className="flex flex-col gap-2.5">
                <h3 className="text-sm font-bold" style={{ color: 'var(--ink)' }}>
                  Unregistered <code className="mono text-xs">widgetType</code>
                </h3>
                <WidgetRenderer config={UNKNOWN_WIDGET_CONFIG} />
              </section>

              <section className="flex flex-col gap-2.5">
                <h3 className="text-sm font-bold" style={{ color: 'var(--ink)' }}>
                  Known widget with invalid props
                </h3>
                <WidgetRenderer config={INVALID_PROPS_CONFIG} />
              </section>
            </TabsContent>
          </Tabs>
        </main>
      </div>
    </TooltipProvider>
  );
}
