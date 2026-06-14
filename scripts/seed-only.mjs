#!/usr/bin/env node
/**
 * Re-ejecuta solo el seed (datos iniciales).
 * Uso: npm run setup:seed
 */
import readline from "readline"
import {
  runSeed,
  testDatabaseConnection,
} from "./lib/setup-utils.mjs"
import { DEFAULT_SEED_EMAIL, DEFAULT_SEED_NAME } from "./lib/build-seed-sql.mjs"

const c = { green: "\x1b[32m", red: "\x1b[31m", reset: "\x1b[0m", dim: "\x1b[2m" }

function ask(question) {
  const rl = readline.createInterface({ input: process.stdin, output: process.stdout })
  return new Promise((resolve) => {
    rl.question(question, (answer) => {
      rl.close()
      resolve(answer.trim())
    })
  })
}

async function main() {
  console.log("\nLETS Clean — insertar datos iniciales (seed)\n")
  console.log(`${c.dim}El usuario Auth debe existir con el mismo email.${c.reset}\n`)

  const email =
    (await ask(`Email del usuario Auth [${DEFAULT_SEED_EMAIL}]: `)) ||
    DEFAULT_SEED_EMAIL
  const name =
    (await ask(`Nombre [${DEFAULT_SEED_NAME}]: `)) || DEFAULT_SEED_NAME

  let dbUri = process.env.SUPABASE_DB_URI ?? ""
  if (!dbUri) {
    console.log(`\n${c.dim}Settings → Database → Connection string → URI${c.reset}`)
    dbUri = await ask("Database connection string (URI): ")
  }

  if (!dbUri.startsWith("postgresql://")) {
    console.error(`${c.red}URI inválida${c.reset}`)
    process.exit(1)
  }

  try {
    await testDatabaseConnection(dbUri)
    await runSeed(dbUri, { email, name })
    console.log(`\n${c.green}✓ Seed insertado correctamente${c.reset}\n`)
  } catch (e) {
    console.error(`\n${c.red}✗ ${e.message}${c.reset}\n`)
    process.exit(1)
  }
}

main()
