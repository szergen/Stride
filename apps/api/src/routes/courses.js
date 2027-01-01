import {
  listCourses,
  getCourseDetail,
  createCourse,
  seedKoalaCourse,
  replaceCoursePlan,
  updateCourseStatus,
  deleteCourse,
  wrapUpSession,
  addArtifact,
  removeArtifact,
  exportCourse
} from '../services/courses.js';

export async function courseRoutes(app) {
  app.get('/api/courses', { preHandler: [app.requireAuth] }, async (req) => {
    const list = await listCourses(app.db, req.user.id);
    return { courses: list };
  });

  app.post('/api/courses', { preHandler: [app.requireAuth] }, async (req, reply) => {
    const res = await createCourse(app.db, req.user, req.body || {}, app.config.quotas);
    if (!res.ok) {
      return reply.code(res.status).send({
        code: res.code,
        error: res.error,
        ...(res.quota ? { quota: res.quota } : {})
      });
    }
    return reply.code(201).send({ course: res.course });
  });

  app.post('/api/courses/seed/koala', { preHandler: [app.requireAuth] }, async (req, reply) => {
    const res = await seedKoalaCourse(app.db, req.user, app.config.quotas);
    if (!res.ok) {
      return reply.code(res.status).send({
        code: res.code,
        error: res.error,
        ...(res.quota ? { quota: res.quota } : {})
      });
    }
    return reply.code(201).send({ course: res.course });
  });

  app.get('/api/courses/:id', { preHandler: [app.requireAuth] }, async (req, reply) => {
    const detail = await getCourseDetail(app.db, req.user.id, req.params.id);
    if (!detail) return reply.code(404).send({ code: 'NOT_FOUND', error: 'Course not found.' });
    return detail;
  });

  app.put('/api/courses/:id/plan', { preHandler: [app.requireAuth] }, async (req, reply) => {
    const res = await replaceCoursePlan(app.db, req.user.id, req.params.id, req.body || {});
    if (!res.ok) {
      return reply.code(res.status).send({
        code: res.code,
        error: res.error,
        ...(res.currentVersion ? { currentVersion: res.currentVersion } : {})
      });
    }
    return { course: res.course, revision: res.revision };
  });

  app.patch('/api/courses/:id/status', { preHandler: [app.requireAuth] }, async (req, reply) => {
    const res = await updateCourseStatus(app.db, req.user.id, req.params.id, req.body?.status);
    if (!res.ok) return reply.code(res.status).send({ code: res.code, error: res.error });
    return { course: res.course };
  });

  app.delete('/api/courses/:id', { preHandler: [app.requireAuth] }, async (req, reply) => {
    const res = await deleteCourse(app.db, req.user.id, req.params.id);
    if (!res.ok) return reply.code(res.status).send({ code: res.code, error: res.error });
    return { ok: true };
  });

  app.post(
    '/api/courses/:id/sessions/:sessionId/wrap-up',
    { preHandler: [app.requireAuth] },
    async (req, reply) => {
      const res = await wrapUpSession(
        app.db,
        req.user.id,
        req.params.id,
        req.params.sessionId,
        req.body || {}
      );
      if (!res.ok) return reply.code(res.status).send({ code: res.code, error: res.error });
      return { course: res.course, journalEntry: res.journalEntry };
    }
  );

  app.post(
    '/api/courses/:id/targets/:targetId/artifacts',
    { preHandler: [app.requireAuth] },
    async (req, reply) => {
      const res = await addArtifact(
        app.db,
        req.user.id,
        req.params.id,
        req.params.targetId,
        req.body || {}
      );
      if (!res.ok) return reply.code(res.status).send({ code: res.code, error: res.error });
      return reply.code(201).send({ course: res.course, artifact: res.artifact });
    }
  );

  app.delete(
    '/api/courses/:id/targets/:targetId/artifacts/:artifactId',
    { preHandler: [app.requireAuth] },
    async (req, reply) => {
      const res = await removeArtifact(
        app.db,
        req.user.id,
        req.params.id,
        req.params.targetId,
        req.params.artifactId
      );
      if (!res.ok) return reply.code(res.status).send({ code: res.code, error: res.error });
      return { course: res.course };
    }
  );

  app.get('/api/courses/:id/export', { preHandler: [app.requireAuth] }, async (req, reply) => {
    const format = req.query?.format === 'json' ? 'json' : 'md';
    const exported = await exportCourse(app.db, req.user.id, req.params.id, format);
    if (!exported) return reply.code(404).send({ code: 'NOT_FOUND', error: 'Course not found.' });
    reply
      .header('Content-Type', exported.contentType)
      .header('Content-Disposition', `attachment; filename="${exported.filename}"`);
    return reply.send(exported.body);
  });
}
