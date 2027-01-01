import { z } from 'zod';

const NonEmptyString = z.string().min(1);
const IsoTimestamp = z.string().datetime({ offset: true });
const HttpUrlSchema = z
  .string()
  .url()
  .refine(
    (val) => {
      try {
        const protocol = new URL(val).protocol;
        return protocol === 'http:' || protocol === 'https:';
      } catch {
        return false;
      }
    },
    { message: 'URL must use http or https protocol' }
  );

export const ResourceTypeSchema = z.enum([
  'video',
  'interactive',
  'article',
  'download',
  'tool'
]);

export const ResourceSchema = z.object({
  id: NonEmptyString,
  title: NonEmptyString,
  url: HttpUrlSchema,
  type: ResourceTypeSchema,
  durationHint: z.string().min(1).optional(),
  timestampHint: z.string().min(1).optional(),
  note: z.string().optional()
});

export const DrillOriginSchema = z.enum(['plan', 'agent']);

export const DrillSchema = z.object({
  id: NonEmptyString,
  title: NonEmptyString,
  description: z.string(),
  origin: DrillOriginSchema,
  completed: z.boolean(),
  completedAt: IsoTimestamp.optional()
});

export const StepValueSchema = z.union([z.literal(0), z.literal(1)]);

export const StepSequencerPropsSchema = z.object({
  bpm: z.number().finite().min(40).max(300),
  presetLabel: z.string().min(1).optional(),
  tracks: z
    .array(
      z.object({
        name: NonEmptyString,
        steps: z.array(StepValueSchema).length(16)
      })
    )
    .min(1)
});

export const ReferenceCardPropsSchema = z.object({
  items: z
    .array(
      z.object({
        label: NonEmptyString,
        value: z.string(),
        note: z.string().optional()
      })
    )
    .min(1)
});

export const PracticeTimerPropsSchema = z.object({
  durationMinutes: z.number().finite().min(1).max(240),
  label: z.string().min(1).optional()
});

const BaseWidgetSchema = z.object({
  id: NonEmptyString,
  widgetType: NonEmptyString,
  title: z.string().min(1).optional(),
  props: z.record(z.unknown())
});

export const WidgetConfigSchema = BaseWidgetSchema.superRefine((widget, ctx) => {
  let validator = null;
  if (widget.widgetType === 'step-sequencer') validator = StepSequencerPropsSchema;
  else if (widget.widgetType === 'reference-card') validator = ReferenceCardPropsSchema;
  else if (widget.widgetType === 'practice-timer') validator = PracticeTimerPropsSchema;

  if (!validator) return;

  const result = validator.safeParse(widget.props);
  if (!result.success) {
    for (const issue of result.error.issues) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['props', ...issue.path],
        message: `Invalid ${widget.widgetType} props: ${issue.message}`
      });
    }
  }
});

export const SessionStatusSchema = z.enum([
  'pending',
  'in_progress',
  'completed',
  'archived'
]);

export const SessionSchema = z.object({
  id: NonEmptyString,
  order: z.number().int().min(1),
  label: NonEmptyString,
  title: NonEmptyString,
  estimatedMinutes: z.number().int().positive().optional(),
  goal: z.string().optional(),
  resources: z.array(ResourceSchema),
  exercise: z.string().optional(),
  drills: z.array(DrillSchema),
  widgets: z.array(WidgetConfigSchema),
  status: SessionStatusSchema,
  completedAt: IsoTimestamp.optional()
});

export const MilestoneSchema = z.object({
  id: NonEmptyString,
  title: NonEmptyString,
  moduleId: z.string().min(1).optional(),
  completed: z.boolean(),
  completedAt: IsoTimestamp.optional()
});

export const ArtifactSchema = z.object({
  id: NonEmptyString,
  practiceTargetId: NonEmptyString,
  title: NonEmptyString,
  url: HttpUrlSchema.optional(),
  note: z.string().optional(),
  createdAt: IsoTimestamp
});

export const PracticeTargetScopeSchema = z.enum(['course', 'module']);

export const PracticeTargetSchema = z.object({
  id: NonEmptyString,
  title: NonEmptyString,
  description: z.string().optional(),
  scope: PracticeTargetScopeSchema,
  moduleId: z.string().min(1).optional(),
  completed: z.boolean(),
  completedAt: IsoTimestamp.optional(),
  artifacts: z.array(ArtifactSchema)
});

export const ModuleSchema = z.object({
  id: NonEmptyString,
  order: z.number().int().min(1),
  title: NonEmptyString,
  goal: z.string(),
  summary: z.string().optional(),
  sessions: z.array(SessionSchema),
  milestones: z.array(MilestoneSchema),
  practiceTargets: z.array(PracticeTargetSchema),
  widgets: z.array(WidgetConfigSchema)
});

export const CourseStatusSchema = z.enum(['active', 'completed', 'archived']);
export const CourseSourceTypeSchema = z.enum(['generated', 'markdown', 'gdoc']);

