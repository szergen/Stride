import test from 'node:test';
import assert from 'node:assert/strict';
import {
  StepSequencerPropsSchema,
  ReferenceCardPropsSchema,
  PracticeTimerPropsSchema
} from '@stride/schema';
import {
  buildWidgetDemoConfig,
  createWidgetRegistry,
  registerWidgetsFromModules,
  resolveWidgetConfig
} from '../src/widgets/widgetRegistry.js';

function makeTestRegistry() {
  const registry = createWidgetRegistry();
  const Dummy = () => null;
  registry.register({
    type: 'step-sequencer',
    label: 'Step Sequencer',
    propsSchema: StepSequencerPropsSchema,
    Component: Dummy
  });
  registry.register({
    type: 'reference-card',
    label: 'Reference Card',
    propsSchema: ReferenceCardPropsSchema,
    Component: Dummy
  });
  registry.register({
    type: 'practice-timer',
    label: 'Practice Timer',
    propsSchema: PracticeTimerPropsSchema,
    Component: Dummy
  });
  return registry;
}

test('resolveWidgetConfig renders valid step-sequencer, reference-card, and practice-timer widgets', () => {
  const registry = makeTestRegistry();

  const seqResult = resolveWidgetConfig(
    {
      id: 'w-seq',
      widgetType: 'step-sequencer',
      title: 'Techno 132 BPM',
      props: {
        bpm: 132,
        presetLabel: 'Techno 132 BPM',
        tracks: [{ name: 'Kick', steps: [1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0] }]
      }
    },
    registry
  );
  assert.equal(seqResult.mode, 'render');
  assert.equal(seqResult.widget.type, 'step-sequencer');
  assert.equal(seqResult.props.bpm, 132);

  const refResult = resolveWidgetConfig(
    {
      id: 'w-ref',
      widgetType: 'reference-card',
      props: {
        items: [{ label: 'Sample', value: 'Record sounds onto pads' }]
      }
    },
    registry
  );
  assert.equal(refResult.mode, 'render');
  assert.equal(refResult.props.items.length, 1);

  const timerResult = resolveWidgetConfig(
    {
      id: 'w-timer',
      widgetType: 'practice-timer',
      props: { durationMinutes: 15, label: 'Live FX Jam' }
    },
    registry
  );
  assert.equal(timerResult.mode, 'render');
  assert.equal(timerResult.props.durationMinutes, 15);
});

test('resolveWidgetConfig returns unknown mode for unregistered widgetType without throwing', () => {
  const registry = makeTestRegistry();
  const result = resolveWidgetConfig(
    {
      id: 'w-custom',
      widgetType: 'chord-wheel-v2',
      title: 'Mystery Widget',
      props: { root: 'Am' }
    },
    registry
  );
  assert.equal(result.mode, 'unknown');
  assert.equal(result.widgetType, 'chord-wheel-v2');
  assert.match(result.reason, /chord-wheel-v2/);
});

test('resolveWidgetConfig returns invalid_props mode for malformed known widget props without throwing', () => {
  const registry = makeTestRegistry();
  const badSeq = resolveWidgetConfig(
    {
      id: 'w-bad-seq',
      widgetType: 'step-sequencer',
      props: { bpm: 999, tracks: [{ name: 'Kick', steps: [1, 0] }] }
    },
    registry
  );
  assert.equal(badSeq.mode, 'invalid_props');
  assert.equal(badSeq.widget.type, 'step-sequencer');
  assert.ok(Array.isArray(badSeq.issues));
  assert.ok(badSeq.issues.length > 0);

  const badTimer = resolveWidgetConfig(
    {
      id: 'w-bad-timer',
      widgetType: 'practice-timer',
      props: { durationMinutes: -5 }
    },
    registry
  );
  assert.equal(badTimer.mode, 'invalid_props');

  const missingConfig = resolveWidgetConfig(null, registry);
  assert.equal(missingConfig.mode, 'unknown');
});

test('createWidgetRegistry enforces required definition fields and lists registered widgets', () => {
  const registry = makeTestRegistry();
  assert.equal(registry.list().length, 3);
  assert.ok(registry.get('step-sequencer'));
  assert.equal(registry.get('nonexistent'), null);
  assert.throws(() => registry.register({ type: '', Component: () => null }), /valid widget/i);
});

test('registerWidgetsFromModules registers valid default/named widget exports and ignores invalid entries', () => {
  const registry = createWidgetRegistry();
  const Dummy = () => null;
  const registered = registerWidgetsFromModules(
    {
      './step-sequencer/index.jsx': {
        default: { type: 'step-sequencer', label: 'Step Sequencer', propsSchema: StepSequencerPropsSchema, Component: Dummy }
      },
      './practice-timer/index.jsx': {
        widget: { type: 'practice-timer', label: 'Practice Timer', propsSchema: PracticeTimerPropsSchema, Component: Dummy }
      },
      './ignored/index.jsx': {
        default: { notAWidget: true }
      },
      './empty/index.jsx': null
    },
    registry
  );
  assert.deepEqual(registered, ['step-sequencer', 'practice-timer']);
  assert.equal(registry.list().length, 2);
  assert.ok(registry.get('step-sequencer'));
  assert.ok(registry.get('practice-timer'));
  assert.equal(registry.get('ignored'), null);
});

test('registry preserves optional catalog metadata and buildWidgetDemoConfig produces a renderable config', () => {
  const registry = createWidgetRegistry();
  const Dummy = () => null;
  registry.register({
    type: 'practice-timer',
    label: 'Practice Timer',
    category: 'practice',
    description: 'Countdown clock for focused drills.',
    demoTitle: 'Live FX Jam Timer',
    demoProps: { durationMinutes: 15, label: 'Perform tab jam' },
    propsSchema: PracticeTimerPropsSchema,
    Component: Dummy
  });

  const meta = registry.get('practice-timer');
  assert.equal(meta.category, 'practice');
  assert.equal(meta.description, 'Countdown clock for focused drills.');
  assert.equal(meta.demoTitle, 'Live FX Jam Timer');
  assert.deepEqual(meta.demoProps, { durationMinutes: 15, label: 'Perform tab jam' });

  const config = buildWidgetDemoConfig(meta);
  assert.deepEqual(config, {
    id: 'demo-practice-timer',
    widgetType: 'practice-timer',
    title: 'Live FX Jam Timer',
    props: { durationMinutes: 15, label: 'Perform tab jam' }
  });

  const resolved = resolveWidgetConfig(config, registry);
  assert.equal(resolved.mode, 'render');
  assert.equal(resolved.props.durationMinutes, 15);
});
