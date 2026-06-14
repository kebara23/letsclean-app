#!/usr/bin/env node
import readline from "readline"
import { existsSync } from "fs"
import {
  ROOT,
  ENV_PATH,
  MIGRATION_FILES,
  writeEnvLocal,
  loadEnvLocal,
  testConnection,
  verifyTables,
  runSqlFile,
  runSeed,
  createAuthUser,
  testDatabaseConnection,
  extractProjectRef,
} from "./lib/setup-utils.mjs"

const c = {
  reset: "\x1b[0m",
  bold: "\x1b[1m",
  dim: "\x1b[2m",
  green: "\x1b[32m",
  yellow: "\x1b[33m",
  cyan: "\x1b[36m",
  red: "\x1b[31m",
}

function banner() {
  console.log(`
${c.cyan}${c.bold}╔══════════════════════════════════════════════╗
║     LETS Clean — Setup Wizard (Terminal)     ║
╚══════════════════════════════════════════════╝${c.reset}
${c.dim}Configura Supabase paso a paso. Responde las preguntas
y el script guardará archivos y ejecutará SQL por ti.${c.reset}
`)
}

function step(n, title) {
  console.log(`\n${c.bold}${c.cyan}── Paso ${n}: ${title}${c.reset}\n`)
}

function ok(msg) {
  console.log(`${c.green}✓${c.reset} ${msg}`)
}

function warn(msg) {
  console.log(`${c.yellow}!${c.reset} ${msg}`)
}

function err(msg) {
  console.log(`${c.red}✗${c.reset} ${msg}`)
}

function info(msg) {
  console.log(`${c.dim}${msg}${c.reset}`)
}

function createPrompter() {
  const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout,
  })

  const ask = (question, { defaultAnswer = "" } = {}) =>
    new Promise((resolve) => {
      const suffix = defaultAnswer ? ` ${c.dim}(Enter = ${defaultAnswer})${c.reset}` : ""
      rl.question(`${question}${suffix}: `, (answer) => {
        resolve(answer.trim() || defaultAnswer)
      })
    })

  const askYesNo = async (question, defaultYes = true) => {
    const hint = defaultYes ? "S/n" : "s/N"
    const answer = (await ask(`${question} [${hint}]`)).toLowerCase()
    if (!answer) return defaultYes
    return answer === "s" || answer === "si" || answer === "sí" || answer === "y" || answer === "yes"
  }

  const close = () => rl.close()

  return { ask, askYesNo, close }
}

function isValidUrl(url) {
  try {
    const parsed = new URL(url)
    return parsed.hostname.endsWith(".supabase.co")
  } catch {
    return false
  }
}

