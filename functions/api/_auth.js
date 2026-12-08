import { verifyToken } from './_utils.js'

/**
 * Odczytuje zalogowaną osobę z nagłówka Authorization.
 * Zwraca { id, role, name, email } albo null.
 */
export async function readAuth(request, env) {
  const secret = env.AUTH_SECRET || env.ADMIN_PASSWORD
  if (!secret) return null

  const claims = await verifyToken(request, secret)
  if (!claims) return null

  if (claims.role === 'admin') {
    return {
      id: claims.sub || 'admin',
      role: 'admin',
      name: claims.name || env.ADMIN_NAME || 'Właściciel',
      email: claims.email || env.ADMIN_EMAIL || '',
    }
  }

  if (claims.role === 'user' && typeof claims.sub === 'string' && claims.sub) {
    return {
      id: claims.sub,
      role: 'user',
      name: claims.name || 'Użytkownik',
      email: claims.email || '',
    }
  }

  // Starsze tokeny administratora nie miały pola role — nadal je akceptujemy.
  return {
    id: 'admin',
    role: 'admin',
    name: env.ADMIN_NAME || 'Właściciel',
    email: env.ADMIN_EMAIL || '',
  }
}

export function isAdmin(auth) {
  return auth?.role === 'admin'
}
