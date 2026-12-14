async function request(path, options = {}) {
  let res;
  try {
    res = await fetch(`/api${path}`, { headers: { 'Content-Type': 'application/json' }, ...options });
  } catch {
    throw new Error('Cannot reach the app. Check that it is running.');
  }
  if (res.status === 204) return null;
  const body = await res.json().catch(() => null);
  if (!res.ok || !body) {
    const error = new Error(body?.message || 'Cannot reach the API. Check that the server is running.');
    error.errors = body?.errors;
    throw error;
  }
  return body;
}

export const money = (n) => `$${n.toLocaleString('en-US', { maximumFractionDigits: 2 })}`;

export const api = {
  summary: () => request('/stats/summary'),
  list: (params) => request(`/resources?${new URLSearchParams(params)}`),
  create: (data) => request('/resources', { method: 'POST', body: JSON.stringify(data) }),
  update: (id, data) => request(`/resources/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
  dismiss: (id) => request(`/resources/${id}/dismiss`, { method: 'PATCH' }),
  remove: (id) => request(`/resources/${id}`, { method: 'DELETE' }),
};