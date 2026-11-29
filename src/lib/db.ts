import { readdir, readFile, mkdir } from 'node:fs/promises'
import path from 'node:path'
import { PGlite } from '@electric-sql/pglite'
import pg from 'pg'

const databaseUrl = process.env.DATABASE_URL?.trim() ?? ''
let pool: pg.Pool | undefined

type GlobalDb = typeof globalThis & {
  __invoiceCopilotPg?: pg.Pool
  __invoiceCopilotPglite?: Promise<PGlite>
}

const g = globalThis as GlobalDb

export async function sql<T = Record<string, unknown>>(
  text: string,
  params: unknown[] = [],
): Promise<T[]> {
  if (databaseUrl !== '') {
    pool ??= g.__invoiceCopilotPg ??= new pg.Pool({ connectionString: databaseUrl, max: 5 })
    return (await pool.query(text, params)).rows as T[]
  }
  g.__invoiceCopilotPglite ??= startLocal().catch((error: unknown) => {
    g.__invoiceCopilotPglite = undefined
    throw error
  })
  return (await (await g.__invoiceCopilotPglite).query<T>(text, params)).rows
}

async function startLocal(): Promise<PGlite> {
  const dataDir = path.join(process.cwd(), 'data', 'pglite')
  await mkdir(dataDir, { recursive: true })
  const db = new PGlite(dataDir)
  const files = (await readdir('migrations').catch(() => []))
    .filter((f) => f.endsWith('.sql'))
    .sort()
  // Track applied migrations in local file DB too.
  await db.exec(
    `create table if not exists schema_migrations (name text primary key, applied_at timestamptz not null default now())`,
  )
  const done = new Set(
    (await db.query<{ name: string }>('select name from schema_migrations')).rows.map((r) => r.name),
  )
  for (const file of files.filter((f) => !done.has(f))) {
    await db.exec(await readFile(`migrations/${file}`, 'utf8'))
    await db.query('insert into schema_migrations (name) values ($1)', [file])
  }
  return db
}

export function newId(): string {
  return crypto.randomUUID()
}
