import { readFileSync } from "fs"
import { join } from "path"

export const DEFAULT_SEED_EMAIL = "admin@letsclean.dev"
export const DEFAULT_SEED_NAME = "Admin User"
export const SEED_RELATIVE_PATH = "supabase/seed/001_initial_data.sql"

export function isValidUuid(value) {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
    value ?? ""
  )
}

export function buildSeedSql(root, { email, name }) {
  const userEmail = email?.trim() || DEFAULT_SEED_EMAIL
  const userName = name?.trim() || DEFAULT_SEED_NAME

  if (!userEmail.includes("@")) {
    throw new Error("Email inválido para el seed")
  }

  let sql = readFileSync(join(root, SEED_RELATIVE_PATH), "utf-8")
  sql = sql.replace(
    `v_user_email TEXT := '${DEFAULT_SEED_EMAIL}'`,
    `v_user_email TEXT := '${userEmail.replace(/'/g, "''")}'`
  )
  sql = sql.replace(
    `v_user_name TEXT := '${DEFAULT_SEED_NAME}'`,
    `v_user_name TEXT := '${userName.replace(/'/g, "''")}'`
  )
  return sql
}
