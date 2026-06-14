#!/usr/bin/env node
import { existsSync, readFileSync } from "fs"
import { join } from "path"

const root = process.cwd()
const checks = []

function pass(label) {
  checks.push({ label, ok: true })
  console.log(`✅ ${label}`)
}

function fail(label, hint) {
  checks.push({ label, ok: false, hint })
  console.log(`❌ ${label}`)
  if (hint) console.log(`   → ${hint}`)
}

function warn(label, hint) {
  console.log(`⚠️  ${label}`)
  if (hint) console.log(`   → ${hint}`)
}

console.log("\nLETS Clean — verificación de setup local\n")

if (existsSync(join(root, "node_modules"))) {
  pass("Dependencias instaladas (node_modules)")
} else {
  fail("Dependencias instaladas", "Ejecuta: npm install")
}

const envPath = join(root, ".env.local")
if (existsSync(envPath)) {
  const env = readFileSync(envPath, "utf-8")
  const hasUrl = env.includes("NEXT_PUBLIC_SUPABASE_URL=") && !env.includes("TU_PROYECTO")
  const keyLine = env.match(/^NEXT_PUBLIC_SUPABASE_ANON_KEY=(.+)$/m)
  const hasKey = keyLine && keyLine[1].trim().length > 30

  if (hasUrl && hasKey) {
    pass(".env.local con credenciales Supabase")
  } else {
    fail(".env.local", "Completa credenciales con: npm run setup")
  }
} else {
  fail(".env.local existe", "Ejecuta: npm run setup")
}

for (const file of [
  "supabase/migrations/001_core_tables.sql",
  "supabase/migrations/002_clean_module_tables.sql",
  "supabase/seed/001_initial_data.sql",
]) {
  if (existsSync(join(root, file))) {
    pass(`Archivo ${file}`)
  } else {
    fail(`Archivo ${file}`, "Archivo faltante en el repo")
  }
}

const port = process.env.PORT || 3000
const ports = [3000, 3001, 3002]
let status = null

for (const p of ports) {
  try {
    const res = await fetch(`http://localhost:${p}/api/setup/status`)
    if (res.ok) {
      status = await res.json()
      pass(`Servidor dev respondiendo (puerto ${p})`)
      break
    }
  } catch {
    // try next port
  }
}

if (!status) {
  warn("Servidor dev", "Ejecuta: npm run dev")
} else {
  if (status.configured) {
    pass("Supabase configurado (env vars cargadas)")
  } else {
    fail("Supabase configurado", "Reinicia npm run dev después de guardar .env.local")
  }

  if (status.tablesReady) {
    pass("Tablas de base de datos listas")
  } else {
    fail(
      "Tablas de base de datos",
      `Faltan: ${status.missingTables?.join(", ") || "desconocidas"}. Ejecuta migraciones en Supabase SQL Editor`
    )
  }
}

const failed = checks.filter((c) => !c.ok).length
console.log(`\n${failed === 0 ? "Todo listo para desarrollo local." : `${failed} pendiente(s) — revisa docs/TU_PARTE.md`}\n`)
process.exit(failed > 0 ? 1 : 0)
