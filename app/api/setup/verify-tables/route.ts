import { NextResponse } from "next/server"
import { readFile } from "fs/promises"
import path from "path"
import { createClient } from "@supabase/supabase-js"
import { z } from "zod"
import { REQUIRED_TABLES } from "@/lib/core/supabase-config"

const verifySchema = z.object({
  url: z.string().url().optional(),
  anonKey: z.string().min(20).optional(),
})

export async function POST(request: Request) {
  try {
    const body = await request.json().catch(() => ({}))
    const parsed = verifySchema.parse(body)

    const url = parsed.url ?? process.env.NEXT_PUBLIC_SUPABASE_URL
    const anonKey = parsed.anonKey ?? process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY

    if (!url || !anonKey) {
      return NextResponse.json(
        { ok: false, message: "Faltan credenciales de Supabase" },
        { status: 400 }
      )
    }

    const supabase = createClient(url, anonKey)

    const results = await Promise.all(
      REQUIRED_TABLES.map(async (table) => {
        const { error } = await supabase.from(table).select("*").limit(1)
        return { table, exists: !error }
      })
    )

    const missingTables = results
      .filter(({ exists }) => !exists)
      .map(({ table }) => table)

    return NextResponse.json({
      ok: true,
      tablesReady: missingTables.length === 0,
      tables: results,
      missingTables,
    })
  } catch (error) {
    return NextResponse.json(
      {
        ok: false,
        message:
          error instanceof Error ? error.message : "Error al verificar tablas",
      },
      { status: 500 }
    )
  }
}
