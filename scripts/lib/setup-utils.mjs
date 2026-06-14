import { readFileSync, writeFileSync, existsSync } from "fs"
import { join } from "path"
import { createClient } from "@supabase/supabase-js"
import pg from "pg"
import { buildSeedSql as buildSeed, isValidUuid } from "./build-seed-sql.mjs"

export { isValidUuid }

export const ROOT = process.cwd()
export const ENV_PATH = join(ROOT, ".env.local")

export const REQUIRED_TABLES = [
  "properties",
  "users",
  "rooms",
  "room_tasks",
]

export const MIGRATION_FILES = [
  "supabase/migrations/001_core_tables.sql",
  "supabase/migrations/002_clean_module_tables.sql",
]

export const SEED_FILE = "supabase/seed/001_initial_data.sql"

export function extractProjectRef(url) {
  const match = url.match(/https:\/\/([^.]+)\.supabase\.co/)
  return match?.[1] ?? null
}

export function writeEnvLocal({ url, anonKey, serviceRoleKey }) {
  let content = `# Supabase — generado por npm run setup
NEXT_PUBLIC_SUPABASE_URL=${url}
NEXT_PUBLIC_SUPABASE_ANON_KEY=${anonKey}
`
  if (serviceRoleKey) {
    content += `# Solo servidor / scripts — no exponer en el cliente\nSUPABASE_SERVICE_ROLE_KEY=${serviceRoleKey}\n`
  }
  writeFileSync(ENV_PATH, content, "utf-8")
}

export function loadEnvLocal() {
  if (!existsSync(ENV_PATH)) return null
  const env = readFileSync(ENV_PATH, "utf-8")
  const url = env.match(/^NEXT_PUBLIC_SUPABASE_URL=(.+)$/m)?.[1]?.trim()
  const anonKey = env.match(/^NEXT_PUBLIC_SUPABASE_ANON_KEY=(.+)$/m)?.[1]?.trim()
  const serviceRoleKey = env.match(/^SUPABASE_SERVICE_ROLE_KEY=(.+)$/m)?.[1]?.trim()
  if (!url || !anonKey) return null
  return { url, anonKey, serviceRoleKey }
}

export async function testConnection(url, anonKey) {
  const supabase = createClient(url, anonKey)
  const { error } = await supabase.from("properties").select("count").limit(1)

  if (!error) {
    return { ok: true, migrationsNeeded: false, message: "Conexión OK. Tablas detectadas." }
  }

  const msg = error.message.toLowerCase()
  if (
    msg.includes("does not exist") ||
    msg.includes("could not find") ||
    msg.includes("schema cache")
  ) {
    return {
      ok: true,
      migrationsNeeded: true,
      message: "Conexión OK. Faltan migraciones.",
    }
  }

  if (msg.includes("invalid api key") || msg.includes("jwt") || error.code === "PGRST301") {
    return { ok: false, message: "Anon key inválida." }
  }

  return { ok: true, migrationsNeeded: true, message: `Conexión OK. ${error.message}` }
}

export async function verifyTables(url, anonKey) {
  const supabase = createClient(url, anonKey)
  const results = await Promise.all(
    REQUIRED_TABLES.map(async (table) => {
      const { error } = await supabase.from(table).select("*").limit(1)
      return { table, exists: !error }
    })
  )
  const missingTables = results.filter((r) => !r.exists).map((r) => r.table)
  return { tablesReady: missingTables.length === 0, results, missingTables }
}

export async function runSqlFile(connectionString, relativePath) {
  const sql = readFileSync(join(ROOT, relativePath), "utf-8")
  const client = new pg.Client({
    connectionString,
    ssl: { rejectUnauthorized: false },
  })
  await client.connect()
  try {
    await client.query(sql)
  } finally {
    await client.end()
  }
}

export function buildSeedSql({ authUserId, email, name }) {
  return buildSeed(ROOT, { authUserId, email, name })
}

export async function runSeed(connectionString, { email, name }) {
  const sql = buildSeedSql({ email, name })
  const client = new pg.Client({
    connectionString,
    ssl: { rejectUnauthorized: false },
  })
  await client.connect()
  try {
    await client.query(sql)
  } finally {
    await client.end()
  }
}

export async function createAuthUser(url, serviceRoleKey, { email, password, name }) {
  const supabase = createClient(url, serviceRoleKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  })

  const { data, error } = await supabase.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
    user_metadata: { name },
  })

  if (error) {
    throw new Error(error.message)
  }

  return data.user
}

export async function testDatabaseConnection(connectionString) {
  const client = new pg.Client({
    connectionString,
    ssl: { rejectUnauthorized: false },
  })
  await client.connect()
  await client.query("SELECT 1")
  await client.end()
}
