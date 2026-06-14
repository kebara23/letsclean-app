import { SupabaseWizard } from "@/components/setup/supabase-wizard"
import { Terminal } from "lucide-react"

export default function SetupPage() {
  return (
    <div className="min-h-screen bg-background px-4 py-12">
      <div className="mx-auto mb-8 max-w-2xl rounded-lg border border-primary/30 bg-primary/5 p-4">
        <div className="flex items-start gap-3">
          <Terminal className="mt-0.5 h-5 w-5 shrink-0 text-primary" />
          <div className="space-y-2 text-sm">
            <p className="font-medium text-foreground">
              Recomendado: usa el wizard en la terminal de Cursor
            </p>
            <p className="text-muted-foreground">
              Configura Supabase, guarda{" "}
              <code className="rounded bg-muted px-1">.env.local</code>, ejecuta
              migraciones e inserta datos automáticamente mientras respondes
              preguntas.
            </p>
            <code className="block rounded-md bg-muted px-3 py-2 text-xs">
              npm run setup
            </code>
          </div>
        </div>
      </div>
      <p className="mx-auto mb-6 max-w-2xl text-center text-sm text-muted-foreground">
        También puedes usar el wizard web abajo ↓
      </p>
      <SupabaseWizard />
    </div>
  )
}
