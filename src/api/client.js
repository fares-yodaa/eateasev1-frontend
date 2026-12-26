const BASE = (import.meta.env.VITE_API_URL || '') + '/api';
const TOKEN_KEY = 'eatease_token';

export class ApiError extends Error {
  constructor(status, body) {
    super((body && body.error) || `Request failed (${status})`);
    this.status = status;
    this.body = body || {};
    this.details = (body && body.details) || [];
  }

  fieldErrors() {
    const map = {};
    for (const item of this.details) {
      map[item.field] = item.message;
    }
    return map;
  }
}

export const tokenStore = {
  get() {
    return localStorage.getItem(TOKEN_KEY);
  },
  set(token) {
    localStorage.setItem(TOKEN_KEY, token);
  },
  clear() {
    localStorage.removeItem(TOKEN_KEY);
  },
};

let unauthorizedHandler = null;
export function setUnauthorizedHandler(fn) {
  unauthorizedHandler = fn;
}

export async function api(path, options = {}) {
  const method = options.method || 'GET';
  const raw = options.raw || false;
  const token = tokenStore.get();
  const headers = {};

  if (token) {
    headers.Authorization = 'Bearer ' + token;
  }

  const fetchOpts = { method, headers };
  if (options.body !== undefined) {
    headers['Content-Type'] = 'application/json';
    fetchOpts.body = JSON.stringify(options.body);
  }

  let res;
  try {
    res = await fetch(BASE + path, fetchOpts);
  } catch (err) {
    throw new ApiError(0, {
      error: 'Cannot reach the EatEase server. Check your connection and try again.',
    });
  }

  if (raw && res.ok) return res;
  if (res.status === 204) return null;

  let data = null;
  try {
    data = await res.json();
  } catch (e) {
    data = null;
  }

  if (!res.ok) {
    if (res.status === 401 && token && unauthorizedHandler) {
      unauthorizedHandler();
    }
    throw new ApiError(res.status, data);
  }

  return data;
}

export async function download(path, filename) {
  const res = await api(path, { raw: true });
  const blob = await res.blob();
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
}