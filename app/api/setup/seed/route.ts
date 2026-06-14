import { NextResponse } from "next/server"
import { readFile } from "fs/promises"
import path from "path"
import {
  buildSeedSql,
  DEFAULT_SEED_EMAIL,
  DEFAULT_SEED_NAME,
  SEED_RELATIVE_PATH,
} from "../../../../scripts/lib/build-seed-sql.mjs"

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url)
    const email = searchParams.get("email")?.trim() || DEFAULT_SEED_EMAIL
    const name = searchParams.get("name")?.trim() || DEFAULT_SEED_NAME

    const filePath = path.join(process.cwd(), SEED_RELATIVE_PATH)
    let sql = await readFile(filePath, "utf-8")
    let ready = false
    let error: string | null = null

    if (!email.includes("@")) {
      error = "Email inválido"
    } else {
      sql = buildSeedSql(process.cwd(), { email, name })
      ready = true
    }

    return NextResponse.json({
      ok: true,
      seed: {
        id: "001_initial_data",
        name: "Datos iniciales",
        filename: "001_initial_data.sql",
        description:
          "Busca tu usuario Auth por email e inserta hotel, habitaciones y tareas.",
        sql,
        ready,
        error,
        defaultEmail: DEFAULT_SEED_EMAIL,
      },
    })
  } catch (err) {
    return NextResponse.json(
      {
        ok: false,
        message:
          err instanceof Error ? err.message : "No se pudo cargar el seed SQL",
      },
      { status: 500 }
    )
  }
}
