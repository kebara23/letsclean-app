import { NextResponse } from "next/server"
import { readFile } from "fs/promises"
import path from "path"

const MIGRATION_FILES = [
  {
    id: "001_core_tables",
    name: "Tablas core",
    filename: "001_core_tables.sql",
    description: "Propiedades, habitaciones, usuarios y permisos",
  },
  {
    id: "002_clean_module",
    name: "Módulo LETS Clean",
    filename: "002_clean_module_tables.sql",
    description: "Tareas, checklists, inspecciones y más",
  },
] as const

export async function GET() {
  try {
    const migrations = await Promise.all(
      MIGRATION_FILES.map(async (migration) => {
        const filePath = path.join(
          process.cwd(),
          "supabase/migrations",
          migration.filename
        )
        const sql = await readFile(filePath, "utf-8")
        return { ...migration, sql }
      })
    )

    return NextResponse.json({ ok: true, migrations })
  } catch (error) {
    return NextResponse.json(
      {
        ok: false,
        message:
          error instanceof Error
            ? error.message
            : "No se pudieron cargar las migraciones",
      },
      { status: 500 }
    )
  }
}
