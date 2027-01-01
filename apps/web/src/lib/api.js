const API_BASE = import.meta.env.VITE_API_URL || '';

export class ApiError extends Error {
  constructor(status, code, message, data = {}) {
    super(message);
    this.status = status;
    this.code = code;
    this.data = data;
  }
}

async function request(path, options = {}) {
  const headers = { ...(options.headers || {}) };
  let body = options.body;
  if (body !== undefined && typeof body !== 'string') {
    headers['Content-Type'] = 'application/json';
    body = JSON.stringify(body);
  }

  const res = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers,
    body,
    credentials: 'include'
  });

  if (options.raw) {
    if (!res.ok) {
      const errData = await res.json().catch(() => ({}));
      throw new ApiError(res.status, errData.code || 'REQUEST_FAILED', errData.error || 'Request failed.', errData);
    }
    return res.text();
  }

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new ApiError(res.status, data.code || 'REQUEST_FAILED', data.error || 'Request failed.', data);
  }
  return data;
}

export const api = {
  me: () => request('/api/auth/me'),
  login: (payload) => request('/api/auth/login', { method: 'POST', body: payload }),
  register: (payload) => request('/api/auth/register', { method: 'POST', body: payload }),
  logout: () => request('/api/auth/logout', { method: 'POST' }),
  quota: () => request('/api/me/quota'),
  listInvites: () => request('/api/invites'),
  createInvite: (payload) => request('/api/invites', { method: 'POST', body: payload }),

  listCourses: () => request('/api/courses'),
  getCourse: (id) => request(`/api/courses/${encodeURIComponent(id)}`),
  createCourse: (payload) => request('/api/courses', { method: 'POST', body: payload }),
  seedKoala: () => request('/api/courses/seed/koala', { method: 'POST' }),
  savePlan: (id, payload) => request(`/api/courses/${encodeURIComponent(id)}/plan`, { method: 'PUT', body: payload }),
  setCourseStatus: (id, status) => request(`/api/courses/${encodeURIComponent(id)}/status`, { method: 'PATCH', body: { status } }),
  deleteCourse: (id) => request(`/api/courses/${encodeURIComponent(id)}`, { method: 'DELETE' }),
  wrapUpSession: (courseId, sessionId, payload) =>
    request(`/api/courses/${encodeURIComponent(courseId)}/sessions/${encodeURIComponent(sessionId)}/wrap-up`, {
      method: 'POST',
      body: payload
    }),
  addArtifact: (courseId, targetId, payload) =>
    request(`/api/courses/${encodeURIComponent(courseId)}/targets/${encodeURIComponent(targetId)}/artifacts`, {
      method: 'POST',
      body: payload
    }),
  removeArtifact: (courseId, targetId, artifactId) =>
    request(
      `/api/courses/${encodeURIComponent(courseId)}/targets/${encodeURIComponent(targetId)}/artifacts/${encodeURIComponent(artifactId)}`,
      { method: 'DELETE' }
    ),
  exportCourse: (courseId, format = 'md') =>
    request(`/api/courses/${encodeURIComponent(courseId)}/export?format=${format}`, { raw: true }),

  listJournal: (courseId, params = {}) => {
    const qs = new URLSearchParams();
    if (params.tag) qs.set('tag', params.tag);
    if (params.q) qs.set('q', params.q);
    if (params.sessionId) qs.set('sessionId', params.sessionId);
    const suffix = qs.toString() ? `?${qs.toString()}` : '';
    return request(`/api/courses/${encodeURIComponent(courseId)}/journal${suffix}`);
  },
  createJournal: (courseId, payload) =>
    request(`/api/courses/${encodeURIComponent(courseId)}/journal`, { method: 'POST', body: payload }),
  updateJournal: (entryId, payload) =>
    request(`/api/journal/${encodeURIComponent(entryId)}`, { method: 'PUT', body: payload }),
  deleteJournal: (entryId) =>
    request(`/api/journal/${encodeURIComponent(entryId)}`, { method: 'DELETE' }),

  runtimeStatus: () => request('/api/runtime/status'),
  generateCoursePreview: (payload) =>
    request('/api/courses/generate-preview', { method: 'POST', body: payload }),

  listConversations: (courseId) =>
    request(`/api/courses/${encodeURIComponent(courseId)}/conversations`),
  createConversation: (courseId, payload = {}) =>
    request(`/api/courses/${encodeURIComponent(courseId)}/conversations`, { method: 'POST', body: payload }),
  getConversationMessages: (conversationId) =>
    request(`/api/conversations/${encodeURIComponent(conversationId)}/messages`),
  deleteConversation: (conversationId) =>
    request(`/api/conversations/${encodeURIComponent(conversationId)}`, { method: 'DELETE' }),

  async streamConversationMessage(conversationId, payload, handlers = {}) {
    const res = await fetch(`${API_BASE}/api/conversations/${encodeURIComponent(conversationId)}/messages`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
      credentials: 'include',
      ...(handlers.signal ? { signal: handlers.signal } : {})
    });

    const contentType = res.headers.get('content-type') || '';
    if (!res.ok || !contentType.includes('text/event-stream')) {
      const errData = await res.json().catch(() => ({}));
      throw new ApiError(res.status, errData.code || 'REQUEST_FAILED', errData.error || 'Request failed.', errData);
    }

    const dispatchBlock = (block) => {
      const lines = block.trim().split('\n');
      if (lines.length === 0 || !lines[0]) return;
      let event = 'message';
      let dataStr = '';
      for (const line of lines) {
        if (line.startsWith('event:')) event = line.slice(6).trim();
        if (line.startsWith('data:')) dataStr += line.slice(5).trim();
      }
      if (!dataStr) return;
      let parsed = dataStr;
      try {
        parsed = JSON.parse(dataStr);
      } catch {
        // keep raw string
      }
      handlers.onEvent?.(event, parsed);
    };

    const reader = res.body.getReader();
    const decoder = new TextDecoder();
    let buffer = '';

    try {
      while (true) {
        const { value, done } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true }).replace(/\r\n/g, '\n');

        const blocks = buffer.split('\n\n');
        buffer = blocks.pop() || '';
        for (const block of blocks) dispatchBlock(block);
      }

      buffer += decoder.decode().replace(/\r\n/g, '\n');
      if (buffer.trim()) dispatchBlock(buffer);
    } finally {
      reader.releaseLock();
    }
  },

  refreshRecap: (courseId) =>
    request(`/api/courses/${encodeURIComponent(courseId)}/recap/refresh`, { method: 'POST' }),
  applyRevision: (courseId, revisionId) =>
    request(
      `/api/courses/${encodeURIComponent(courseId)}/revisions/${encodeURIComponent(revisionId)}/apply`,
      { method: 'POST' }
    ),
  rejectRevision: (courseId, revisionId) =>
    request(
      `/api/courses/${encodeURIComponent(courseId)}/revisions/${encodeURIComponent(revisionId)}/reject`,
      { method: 'POST' }
    ),
  undoRecapRevision: (courseId, revisionId) =>
    request(
      `/api/courses/${encodeURIComponent(courseId)}/revisions/${encodeURIComponent(revisionId)}/undo-recap`,
      { method: 'POST' }
    )
};
