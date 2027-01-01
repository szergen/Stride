import { sqliteTable, text, integer, index } from 'drizzle-orm/sqlite-core';

export const users = sqliteTable('users', {
  id: text('id').primaryKey(),
  email: text('email').notNull().unique(),
  passwordHash: text('password_hash').notNull(),
  tier: text('tier').notNull().default('free'),
  createdAt: text('created_at').notNull(),
  updatedAt: text('updated_at').notNull()
});

export const userSessions = sqliteTable(
  'user_sessions',
  {
    id: text('id').primaryKey(),
    userId: text('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    tokenHash: text('token_hash').notNull().unique(),
    expiresAt: text('expires_at').notNull(),
    createdAt: text('created_at').notNull()
  },
  (table) => ({
    userIdx: index('idx_user_sessions_user_id').on(table.userId)
  })
);

export const invites = sqliteTable('invites', {
  id: text('id').primaryKey(),
  code: text('code').notNull().unique(),
  createdByUserId: text('created_by_user_id')
    .notNull()
    .references(() => users.id, { onDelete: 'cascade' }),
  assignedTier: text('assigned_tier').notNull().default('free'),
  maxUses: integer('max_uses').notNull().default(1),
  usedCount: integer('used_count').notNull().default(0),
  expiresAt: text('expires_at'),
  createdAt: text('created_at').notNull()
});

export const userQuotas = sqliteTable('user_quotas', {
  userId: text('user_id')
    .primaryKey()
    .references(() => users.id, { onDelete: 'cascade' }),
  maxCourses: integer('max_courses'),
  monthlyTokenLimit: integer('monthly_token_limit'),
  tokensUsedPeriod: integer('tokens_used_period').notNull().default(0),
  periodResetAt: text('period_reset_at').notNull()
});

export const usageEvents = sqliteTable(
  'usage_events',
  {
    id: text('id').primaryKey(),
    userId: text('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    courseId: text('course_id'),
    agentId: text('agent_id').notNull(),
    inputTokens: integer('input_tokens').notNull().default(0),
    outputTokens: integer('output_tokens').notNull().default(0),
    totalTokens: integer('total_tokens').notNull().default(0),
    createdAt: text('created_at').notNull()
  },
  (table) => ({
    userIdx: index('idx_usage_events_user_id').on(table.userId)
  })
);

export const courses = sqliteTable(
  'courses',
  {
    id: text('id').primaryKey(),
    userId: text('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    title: text('title').notNull(),
    domain: text('domain').notNull(),
    status: text('status').notNull().default('active'),
    version: integer('version').notNull().default(1),
    dataJson: text('data_json').notNull(),
    createdAt: text('created_at').notNull(),
    updatedAt: text('updated_at').notNull()
  },
  (table) => ({
    userIdx: index('idx_courses_user_id').on(table.userId)
  })
);

export const journalEntries = sqliteTable(
  'journal_entries',
  {
    id: text('id').primaryKey(),
    userId: text('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    courseId: text('course_id')
      .notNull()
      .references(() => courses.id, { onDelete: 'cascade' }),
    sessionId: text('session_id'),
    title: text('title'),
    body: text('body').notNull(),
    tagsJson: text('tags_json').notNull().default('[]'),
    createdAt: text('created_at').notNull(),
    updatedAt: text('updated_at').notNull()
  },
  (table) => ({
    courseIdx: index('idx_journal_entries_course_id').on(table.courseId),
    userIdx: index('idx_journal_entries_user_id').on(table.userId)
  })
);

export const planRevisions = sqliteTable(
  'plan_revisions',
  {
    id: text('id').primaryKey(),
    courseId: text('course_id')
      .notNull()
      .references(() => courses.id, { onDelete: 'cascade' }),
    baseVersion: integer('base_version').notNull(),
    newVersion: integer('new_version').notNull(),
    actor: text('actor').notNull(),
    agentId: text('agent_id'),
    rationale: text('rationale').notNull(),
    patchOpsJson: text('patch_ops_json').notNull().default('[]'),
    previousRecapJson: text('previous_recap_json'),
    status: text('status').notNull().default('applied'),
    createdAt: text('created_at').notNull()
  },
  (table) => ({
    courseIdx: index('idx_plan_revisions_course_id').on(table.courseId)
  })
);

export const conversations = sqliteTable(
  'conversations',
  {
    id: text('id').primaryKey(),
    userId: text('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    courseId: text('course_id')
      .notNull()
      .references(() => courses.id, { onDelete: 'cascade' }),
    sessionId: text('session_id'),
    agentId: text('agent_id').notNull(),
    title: text('title').notNull(),
    createdAt: text('created_at').notNull(),
    updatedAt: text('updated_at').notNull()
  },
  (table) => ({
    courseIdx: index('idx_conversations_course_id').on(table.courseId)
  })
);

export const chatMessages = sqliteTable(
  'chat_messages',
  {
    id: text('id').primaryKey(),
    conversationId: text('conversation_id')
      .notNull()
      .references(() => conversations.id, { onDelete: 'cascade' }),
    role: text('role').notNull(),
    content: text('content').notNull(),
    toolCallsJson: text('tool_calls_json'),
    planRevisionId: text('plan_revision_id'),
    tokenCount: integer('token_count'),
    createdAt: text('created_at').notNull()
  },
  (table) => ({
    convIdx: index('idx_chat_messages_conversation_id').on(table.conversationId)
  })
);
