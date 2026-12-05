// Minimal fetch wrapper. The access token lives only in memory (never in
// localStorage, so XSS cannot exfiltrate a long-lived credential); the
// refresh token is an httpOnly cookie the browser sends to /api/auth only.

let accessToken = null;
let refreshPromise = null;
let onSessionLost = () => {};

export const setAccessToken = (token) => { accessToken = token; };
export const setSessionLostHandler = (fn) => { onSessionLost = fn; };

export class ApiError extends Error {
  constructor(status, body) {
    super(body?.message || `Request failed (${status})`);
    this.status = status;
    this.body = body;
  }
}

async function raw(path, { method = 'GET', body, auth = true } = {}) {
  const headers = { Accept: 'application/json' };
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  if (auth && accessToken) headers.Authorization = `Bearer ${accessToken}`;
  const res = await fetch(`/api${path}`, {
    method,
    headers,
    credentials: 'same-origin',
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const data = res.status === 204 ? null : await res.json().catch(() => null);
  if (!res.ok) throw new ApiError(res.status, data);
  return data;
}

/** Exchange the refresh cookie for a new access token (deduplicated across callers). */
export function refreshSession() {
  refreshPromise ??= raw('/auth/refresh', { method: 'POST', auth: false })
    .then((data) => {
      setAccessToken(data.accessToken);
      return data;
    })
    .finally(() => { refreshPromise = null; });
  return refreshPromise;
}

/** Call the API; on an expired access token, refresh once and retry. */
export async function api(path, options = {}) {
  try {
    return await raw(path, options);
  } catch (err) {
    if (err.status !== 401 || options.auth === false || !accessToken) throw err;
    try {
      await refreshSession();
    } catch {
      setAccessToken(null);
      onSessionLost();
      throw err;
    }
    return raw(path, options);
  }
}