function assertUniqueIds(course, ctx) {
  const seen = new Map();

  const record = (id, path, label) => {
    if (seen.has(id)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path,
        message: `Duplicate id "${id}" detected (${label}; already used by ${seen.get(id)})`
      });
      return;
    }
    seen.set(id, label);
  };

  record(course.id, ['id'], 'course');

  course.overarchingTargets.forEach((target, ti) => {
    record(target.id, ['overarchingTargets', ti, 'id'], `overarchingTarget[${ti}]`);
    target.artifacts.forEach((artifact, ai) => {
      record(
        artifact.id,
        ['overarchingTargets', ti, 'artifacts', ai, 'id'],
        `overarchingTarget[${ti}].artifact[${ai}]`
      );
    });
  });

  course.modules.forEach((mod, mi) => {
    record(mod.id, ['modules', mi, 'id'], `module[${mi}]`);

    mod.widgets.forEach((widget, wi) => {
      record(widget.id, ['modules', mi, 'widgets', wi, 'id'], `module[${mi}].widget[${wi}]`);
    });

    mod.milestones.forEach((ms, msi) => {
      record(ms.id, ['modules', mi, 'milestones', msi, 'id'], `module[${mi}].milestone[${msi}]`);
    });

    mod.practiceTargets.forEach((target, ti) => {
      record(
        target.id,
        ['modules', mi, 'practiceTargets', ti, 'id'],
        `module[${mi}].practiceTarget[${ti}]`
      );
      target.artifacts.forEach((artifact, ai) => {
        record(
          artifact.id,
          ['modules', mi, 'practiceTargets', ti, 'artifacts', ai, 'id'],
          `module[${mi}].practiceTarget[${ti}].artifact[${ai}]`
        );
      });
    });

    mod.sessions.forEach((session, si) => {
      record(session.id, ['modules', mi, 'sessions', si, 'id'], `module[${mi}].session[${si}]`);

      session.resources.forEach((res, ri) => {
        record(
          res.id,
          ['modules', mi, 'sessions', si, 'resources', ri, 'id'],
          `module[${mi}].session[${si}].resource[${ri}]`
        );
      });

      session.drills.forEach((drill, di) => {
        record(
          drill.id,
          ['modules', mi, 'sessions', si, 'drills', di, 'id'],
          `module[${mi}].session[${si}].drill[${di}]`
        );
      });

      session.widgets.forEach((widget, wi) => {
        record(
          widget.id,
          ['modules', mi, 'sessions', si, 'widgets', wi, 'id'],
          `module[${mi}].session[${si}].widget[${wi}]`
        );
      });
    });
  });
}

export const CourseSchema = z
  .object({
    id: NonEmptyString,
    userId: NonEmptyString,
    title: NonEmptyString,
    domain: NonEmptyString,
    description: z.string(),
    status: CourseStatusSchema,
    version: z.number().int().min(1),
    sourceType: CourseSourceTypeSchema,
    sourceRef: z.string().optional(),
    recapLearned: z.string(),
    recapNext: z.string(),
    recapUpdatedAt: IsoTimestamp,
    overarchingTargets: z.array(PracticeTargetSchema),
    modules: z.array(ModuleSchema),
    createdAt: IsoTimestamp,
    updatedAt: IsoTimestamp
  })
  .superRefine(assertUniqueIds);

export const JournalTagSchema = z.enum(['reflection', 'mix-note', 'blocker', 'idea']);

export const JournalEntrySchema = z.object({
  id: NonEmptyString,
  courseId: NonEmptyString,
  sessionId: z.string().min(1).optional(),
  title: z.string().optional(),
  body: NonEmptyString,
  tags: z.array(JournalTagSchema),
  createdAt: IsoTimestamp,
  updatedAt: IsoTimestamp
});

export const ConversationSchema = z.object({
  id: NonEmptyString,
  userId: NonEmptyString,
  courseId: NonEmptyString,
  sessionId: z.string().min(1).optional(),
  agentId: NonEmptyString,
  title: NonEmptyString,
  createdAt: IsoTimestamp,
  updatedAt: IsoTimestamp
});

export const ChatMessageRoleSchema = z.enum(['user', 'assistant', 'tool']);

export const ChatMessageSchema = z.object({
  id: NonEmptyString,
  conversationId: NonEmptyString,
  role: ChatMessageRoleSchema,
  content: z.string(),
  toolCallsJson: z.string().optional(),
  planRevisionId: z.string().min(1).optional(),
  tokenCount: z.number().int().nonnegative().optional(),
  createdAt: IsoTimestamp
});

export const PlanRevisionActorSchema = z.enum(['user', 'agent']);
export const PlanRevisionStatusSchema = z.enum(['applied', 'pending_approval', 'rejected']);

export const PlanRevisionSchema = z.object({
  id: NonEmptyString,
  courseId: NonEmptyString,
  baseVersion: z.number().int().min(1),
  newVersion: z.number().int().min(1),
  actor: PlanRevisionActorSchema,
  agentId: z.string().min(1).optional(),
  rationale: NonEmptyString,
  patchOps: z.array(z.record(z.unknown())),
  previousRecap: z
    .object({
      recapLearned: z.string(),
      recapNext: z.string()
    })
    .optional(),
  status: PlanRevisionStatusSchema,
  createdAt: IsoTimestamp
});

/**
 * Validates a Course object against CourseSchema including unique-ID checks.
 * Throws ZodError on invalid input.
 */
export function validateCourse(input) {
  return CourseSchema.parse(input);
}
