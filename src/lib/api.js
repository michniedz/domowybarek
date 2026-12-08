const TOKEN_KEY = 'domowybarek.adminToken'
const CACHE_KEY = 'domowybarek.serverCache'

export class ApiError extends Error {
  constructor(message, status = 0) {
    super(message)
    this.name = 'ApiError'
    this.status = status
  }
}

function decodeExpiry(token) {
  const payload = token.split('.')[0]
  if (!payload) return null
  try {
    const normalized = payload.replace(/-/g, '+').replace(/_/g, '/')
    const padded = normalized.padEnd(Math.ceil(normalized.length / 4) * 4, '=')
    const claims = JSON.parse(atob(padded))
    return typeof claims?.exp === 'number' ? claims.exp : null
  } catch {
    return null
  }
}

export function readToken() {
  try {
    const token = localStorage.getItem(TOKEN_KEY)
    if (!token) return null
    const exp = decodeExpiry(token)
    if (exp && Date.now() >= exp) {
      localStorage.removeItem(TOKEN_KEY)
      return null
    }
    return token
  } catch {
    return null
  }
}

export function storeToken(token) {
  try {
    localStorage.setItem(TOKEN_KEY, token)
  } catch {
    // brak dostępu do localStorage — sesja będzie tylko w pamięci
  }
}

export function clearToken() {
  try {
    localStorage.removeItem(TOKEN_KEY)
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
    localStorage.setItem(
      CACHE_KEY,
      JSON.stringify({ recipes: data.recipes, drinks: data.drinks }),
    )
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

export async function login(password) {
  const body = await request('/api/login', {
    method: 'POST',
    headers: { 'content-type': 'application/json', accept: 'application/json' },
    body: JSON.stringify({ password }),
  })
  if (!body?.token) throw new ApiError('Serwer nie zwrócił tokenu.', 500)
  return body.token
}
