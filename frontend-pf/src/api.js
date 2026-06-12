// Tiny fetch wrapper for the MOH FastAPI backend.
export const api = (path, opts) =>
  fetch(`/api/v1${path}`, opts).then((r) => (r.ok ? r.json() : Promise.reject(r.status)))

export const post = (path, body) =>
  api(path, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body || {}) })

export const put = (path, body) =>
  api(path, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body || {}) })

export const del = (path) => api(path, { method: 'DELETE' })

export const sevColor = (s) =>
  ({ CRITICAL: 'red', WARNING: 'gold', INFO: 'blue' }[String(s).toUpperCase()] || 'grey')

export const verdictClass = (v) =>
  v === 'HEALTHY' ? 'healthy' : v === 'WARNING' ? 'warning' : 'critical'

export const lightColor = (l) => ({ green: 'green', amber: 'gold', red: 'red' }[l] || 'grey')
