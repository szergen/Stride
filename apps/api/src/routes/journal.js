import {
  listJournalEntries,
  createJournalEntry,
  updateJournalEntry,
  deleteJournalEntry
} from '../services/journal.js';

export async function journalRoutes(app) {
  app.get('/api/courses/:id/journal', { preHandler: [app.requireAuth] }, async (req, reply) => {
    const res = await listJournalEntries(app.db, req.user.id, req.params.id, req.query || {});
    if (!res.ok) return reply.code(res.status).send({ code: res.code, error: res.error });
    return { entries: res.entries };
  });

  app.post('/api/courses/:id/journal', { preHandler: [app.requireAuth] }, async (req, reply) => {
    const res = await createJournalEntry(app.db, req.user.id, req.params.id, req.body || {});
    if (!res.ok) return reply.code(res.status).send({ code: res.code, error: res.error });
    return reply.code(201).send({ entry: res.entry });
  });

  app.put('/api/journal/:entryId', { preHandler: [app.requireAuth] }, async (req, reply) => {
    const res = await updateJournalEntry(app.db, req.user.id, req.params.entryId, req.body || {});
    if (!res.ok) return reply.code(res.status).send({ code: res.code, error: res.error });
    return { entry: res.entry };
  });

  app.delete('/api/journal/:entryId', { preHandler: [app.requireAuth] }, async (req, reply) => {
    const res = await deleteJournalEntry(app.db, req.user.id, req.params.entryId);
    if (!res.ok) return reply.code(res.status).send({ code: res.code, error: res.error });
    return { ok: true };
  });
}