async function main() {
  banner()

  if (!existsSync(`${ROOT}/node_modules`)) {
    err("Faltan dependencias. Ejecuta primero: npm install")
    process.exit(1)
  }

  const { ask, askYesNo, close } = createPrompter()

  try {
    // ── Paso 1: Credenciales Supabase ─────────────────────────────
    step(1, "Proyecto Supabase")

    info("Crea un proyecto en https://supabase.com/dashboard si aún no tienes uno.")
    info("Luego ve a Settings → API y copia Project URL + anon public key.\n")

    const existing = loadEnvLocal()
    let url = ""
    let anonKey = ""

    if (existing && (await askYesNo("¿Usar credenciales existentes de .env.local?", true))) {
      url = existing.url
      anonKey = existing.anonKey
      ok(`Usando ${url}`)
    } else {
      while (!isValidUrl(url)) {
        url = await ask("Project URL (https://xxxxx.supabase.co)")
        if (!isValidUrl(url)) err("URL inválida. Debe ser https://TU_REF.supabase.co")
      }

      while (anonKey.length < 30) {
        anonKey = await ask("Anon public key")
        if (anonKey.length < 30) err("La anon key parece demasiado corta.")
      }
    }

    info("Probando conexión...")
    const connection = await testConnection(url, anonKey)
    if (!connection.ok) {
      err(connection.message)
      process.exit(1)
    }
    ok(connection.message)

    // ── Paso 2: Service role (opcional, para crear usuario Auth) ───
    step(2, "Service role key (opcional)")

    info("Settings → API → service_role secret key")
    info("Permite crear el usuario de login automáticamente.\n")

    let serviceRoleKey = existing?.serviceRoleKey ?? ""
    const wantServiceRole = await askYesNo("¿Tienes la service_role key para automatizar Auth?", false)

    if (wantServiceRole) {
      while (serviceRoleKey.length < 30) {
        serviceRoleKey = await ask("Service role key")
        if (serviceRoleKey.length < 30) err("Key inválida.")
      }
    }

    writeEnvLocal({ url, anonKey, serviceRoleKey: serviceRoleKey || undefined })
    ok(`Guardado ${ENV_PATH}`)

    // ── Paso 3: Base de datos — migraciones ───────────────────────
    step(3, "Migraciones de base de datos")

    info("Settings → Database → Connection string → URI")
    info("Formato: postgresql://postgres.[ref]:[PASSWORD]@...supabase.com:6543/postgres\n")

    let dbUri = ""
    let migrationsDone = !connection.migrationsNeeded

    if (connection.migrationsNeeded || !(await verifyTables(url, anonKey)).tablesReady) {
      const autoMigrate = await askYesNo("¿Ejecutar migraciones automáticamente desde la terminal?", true)

      if (autoMigrate) {
        while (!dbUri.startsWith("postgresql://")) {
          dbUri = await ask("Database connection string (URI)")
          if (!dbUri.startsWith("postgresql://")) {
            err("Debe empezar con postgresql://")
          }
        }

        info("Probando conexión a PostgreSQL...")
        try {
          await testDatabaseConnection(dbUri)
          ok("Conexión a base de datos OK")
        } catch (e) {
          err(`No se pudo conectar: ${e.message}`)
          info("Verifica la URI y que la contraseña no tenga caracteres sin escapar.")
          process.exit(1)
        }

        for (const file of MIGRATION_FILES) {
          info(`Ejecutando ${file}...`)
          try {
            await runSqlFile(dbUri, file)
            ok(`${file} aplicado`)
          } catch (e) {
            if (e.message?.includes("already exists")) {
              warn(`${file} — algunos objetos ya existían (continuando)`)
            } else {
              throw e
            }
          }
        }
        migrationsDone = true
        ok("Migraciones completadas")
      } else {
        warn("Ejecuta manualmente en Supabase SQL Editor:")
        MIGRATION_FILES.forEach((f) => info(`  • ${f}`))
        await ask("Presiona Enter cuando hayas ejecutado las migraciones")
      }
    } else {
      ok("Las tablas ya existen — migraciones omitidas")
    }

    const tableCheck = await verifyTables(url, anonKey)
    if (!tableCheck.tablesReady) {
      err(`Faltan tablas: ${tableCheck.missingTables.join(", ")}`)
      if (!dbUri) {
        info("Necesitas la Database URI para continuar. Vuelve a ejecutar: npm run setup")
      }
      process.exit(1)
    }
    ok("Todas las tablas requeridas están listas")

    // ── Paso 4: Usuario Auth + seed ───────────────────────────────
    step(4, "Usuario admin y datos iniciales")

    const adminEmail = await ask("Email del admin", "admin@letsclean.dev")
    const adminName = await ask("Nombre del admin", "Admin User")

    if (serviceRoleKey) {
      const adminPassword = await ask("Contraseña del admin (mín. 6 caracteres)")
      if (adminPassword.length < 6) {
        err("Contraseña demasiado corta")
        process.exit(1)
      }

      info("Creando usuario en Supabase Auth...")
      try {
        const user = await createAuthUser(url, serviceRoleKey, {
          email: adminEmail,
          password: adminPassword,
          name: adminName,
        })
        ok(`Usuario Auth creado: ${user.id}`)
      } catch (e) {
        if (e.message.includes("already been registered")) {
          warn(`El usuario ${adminEmail} ya existe en Auth — continuando con seed.`)
        } else {
          throw e
        }
      }
    } else {
      warn("Sin service_role: crea el usuario manualmente en Authentication → Users")
      info(`Usa el mismo email: ${adminEmail} (Auto Confirm ON)\n`)
      await ask("Presiona Enter cuando el usuario Auth exista")
    }

    // Seed data
    if (!dbUri) {
      const wantSeedUri = await askYesNo("¿Pegar Database URI para insertar datos de ejemplo?", true)
      if (wantSeedUri) {
        dbUri = await ask("Database connection string (URI)")
      }
    }

    if (dbUri) {
      info("Insertando hotel de ejemplo, habitaciones y tareas...")
      try {
        await runSeed(dbUri, {
          email: adminEmail,
          name: adminName,
        })
        ok("Datos iniciales insertados")
      } catch (e) {
        if (
          e.message?.includes("duplicate key") ||
          e.message?.includes("already exists") ||
          e.message?.includes("ya aplicado")
        ) {
          warn("Seed ya aplicado o datos parcialmente existentes")
        } else {
          throw e
        }
      }
    } else {
      warn("Seed omitido. Ejecuta el SQL del paso Datos en Supabase SQL Editor.")
      info(`Asegúrate de que v_user_email sea: ${adminEmail}`)
    }

    // ── Paso 5: Resumen ───────────────────────────────────────────
    step(5, "Listo")

    const projectRef = extractProjectRef(url)
    console.log(`
${c.green}${c.bold}Setup completado${c.reset}

  ${c.bold}Archivos${c.reset}
  • ${ENV_PATH}

  ${c.bold}Supabase${c.reset}
  • Proyecto: ${projectRef ?? url}
  • Admin:    ${adminEmail}

  ${c.bold}Próximos pasos${c.reset}
  1. Reinicia el servidor dev (Ctrl+C → npm run dev)
  2. Abre http://localhost:3000/login
  3. Inicia sesión con ${adminEmail}
  4. Verifica: npm run setup:check
`)

    if (!serviceRoleKey) {
      warn("Recuerda la contraseña que configuraste en Supabase Auth.")
    }
  } catch (e) {
    err(e.message ?? String(e))
    process.exit(1)
  } finally {
    close()
  }
}

main()
