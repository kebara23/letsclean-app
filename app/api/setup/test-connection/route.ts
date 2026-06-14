import { NextResponse } from "next/server"
import { createClient } from "@supabase/supabase-js"
import { z } from "zod"

const testConnectionSchema = z.object({
  url: z.string().url("URL de Supabase inválida"),
  anonKey: z.string().min(20, "La anon key parece inválida"),
})

export async function POST(request: Request) {
  try {
    const body = await request.json()
    const { url, anonKey } = testConnectionSchema.parse(body)

    const supabase = createClient(url, anonKey)
    const { error } = await supabase.from("properties").select("count").limit(1)

    if (error) {
      const message = error.message.toLowerCase()

      if (
        message.includes("does not exist") ||
        message.includes("could not find") ||
        message.includes("schema cache")
      ) {
        return NextResponse.json({
          ok: true,
          connected: true,
          migrationsNeeded: true,
          message:
            "Conexión exitosa. Falta ejecutar las migraciones de base de datos.",
        })
      }

      if (
        message.includes("invalid api key") ||
        message.includes("jwt") ||
        error.code === "PGRST301"
      ) {
        return NextResponse.json(
          {
            ok: false,
            connected: false,
            message: "Credenciales inválidas. Revisa la URL y la anon key.",
          },
          { status: 401 }
        )
      }

      return NextResponse.json({
        ok: true,
        connected: true,
        migrationsNeeded: true,
        message: `Conexión establecida. ${error.message}`,
      })
    }

    return NextResponse.json({
      ok: true,
      connected: true,
      migrationsNeeded: false,
      message: "Conexión exitosa. La base de datos ya tiene tablas configuradas.",
    })
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { ok: false, message: error.errors[0]?.message ?? "Datos inválidos" },
        { status: 400 }
      )
    }

    return NextResponse.json(
      {
        ok: false,
        message:
          error instanceof Error
            ? error.message
            : "No se pudo conectar con Supabase",
      },
      { status: 500 }
    )
  }
}
