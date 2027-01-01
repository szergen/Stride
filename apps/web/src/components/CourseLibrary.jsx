import { useState } from 'react';
import { Bot, Download, FolderOpen, Plus, Sparkles, Trash2, Upload } from 'lucide-react';
import { validateCourse } from '@stride/schema';
import { deriveCourseStats } from '../lib/route-helpers.js';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from './ui/Accordion.jsx';
import { Button } from './ui/Button.jsx';
import { Tabs, TabsContent, TabsList, TabsTrigger } from './ui/Tabs.jsx';

export function CourseLibrary({
  courses,
  activeCourseId,
  quota,
  aiConfigured = false,
  errorMessage,
  busy,
  onSelectCourse,
  onSeedKoala,
  onCreateCourse,
  onImportJson,
  onGeneratePreview,
  onExportCourse,
  onDeleteCourse
}) {
  const [showCreate, setShowCreate] = useState(false);
  const [showImport, setShowImport] = useState(false);
  const [showAi, setShowAi] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState(null);

  const [aiMode, setAiMode] = useState('goal');
  const [aiPrompt, setAiPrompt] = useState('');
  const [aiDomain, setAiDomain] = useState('');
  const [aiMarkdown, setAiMarkdown] = useState('');
  const [aiPreview, setAiPreview] = useState(null);
  const [aiError, setAiError] = useState('');
  const [aiBusy, setAiBusy] = useState(false);

  const [title, setTitle] = useState('');
  const [domain, setDomain] = useState('general');
  const [description, setDescription] = useState('');
  const [firstWeek, setFirstWeek] = useState('Week 1: Getting Started');

  const [jsonText, setJsonText] = useState('');
  const [importPreview, setImportPreview] = useState(null);
  const [importError, setImportError] = useState('');

  const unwrapCourseJson = (parsed) =>
    parsed && typeof parsed === 'object' && parsed.course && typeof parsed.course === 'object'
      ? parsed.course
      : parsed;

  const handleValidateJson = () => {
    setImportError('');
    setImportPreview(null);
    try {
      const parsed = JSON.parse(jsonText);
      const valid = validateCourse(unwrapCourseJson(parsed));
      setImportPreview(valid);
    } catch (err) {
      setImportError(err?.errors?.[0]?.message || err.message || 'Invalid Stride course JSON.');
    }
  };

  const handleCreateSubmit = async (e) => {
    e.preventDefault();
    if (!title.trim()) return;
    const ok = await onCreateCourse({
      title: title.trim(),
      domain: domain.trim() || 'general',
      description: description.trim(),
      firstModuleTitle: firstWeek.trim() || 'Week 1: Getting Started'
    });
    if (ok !== false) {
      setTitle('');
      setDescription('');
      setShowCreate(false);
    }
  };

  const handleConfirmImport = async () => {
    if (!importPreview) return;
    const ok = await onImportJson(importPreview);
    if (ok !== false) {
      setJsonText('');
      setImportPreview(null);
      setShowImport(false);
    }
  };

  const handleFilePick = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const text = String(reader.result || '');
      setJsonText(text);
      try {
        setImportPreview(validateCourse(unwrapCourseJson(JSON.parse(text))));
        setImportError('');
      } catch (err) {
        setImportPreview(null);
        setImportError(err?.errors?.[0]?.message || err.message || 'Invalid JSON file.');
      }
    };
    reader.readAsText(file);
  };

  const handleAiFilePick = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => setAiMarkdown(String(reader.result || ''));
    reader.readAsText(file);
  };

  const handleGenerateAi = async () => {
    if (!onGeneratePreview) return;
    setAiError('');
    setAiPreview(null);
    setAiBusy(true);
    try {
      const res = await onGeneratePreview({
        prompt: aiMode === 'goal' ? aiPrompt.trim() : '',
        markdown: aiMode === 'markdown' ? aiMarkdown.trim() : '',
        domainHint: aiDomain.trim()
      });
      if (res?.ok && res.previewCourse) {
        setAiPreview(res.previewCourse);
      } else {
        setAiError(res?.error || 'Could not generate course preview.');
      }
    } finally {
      setAiBusy(false);
    }
  };

  const handleSaveAiPreview = async () => {
    if (!aiPreview) return;
    const ok = await onImportJson(aiPreview);
    if (ok !== false) {
      setAiPreview(null);
      setAiPrompt('');
      setAiMarkdown('');
      setAiDomain('');
      setShowAi(false);
    }
  };

  const isFree = quota && quota.tier !== 'owner';
  const atCap = isFree && quota.maxCourses !== null && quota.coursesUsed >= quota.maxCourses;

  return (
    <div className="flex flex-col gap-5">
      <div className="panel p-5 sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h1 className="text-xl font-bold" style={{ color: 'var(--ink)' }}>
              Your Learning Plans
            </h1>
            <p className="text-sm mt-1" style={{ color: 'var(--ink-muted)' }}>
              Switch active courses, load the Koala Sampler example, create a blank plan, or import a validated Stride JSON file.
            </p>
          </div>
          {quota && (
            <div
              className="px-3 py-1.5 rounded-lg mono text-xs font-semibold"
              style={{
                background: atCap ? 'var(--target-bg)' : 'var(--surface-alt)',
                color: atCap ? 'var(--target)' : 'var(--ink-soft)',
                border: `1px solid ${atCap ? 'var(--target-border)' : 'var(--border)'}`
              }}
            >
              {quota.tier === 'owner'
                ? 'Owner · Unlimited courses'
                : `${quota.coursesUsed}/${quota.maxCourses} courses used`}
            </div>
          )}
        </div>

        {errorMessage && (
          <div className="pill-target rounded-lg px-4 py-3 text-sm font-medium mt-4" role="alert">
            {errorMessage}
          </div>
        )}

        <div className="flex flex-wrap gap-2.5 mt-5">
          <button
            type="button"
            disabled={busy}
            onClick={onSeedKoala}
            className="btn-primary inline-flex items-center gap-2 px-4 text-sm min-h-[44px]"
          >
            <Sparkles size={16} strokeWidth={1.75} aria-hidden="true" />
            <span>Load Koala Sampler Demo</span>
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={() => {
              setShowCreate((v) => !v);
              setShowImport(false);
              setShowAi(false);
            }}
            className="btn-secondary inline-flex items-center gap-2 px-4 text-sm min-h-[44px]"
          >
            <Plus size={16} strokeWidth={1.75} aria-hidden="true" />
            <span>Create blank course</span>
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={() => {
              setShowImport((v) => !v);
              setShowCreate(false);
              setShowAi(false);
            }}
            className="btn-secondary inline-flex items-center gap-2 px-4 text-sm min-h-[44px]"
          >
            <Upload size={16} strokeWidth={1.75} aria-hidden="true" />
            <span>Import Stride JSON</span>
          </button>
          {onGeneratePreview && (
            <button
              type="button"
              disabled={busy}
              onClick={() => {
                setShowAi((v) => !v);
                setShowCreate(false);
                setShowImport(false);
              }}
              className="btn-secondary inline-flex items-center gap-2 px-4 text-sm min-h-[44px]"
            >
              <Bot size={16} strokeWidth={1.75} aria-hidden="true" />
              <span>Generate / Import with AI</span>
            </button>
          )}
        </div>

        {showAi && (
          <div className="mt-5 pt-5 border-t flex flex-col gap-4" style={{ borderColor: 'var(--border)' }}>
            {!aiConfigured && (
              <div className="pill-active rounded-lg px-3.5 py-2.5 text-xs font-medium">
                Set <code className="mono">GEMINI_API_KEY</code> in <code className="mono">.env</code> and restart the API to enable Plan Architect generation.
              </div>
            )}

            <Tabs value={aiMode} onValueChange={setAiMode}>
              <TabsList aria-label="AI creation mode">
                <TabsTrigger value="goal">Describe a goal</TabsTrigger>
                <TabsTrigger value="markdown">Import Markdown / Notes</TabsTrigger>
              </TabsList>

              <TabsContent value="goal" className="flex flex-col gap-3">
                <input
                  className="field"
                  placeholder="Optional domain (e.g., music-production, embedded-hardware, language)"
                  value={aiDomain}
                  onChange={(e) => setAiDomain(e.target.value)}
                />
                <textarea
                  className="field min-h-[100px]"
                  placeholder="Describe what you want to learn, your current level, and weekly time budget..."
                  value={aiPrompt}
                  onChange={(e) => setAiPrompt(e.target.value)}
                />
              </TabsContent>

              <TabsContent value="markdown" className="flex flex-col gap-3">
                <div className="flex justify-end">
                  <label className="btn-secondary px-3 text-xs inline-flex items-center gap-1.5 min-h-[38px] cursor-pointer">
                    <Upload size={14} strokeWidth={1.75} aria-hidden="true" />
                    <span>Choose .md file</span>
                    <input type="file" accept=".md,.txt,text/markdown,text/plain" className="sr-only" onChange={handleAiFilePick} />
                  </label>
                </div>
                <textarea
                  className="field mono text-xs min-h-[140px]"
                  placeholder="Paste your Markdown learning guide or syllabus here..."
                  value={aiMarkdown}
                  onChange={(e) => setAiMarkdown(e.target.value)}
                />
              </TabsContent>
            </Tabs>

            {aiError && (
              <div className="pill-target rounded-lg px-3.5 py-2 text-xs font-medium" role="alert">
                {aiError}
              </div>
            )}

            <div className="flex flex-wrap items-center gap-2.5">
              <Button
                variant="primary"
                disabled={aiBusy || !aiConfigured || (aiMode === 'goal' ? !aiPrompt.trim() : !aiMarkdown.trim())}
                onClick={handleGenerateAi}
              >
                <Sparkles size={15} strokeWidth={1.75} aria-hidden="true" />
                <span>{aiBusy ? 'Generating preview...' : 'Generate Preview'}</span>
              </Button>
              <Button variant="ghost" onClick={() => setShowAi(false)}>
                Cancel
              </Button>
            </div>

            {aiPreview && (
              <div className="rounded-xl p-4 border flex flex-col gap-3" style={{ background: 'var(--done-bg)', borderColor: 'var(--done-border)' }}>
                <div>
                  <h3 className="text-base font-bold" style={{ color: 'var(--ink)' }}>{aiPreview.title}</h3>
                  <p className="text-xs mt-1" style={{ color: 'var(--ink-soft)' }}>{aiPreview.description}</p>
                </div>
                <Accordion type="multiple">
                  {aiPreview.modules.map((mod) => (
                    <AccordionItem key={mod.id} value={mod.id}>
                      <AccordionTrigger>
                        {mod.title} ({mod.sessions.length} sessions)
                      </AccordionTrigger>
                      <AccordionContent>
                        <ul className="list-disc pl-5 space-y-1 text-xs">
                          {mod.sessions.map((s) => (
                            <li key={s.id}>
                              <strong>{s.label}:</strong> {s.title}
                            </li>
                          ))}
                        </ul>
                      </AccordionContent>
                    </AccordionItem>
                  ))}
                </Accordion>
                <div className="flex flex-wrap items-center gap-2.5 pt-2">
                  <Button variant="primary" disabled={busy} onClick={handleSaveAiPreview}>
                    Save Course
                  </Button>
                  <Button variant="secondary" onClick={() => setAiPreview(null)}>
                    Discard
                  </Button>
                </div>
              </div>
            )}
          </div>
        )}

        {showCreate && (
          <form
            onSubmit={handleCreateSubmit}
            className="mt-5 pt-5 border-t flex flex-col gap-3.5"
            style={{ borderColor: 'var(--border)' }}
          >
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <label className="flex flex-col gap-1 text-sm font-medium">
                <span>Course title</span>
                <input
                  required
                  className="field"
                  placeholder="e.g., Watercolor Urban Sketching"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                />
              </label>
              <label className="flex flex-col gap-1 text-sm font-medium">
                <span>Domain</span>
                <input
                  className="field"
                  placeholder="music-production, design, coding..."
                  value={domain}
                  onChange={(e) => setDomain(e.target.value)}
                />
              </label>
            </div>
            <label className="flex flex-col gap-1 text-sm font-medium">
              <span>First week title</span>
              <input
                className="field"
                value={firstWeek}
                onChange={(e) => setFirstWeek(e.target.value)}
              />
            </label>
            <label className="flex flex-col gap-1 text-sm font-medium">
              <span>Short description</span>
              <textarea
                className="field min-h-[76px]"
                placeholder="What are you working toward?"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
              />
            </label>
            <div className="flex items-center gap-2.5">
              <button type="submit" disabled={busy} className="btn-primary px-4 text-sm min-h-[44px]">
                Create course
              </button>
              <button type="button" onClick={() => setShowCreate(false)} className="btn-secondary px-4 text-sm min-h-[44px]">
                Cancel
              </button>
            </div>
          </form>
        )}

        {showImport && (
          <div className="mt-5 pt-5 border-t flex flex-col gap-3.5" style={{ borderColor: 'var(--border)' }}>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-sm font-semibold">Validate and preview a Stride Course JSON backup</span>
              <label className="btn-secondary px-3 text-xs inline-flex items-center gap-1.5 min-h-[38px] cursor-pointer">
                <Upload size={14} strokeWidth={1.75} aria-hidden="true" />
                <span>Choose .json file</span>
                <input type="file" accept=".json,application/json" className="sr-only" onChange={handleFilePick} />
              </label>
            </div>
            <textarea
              className="field mono text-xs min-h-[140px]"
              placeholder='Paste Stride course JSON here (validated against @stride/schema)...'
              value={jsonText}
              onChange={(e) => {
                setJsonText(e.target.value);
                setImportPreview(null);
              }}
            />
            {importError && (
              <div className="pill-target rounded-lg px-3.5 py-2 text-xs font-medium" role="alert">
                {importError}
              </div>
            )}
            {importPreview && (
              <div
                className="rounded-lg p-3.5 text-sm"
                style={{ background: 'var(--done-bg)', color: 'var(--ink)', border: '1px solid var(--done-border)' }}
              >
                <div className="font-semibold">{importPreview.title}</div>
                <div className="text-xs mono mt-1" style={{ color: 'var(--ink-soft)' }}>
                  Valid schema · {importPreview.modules.length} modules ·{' '}
                  {importPreview.modules.reduce((s, m) => s + m.sessions.length, 0)} sessions
                </div>
              </div>
            )}
            <div className="flex flex-wrap items-center gap-2.5">
              <button type="button" onClick={handleValidateJson} className="btn-secondary px-4 text-sm min-h-[44px]">
                Validate JSON
              </button>
              <button
                type="button"
                disabled={!importPreview || busy}
                onClick={handleConfirmImport}
                className="btn-primary px-4 text-sm min-h-[44px]"
              >
                Import course
              </button>
              <button type="button" onClick={() => setShowImport(false)} className="btn-ghost px-3 text-sm min-h-[44px]">
                Cancel
              </button>
            </div>
          </div>
        )}
      </div>

      {courses.length === 0 ? (
        <div className="panel p-8 text-center">
          <FolderOpen size={28} strokeWidth={1.5} className="mx-auto mb-3" style={{ color: 'var(--ink-muted)' }} aria-hidden="true" />
          <h2 className="text-base font-bold mb-1">No courses yet</h2>
          <p className="text-sm max-w-md mx-auto" style={{ color: 'var(--ink-muted)' }}>
            Load the real Koala Sampler 4-week course to explore Instant Resume, the step sequencer, References, and Journal right away.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {courses.map((item) => {
            const c = item.course || item;
            const stats = deriveCourseStats(c);
            const isSelected = c.id === activeCourseId;
            return (
              <div
                key={c.id}
                className="panel p-5 flex flex-col justify-between gap-4"
                style={isSelected ? { borderColor: 'var(--active-dot)' } : undefined}
              >
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <h2 className="text-base font-bold leading-snug">{c.title}</h2>
                    <span className={`text-xs font-semibold px-2.5 py-0.5 rounded-full shrink-0 ${c.status === 'completed' ? 'pill-done' : c.status === 'archived' ? 'pill-up' : 'pill-active'}`}>
                      {c.status}
                    </span>
                  </div>
                  <p className="text-sm mt-1.5 line-clamp-2" style={{ color: 'var(--ink-muted)' }}>
                    {c.description || 'No description yet.'}
                  </p>
                  <div className="mt-3 flex items-center justify-between text-xs mono" style={{ color: 'var(--ink-muted)' }}>
                    <span>
                      {stats.completedSessions}/{stats.totalSessions} sessions · v{c.version}
                    </span>
                    <span>{stats.progressPct}%</span>
                  </div>
                  <div className="mt-1.5 h-1.5 w-full rounded-full overflow-hidden" style={{ background: 'var(--surface-alt)' }}>
                    <div
                      className="h-full rounded-full transition-all duration-200"
                      style={{ width: `${stats.progressPct}%`, background: 'var(--done)' }}
                    />
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t" style={{ borderColor: 'var(--border)' }}>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => onSelectCourse(c.id)}
                      className={`${isSelected ? 'btn-secondary' : 'btn-primary'} px-3.5 text-xs min-h-[40px]`}
                    >
                      {isSelected ? 'Current plan' : 'Open plan'}
                    </button>
                    <button
                      type="button"
                      onClick={() => onExportCourse(c.id, 'md', c.title)}
                      className="btn-ghost px-2.5 text-xs inline-flex items-center gap-1 min-h-[40px]"
                      title="Export Markdown"
                    >
                      <Download size={14} strokeWidth={1.75} aria-hidden="true" />
                      <span>.md</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onExportCourse(c.id, 'json', c.title)}
                      className="btn-ghost px-2.5 text-xs inline-flex items-center gap-1 min-h-[40px]"
                      title="Export JSON backup"
                    >
                      <Download size={14} strokeWidth={1.75} aria-hidden="true" />
                      <span>.json</span>
                    </button>
                  </div>

                  {confirmDeleteId === c.id ? (
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => {
                          setConfirmDeleteId(null);
                          onDeleteCourse(c.id);
                        }}
                        className="pill-target rounded-lg px-2.5 py-1.5 text-xs font-semibold min-h-[36px]"
                      >
                        Confirm delete
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(null)}
                        className="btn-ghost px-2 text-xs min-h-[36px]"
                      >
                        Cancel
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteId(c.id)}
                      className="btn-ghost p-2 min-h-[40px] min-w-[40px] flex items-center justify-center"
                      aria-label={`Delete ${c.title}`}
                      title="Delete course"
                    >
                      <Trash2 size={15} strokeWidth={1.75} aria-hidden="true" />
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
