const encoder = new TextEncoder()

export function json(body, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      'content-type': 'application/json; charset=utf-8',
      'cache-control': 'no-store',
      'x-content-type-options': 'nosniff',
    },
  })
}

export function b64urlEncode(bytes) {
  let binary = ''
  const chunkSize = 0x8000
  for (let index = 0; index < bytes.length; index += chunkSize) {
    binary += String.fromCharCode(...bytes.subarray(index, index + chunkSize))
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
}

export function b64urlDecode(value) {
  const normalized = value.replace(/-/g, '+').replace(/_/g, '/')
  const padded = normalized.padEnd(Math.ceil(normalized.length / 4) * 4, '=')
  const binary = atob(padded)
  const bytes = new Uint8Array(binary.length)
  for (let index = 0; index < binary.length; index += 1) {
    bytes[index] = binary.charCodeAt(index)
  }
  return bytes
}

async function sign(secret, payload) {
  const key = await crypto.subtle.importKey(
    'raw',
    encoder.encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign'],
  )
  const signature = await crypto.subtle.sign('HMAC', key, encoder.encode(payload))
  return b64urlEncode(new Uint8Array(signature))
}

function timingSafeEqual(a, b) {
  if (a.length !== b.length) return false
  let diff = 0
  for (let index = 0; index < a.length; index += 1) {
    diff |= a.charCodeAt(index) ^ b.charCodeAt(index)
  }
  return diff === 0
}

async function digest(value) {
  return new Uint8Array(await crypto.subtle.digest('SHA-256', encoder.encode(value)))
}

export async function verifyPassword(candidate, expected) {
  if (!candidate || !expected) return false
  const [a, b] = await Promise.all([digest(candidate), digest(expected)])
  let diff = 0
  for (let index = 0; index < a.length; index += 1) {
    diff |= a[index] ^ b[index]
  }
  return diff === 0
}

const TOKEN_TTL_MS = 30 * 24 * 60 * 60 * 1000
const PASSWORD_ITERATIONS = 60_000

/** Tworzy podpisany token ważny 30 dni. */
export async function createToken(secret, claims = {}) {
  const payload = b64urlEncode(
    encoder.encode(JSON.stringify({ ...claims, exp: Date.now() + TOKEN_TTL_MS })),
  )
  const signature = await sign(secret, payload)
  return `${payload}.${signature}`
}

/** Zwraca dane z tokenu albo null, jeśli token jest nieprawidłowy lub wygasł. */
export async function verifyToken(request, secret) {
  if (!secret) return null

  const header = request.headers.get('authorization') || ''
  if (!header.startsWith('Bearer ')) return null

  const token = header.slice(7).trim()
  const [payload, signature] = token.split('.')
  if (!payload || !signature) return null

  let claims
  try {
    claims = JSON.parse(new TextDecoder().decode(b64urlDecode(payload)))
  } catch {
    return null
  }

  if (!claims || typeof claims.exp !== 'number' || claims.exp < Date.now()) return null

  const expected = await sign(secret, payload)
  return timingSafeEqual(expected, signature) ? claims : null
}

/** Zgodność wsteczna: sprawdza nagłówek Authorization: Bearer <token>. */
export async function verifyRequest(request, secret) {
  return Boolean(await verifyToken(request, secret))
}

/** Normalizuje adres e-mail do porównań i zapisu. */
export function normalizeEmail(value) {
  return String(value ?? '').trim().toLowerCase()
}

/** Sprawdza podstawowy format adresu e-mail. */
export function isValidEmail(email) {
  return /^[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}$/.test(email) && email.length <= 160
}

async function derivePassword(password, salt) {
  const key = await crypto.subtle.importKey(
    'raw',
    encoder.encode(password),
    'PBKDF2',
    false,
    ['deriveBits'],
  )
  const bits = await crypto.subtle.deriveBits(
    {
      name: 'PBKDF2',
      salt,
      iterations: PASSWORD_ITERATIONS,
      hash: 'SHA-256',
    },
    key,
    256,
  )
  return new Uint8Array(bits)
}

/** Tworzy sól i hash hasła (PBKDF2-SHA256). */
export async function hashPassword(password) {
  const salt = crypto.getRandomValues(new Uint8Array(16))
  const hash = await derivePassword(password, salt)
  return { salt: b64urlEncode(salt), hash: b64urlEncode(hash) }
}

/** Porównuje hasło z zapisanym hashem w stałym czasie. */
export async function verifyPasswordHash(password, saltB64, hashB64) {
  if (!password || !saltB64 || !hashB64) return false
  try {
    const salt = b64urlDecode(saltB64)
    const expected = b64urlDecode(hashB64)
    const actual = await derivePassword(password, salt)
    if (actual.length !== expected.length) return false
    let diff = 0
    for (let index = 0; index < actual.length; index += 1) {
      diff |= actual[index] ^ expected[index]
    }
    return diff === 0
  } catch {
    return false
  }
}

/** Krótki, czytelny identyfikator użytkownika / nastawu. */
export function makeId(prefix) {
  const random = crypto.randomUUID?.() ?? `${Math.random().toString(36).slice(2)}`
  return `${prefix}_${random.replace(/-/g, '').slice(0, 16)}`
}
