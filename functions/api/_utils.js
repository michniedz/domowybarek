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

/** Tworzy podpisany token ważny 30 dni. */
export async function createToken(secret) {
  const payload = b64urlEncode(
    encoder.encode(JSON.stringify({ exp: Date.now() + 30 * 24 * 60 * 60 * 1000 })),
  )
  const signature = await sign(secret, payload)
  return `${payload}.${signature}`
}

/** Sprawdza nagłówek Authorization: Bearer <token>. */
export async function verifyRequest(request, secret) {
  if (!secret) return false

  const header = request.headers.get('authorization') || ''
  if (!header.startsWith('Bearer ')) return false

  const token = header.slice(7).trim()
  const [payload, signature] = token.split('.')
  if (!payload || !signature) return false

  let claims
  try {
    claims = JSON.parse(new TextDecoder().decode(b64urlDecode(payload)))
  } catch {
    return false
  }

  if (!claims || typeof claims.exp !== 'number' || claims.exp < Date.now()) return false

  const expected = await sign(secret, payload)
  return timingSafeEqual(expected, signature)
}
