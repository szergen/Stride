import {
  generateCoursePreview,
  listConversations,
  createConversation,
  getConversationDetail,
  deleteConversation,
  runConversationMessageStream,
  refreshCourseRecap,
  applyPendingRevision,
  rejectPendingRevision,
  undoRecapRevision
} from '../services/agents.js';

export async function agentRoutes(app) {
  app.get('/api/runtime/status', { preHandler: [app.requireAuth] }, async () => {
    return app.runtime.getStatus();
  });

  app.post('/api/courses/generate-preview', { preHandler: [app.requireAuth] }, async (req, reply) => {
    const res = await generateCoursePreview(
      app.db,
      app.runtime,
      req.user,
      req.body || {},
      app.config.quotas
    );
    if (!res.ok) {
      return reply.code(res.status).send({
        code: res.code,
        error: res.error,
        ...(res.quota ? { quota: res.quota } : {})
      });
    }
    return { previewCourse: res.previewCourse, usage: res.usage };
  });

  app.get('/api/courses/:id/conversations', { preHandler: [app.requireAuth] }, async (req, reply) => {
    const list = await listConversations(app.db, req.user.id, req.params.id);
    if (!list) return reply.code(404).send({ code: 'NOT_FOUND', error: 'Course not found.' });
    return { conversations: list };
  });

  app.post('/api/courses/:id/conversations', { preHandler: [app.requireAuth] }, async (req, reply) => {
    const res = await createConversation(app.db, req.user.id, req.params.id, req.body || {});
    if (!res.ok) return reply.code(res.status).send({ code: res.code, error: res.error });
    return reply.code(201).send({ conversation: res.conversation });
  });

  app.get('/api/conversations/:conversationId/messages', { preHandler: [app.requireAuth] }, async (req, reply) => {
    const detail = await getConversationDetail(app.db, req.user.id, req.params.conversationId);
    if (!detail) return reply.code(404).send({ code: 'NOT_FOUND', error: 'Conversation not found.' });
    return detail;
  });

  app.delete('/api/conversations/:conversationId', { preHandler: [app.requireAuth] }, async (req, reply) => {
    const res = await deleteConversation(app.db, req.user.id, req.params.conversationId);
    if (!res.ok) return reply.code(res.status).send({ code: res.code, error: res.error });
    return { ok: true };
  });

  app.post('/api/conversations/:conversationId/messages', { preHandler: [app.requireAuth] }, async (req, reply) => {
    let started = false;
    const emit = (event, data) => {
      if (!started) {
        started = true;
        reply.hijack();
        reply.raw.writeHead(200, {
          'Content-Type': 'text/event-stream; charset=utf-8',
          'Cache-Control': 'no-cache, no-transform',
          Connection: 'keep-alive',
          'X-Accel-Buffering': 'no'
        });
      }
      reply.raw.write(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`);
    };

    const res = await runConversationMessageStream({
      db: app.db,
      runtime: app.runtime,
      user: req.user,
      conversationId: req.params.conversationId,
      content: req.body?.content,
      sessionId: req.body?.sessionId || null,
      quotaDefaults: app.config.quotas,
      emit
    });

    if (started) {
      reply.raw.end();
      return reply;
    }

    if (!res.ok) {
      return reply.code(res.status).send({
        code: res.code,
        error: res.error,
        ...(res.quota ? { quota: res.quota } : {})
      });
    }
    return reply.send({ ok: true });
  });

  app.post('/api/courses/:id/recap/refresh', { preHandler: [app.requireAuth] }, async (req, reply) => {
    const res = await refreshCourseRecap(
      app.db,
      app.runtime,
      req.user,
      req.params.id,
      app.config.quotas
    );
    if (!res.ok) {
      return reply.code(res.status).send({
        code: res.code,
        error: res.error,
        ...(res.quota ? { quota: res.quota } : {})
      });
    }
    return { course: res.course, revision: res.revision, usage: res.usage };
  });

  app.post(
    '/api/courses/:id/revisions/:revisionId/apply',
    { preHandler: [app.requireAuth] },
    async (req, reply) => {
      const res = await applyPendingRevision(app.db, req.user.id, req.params.id, req.params.revisionId);
      if (!res.ok) return reply.code(res.status).send({ code: res.code, error: res.error });
      return { course: res.course, revision: res.revision };
    }
  );

  app.post(
    '/api/courses/:id/revisions/:revisionId/reject',
    { preHandler: [app.requireAuth] },
    async (req, reply) => {
      const res = await rejectPendingRevision(app.db, req.user.id, req.params.id, req.params.revisionId);
      if (!res.ok) return reply.code(res.status).send({ code: res.code, error: res.error });
      return { revision: res.revision };
    }
  );

  app.post(
    '/api/courses/:id/revisions/:revisionId/undo-recap',
    { preHandler: [app.requireAuth] },
    async (req, reply) => {
      const res = await undoRecapRevision(app.db, req.user.id, req.params.id, req.params.revisionId);
      if (!res.ok) return reply.code(res.status).send({ code: res.code, error: res.error });
      return { course: res.course, revision: res.revision };
    }
  );
}
