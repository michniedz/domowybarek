const SESSION_KEY = 'domowybarek.session'
const LEGACY_TOKEN_KEY = 'domowybarek.adminToken'
const CACHE_KEY = 'domowybarek.serverCache'

export class ApiError extends Error {
  constructor(message, status = 0) {
    super(message)
    this.name = 'ApiError'
    this.status = status
  }
}

function decodeClaims(token) {
  const payload = String(token || '').split('.')[0]
  if (!payload) return null
  try {
    const normalized = payload.replace(/-/g, '+').replace(/_/g, '/')
    const padded = normalized.padEnd(Math.ceil(normalized.length / 4) * 4, '=')
    return JSON.parse(atob(padded))
  } catch {
    return null
  }
}

function decodeExpiry(token) {
  const claims = decodeClaims(token)
  return typeof claims?.exp === 'number' ? claims.exp : null
}

/** Odczytuje zapisaną sesję (konto użytkownika lub administratora). */
export function readSession() {
  try {
    const raw = localStorage.getItem(SESSION_KEY)
    if (raw) {
      const parsed = JSON.parse(raw)
      if (parsed?.token && parsed?.user) {
        const exp = decodeExpiry(parsed.token)
        if (!exp || Date.now() < exp) return parsed
        localStorage.removeItem(SESSION_KEY)
      }
    }

    // Sesja administratora z poprzedniej wersji aplikacji.
    const legacy = localStorage.getItem(LEGACY_TOKEN_KEY)
    if (legacy) {
      const exp = decodeExpiry(legacy)
      if (!exp || Date.now() < exp) {
        return {
          token: legacy,
          user: { id: 'admin', role: 'admin', name: 'Właściciel', email: '' },
        }
      }
      localStorage.removeItem(LEGACY_TOKEN_KEY)
    }
  } catch {
    // brak dostępu do localStorage — użytkownik po prostu nie jest zalogowany
  }
  return null
}

export function storeSession(session) {
  try {
    localStorage.setItem(SESSION_KEY, JSON.stringify(session))
    localStorage.removeItem(LEGACY_TOKEN_KEY)
  } catch {
    // sesja będzie tylko w pamięci
  }
}

export function clearSession() {
  try {
    localStorage.removeItem(SESSION_KEY)
    localStorage.removeItem(LEGACY_TOKEN_KEY)
  } catch {
    // ignorujemy
  }
}

export function readCache() {
  try {
    const raw = localStorage.getItem(CACHE_KEY)
    if (!raw) return null
    const parsed = JSON.parse(raw)
    if (!Array.isArray(parsed?.recipes) || !Array.isArray(parsed?.drinks)) return null
    return { recipes: parsed.recipes, drinks: parsed.drinks }
  } catch {
    return null
  }
}

export function writeCache(data) {
  try {
    localStorage.setItem(CACHE_KEY, JSON.stringify({ recipes: data.recipes, drinks: data.drinks }))
  } catch {
    // pamięć podręczna jest opcjonalna
  }
}

async function request(path, options) {
  let response
  try {
    response = await fetch(path, options)
  } catch {
    throw new ApiError('Brak połączenia z serwerem.', 0)
  }

  if (!response.ok) {
    let message = 'Błąd serwera.'
    try {
      const body = await response.json()
      if (body?.error) message = body.error
    } catch {
      // odpowiedź bez JSON-a
    }
    throw new ApiError(message, response.status)
  }

  try {
    return await response.json()
  } catch {
    throw new ApiError('Nieprawidłowa odpowiedź serwera.', response.status)
  }
}

export async function fetchData() {
  const body = await request('/api/data', { headers: { accept: 'application/json' } })
  if (!Array.isArray(body?.recipes) || !Array.isArray(body?.drinks)) {
    throw new ApiError('Nieprawidłowy format danych.', 500)
  }
  return { recipes: body.recipes, drinks: body.drinks }
}

export async function pushData(data, token) {
  return request('/api/data', {
    method: 'PUT',
    headers: {
      'content-type': 'application/json',
      accept: 'application/json',
      authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({ recipes: data.recipes, drinks: data.drinks }),
  })
}

function authHeaders(token, json = false) {
  return {
    accept: 'application/json',
    ...(json ? { 'content-type': 'application/json' } : {}),
    authorization: `Bearer ${token}`,
  }
}

function sessionFrom(body) {
  if (!body?.token || !body?.user) throw new ApiError('Serwer nie zwrócił sesji.', 500)
  return { token: body.token, user: body.user }
}

export async function loginAccount({ email, password }) {
  const body = await request('/api/auth/login', {
    method: 'POST',
    headers: { 'content-type': 'application/json', accept: 'application/json' },
    body: JSON.stringify({ email, password }),
  })
  return sessionFrom(body)
}

export async function loginAdmin(password) {
  const body = await request('/api/auth/login', {
    method: 'POST',
    headers: { 'content-type': 'application/json', accept: 'application/json' },
    body: JSON.stringify({ password }),
  })
  return sessionFrom(body)
}

export async function registerAccount({ name, email, password }) {
  const body = await request('/api/auth/register', {
    method: 'POST',
    headers: { 'content-type': 'application/json', accept: 'application/json' },
    body: JSON.stringify({ name, email, password }),
  })
  return sessionFrom(body)
}

export async function fetchBatches(token) {
  const body = await request('/api/batches', { headers: authHeaders(token) })
  if (!Array.isArray(body?.batches)) throw new ApiError('Nieprawidłowy format nastawów.', 500)
  return body.batches
}

export async function createBatch(token, payload) {
  const body = await request('/api/batches', {
    method: 'POST',
    headers: authHeaders(token, true),
    body: JSON.stringify(payload),
  })
  if (!body?.batch) throw new ApiError('Serwer nie zwrócił nastawu.', 500)
  return body.batch
}

export async function updateBatch(token, payload) {
  const body = await request('/api/batches', {
    method: 'PUT',
    headers: authHeaders(token, true),
    body: JSON.stringify(payload),
  })
  if (!body?.batch) throw new ApiError('Serwer nie zwrócił nastawu.', 500)
  return body.batch
}

export async function deleteBatch(token, id) {
  return request(`/api/batches?id=${encodeURIComponent(id)}`, {
    method: 'DELETE',
    headers: authHeaders(token),
  })
}
