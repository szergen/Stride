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
    request(`/api/journal/${encodeURIComponent(entryId)}`, { method: 'DELETE' })
};
