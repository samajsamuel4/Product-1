import { createHash, randomBytes } from 'node:crypto'
import bcrypt from 'bcryptjs'
import { cookies } from 'next/headers'
import { sql, newId } from './db'

const SESSION_COOKIE = 'ic_session'
const SESSION_DAYS = 30

export type User = {
  id: string
  email: string
  name: string
  company_name: string
  ico: string
  dic: string
  iban: string
  plan: string
  trial_ends_at: string
  stripe_customer_id: string | null
  stripe_subscription_id: string | null
}

function hashToken(token: string): string {
  return createHash('sha256').update(token).digest('hex')
}

export async function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, 10)
}

export async function verifyPassword(password: string, hash: string): Promise<boolean> {
  return bcrypt.compare(password, hash)
}

export async function createSession(userId: string): Promise<string> {
  const token = randomBytes(32).toString('hex')
  const id = newId()
  const expires = new Date(Date.now() + SESSION_DAYS * 24 * 60 * 60 * 1000)
  await sql(
    `insert into sessions (id, user_id, token_hash, expires_at) values ($1, $2, $3, $4)`,
    [id, userId, hashToken(token), expires.toISOString()],
  )
  const jar = await cookies()
  jar.set(SESSION_COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
    expires,
  })
  return token
}

export async function destroySession(): Promise<void> {
  const jar = await cookies()
  const token = jar.get(SESSION_COOKIE)?.value
  if (token) {
    await sql(`delete from sessions where token_hash = $1`, [hashToken(token)])
  }
  jar.set(SESSION_COOKIE, '', {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
    maxAge: 0,
  })
}

export async function getCurrentUser(): Promise<User | null> {
  const jar = await cookies()
  const token = jar.get(SESSION_COOKIE)?.value
  if (!token) return null
  const rows = await sql<User & { expires_at: string; email_verified: boolean }>(
    `select u.id, u.email, u.name, u.company_name, u.ico, u.dic, u.iban, u.plan,
            u.trial_ends_at::text, u.stripe_customer_id, u.stripe_subscription_id,
            coalesce(u.email_verified, false) as email_verified,
            s.expires_at::text as expires_at
     from sessions s
     join users u on u.id = s.user_id
     where s.token_hash = $1
     limit 1`,
    [hashToken(token)],
  )
  const row = rows[0]
  if (!row) return null
  if (new Date(row.expires_at).getTime() < Date.now()) {
    await sql(`delete from sessions where token_hash = $1`, [hashToken(token)])
    return null
  }
  // Sessions are useless until e-mail is verified.
  if (!row.email_verified) {
    await sql(`delete from sessions where token_hash = $1`, [hashToken(token)])
    return null
  }
  const { expires_at: _e, email_verified: _v, ...user } = row
  return user
}

export async function requireUser(): Promise<User> {
  const user = await getCurrentUser()
  if (!user) throw new AuthError('unauthorized')
  return user
}

export class AuthError extends Error {
  status = 401
  constructor(message: string) {
    super(message)
    this.name = 'AuthError'
  }
}

/** Free public beta — no paid limits until we turn this off. */
export const FREE_BETA = process.env.FREE_BETA !== '0'

export function planLimit(plan: string): number {
  if (FREE_BETA) return 1000
  if (plan === 'studio') return 60
  if (plan === 'solo') return 15
  return 15 // trial = Solo limits
}

export function isTrialActive(user: User): boolean {
  if (FREE_BETA) return true
  if (user.plan !== 'trial') return true
  return new Date(user.trial_ends_at).getTime() > Date.now()
}
