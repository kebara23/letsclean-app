import { NextResponse } from "next/server"
import {
  isSupabaseConfigured,
  REQUIRED_TABLES,
} from "@/lib/core/supabase-config"
import { createClient } from "@supabase/supabase-js"

export async function GET() {
  const configured = isSupabaseConfigured()

  if (!configured) {
    return NextResponse.json({
      configured: false,
      tablesReady: false,
      missingTables: [...REQUIRED_TABLES],
    })
  }

  const supabase = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
  )

  const tableChecks = await Promise.all(
    REQUIRED_TABLES.map(async (table) => {
      const { error } = await supabase.from(table).select("*").limit(1)
      return { table, exists: !error }
    })
  )

  const missingTables = tableChecks
    .filter(({ exists }) => !exists)
    .map(({ table }) => table)

  return NextResponse.json({
    configured: true,
    tablesReady: missingTables.length === 0,
    missingTables,
  })
}
