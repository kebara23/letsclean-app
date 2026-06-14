import { NextResponse } from "next/server"
import { writeFile } from "fs/promises"
import path from "path"
import { z } from "zod"

const saveEnvSchema = z.object({
  url: z.string().url(),
  anonKey: z.string().min(20),
})

export async function POST(request: Request) {
  if (process.env.NODE_ENV !== "development") {
    return NextResponse.json(
      {
        ok: false,
        message:
          "Guardar .env.local solo está disponible en desarrollo. Configura las variables en tu hosting.",
      },
      { status: 403 }
    )
  }

  try {
    const body = await request.json()
    const { url, anonKey } = saveEnvSchema.parse(body)

    const envContent = `# Supabase — generado por el wizard de setup
NEXT_PUBLIC_SUPABASE_URL=${url}
NEXT_PUBLIC_SUPABASE_ANON_KEY=${anonKey}
`

    const envPath = path.join(process.cwd(), ".env.local")
    await writeFile(envPath, envContent, "utf-8")

    return NextResponse.json({
      ok: true,
      message:
        "Archivo .env.local guardado. Reinicia el servidor de desarrollo (Ctrl+C y npm run dev).",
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
            : "No se pudo guardar .env.local",
      },
      { status: 500 }
    )
  }
}
