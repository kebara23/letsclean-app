"use client"

import { useCallback, useEffect, useState } from "react"
import Link from "next/link"
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { Button, buttonVariants } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Badge } from "@/components/ui/badge"
import { Textarea } from "@/components/ui/textarea"
import { cn } from "@/lib/utils"
import {
  CheckCircle2,
  Circle,
  Copy,
  ExternalLink,
  Loader2,
  Database,
  KeyRound,
  Rocket,
} from "lucide-react"

const STORAGE_KEY = "letsclean-supabase-setup"

type WizardStep = "welcome" | "credentials" | "save" | "migrations" | "seed" | "done"

type StoredCredentials = {
  url: string
  anonKey: string
}

type Migration = {
  id: string
  name: string
  filename: string
  description: string
  sql: string
}

type TableCheck = {
  table: string
  exists: boolean
}

const STEPS: { id: WizardStep; label: string }[] = [
  { id: "welcome", label: "Inicio" },
  { id: "credentials", label: "Credenciales" },
  { id: "save", label: "Configurar" },
  { id: "migrations", label: "Migraciones" },
  { id: "seed", label: "Datos" },
  { id: "done", label: "Listo" },
]

function loadCredentials(): StoredCredentials {
  if (typeof window === "undefined") {
    return { url: "", anonKey: "" }
  }
  try {
    const raw = sessionStorage.getItem(STORAGE_KEY)
    if (raw) return JSON.parse(raw) as StoredCredentials
  } catch {
    // ignore
  }
  return { url: "", anonKey: "" }
}

function saveCredentials(credentials: StoredCredentials) {
  sessionStorage.setItem(STORAGE_KEY, JSON.stringify(credentials))
}

export function SupabaseWizard() {
  const [step, setStep] = useState<WizardStep>("welcome")
  const [url, setUrl] = useState("")
  const [anonKey, setAnonKey] = useState("")
  const [loading, setLoading] = useState(false)
  const [message, setMessage] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [connectionOk, setConnectionOk] = useState(false)
  const [migrationsNeeded, setMigrationsNeeded] = useState(true)
  const [envSaved, setEnvSaved] = useState(false)
  const [migrations, setMigrations] = useState<Migration[]>([])
  const [activeMigration, setActiveMigration] = useState(0)
  const [seedSql, setSeedSql] = useState("")
  const [seedEmail, setSeedEmail] = useState("admin@letsclean.dev")
  const [seedName, setSeedName] = useState("Admin User")
  const [seedReady, setSeedReady] = useState(false)
  const [seedError, setSeedError] = useState<string | null>(null)
  const [tableChecks, setTableChecks] = useState<TableCheck[]>([])
  const [copiedId, setCopiedId] = useState<string | null>(null)

  useEffect(() => {
    const stored = loadCredentials()
    setUrl(stored.url)
    setAnonKey(stored.anonKey)

    fetch("/api/setup/status")
      .then((res) => res.json())
      .then((data) => {
        if (data.configured && data.tablesReady) {
          setStep("done")
          setConnectionOk(true)
          setEnvSaved(true)
          setMigrationsNeeded(false)
        } else if (data.configured) {
          setStep("migrations")
          setConnectionOk(true)
          setEnvSaved(true)
        }
      })
      .catch(() => {})
  }, [])

  useEffect(() => {
    if (step === "migrations" && migrations.length === 0) {
      fetch("/api/setup/migrations")
        .then((res) => res.json())
        .then((data) => {
          if (data.ok) setMigrations(data.migrations)
        })
        .catch(() => {})
    }
  }, [step, migrations.length])

  useEffect(() => {
    if (step !== "seed") return

    const params = new URLSearchParams()
    if (seedEmail) params.set("email", seedEmail)
    if (seedName) params.set("name", seedName)

    fetch(`/api/setup/seed?${params.toString()}`)
      .then((res) => res.json())
      .then((data) => {
        if (data.ok) {
          setSeedSql(data.seed.sql)
          setSeedReady(data.seed.ready)
          setSeedError(data.seed.error)
        }
      })
      .catch(() => {})
  }, [step, seedEmail, seedName])

  const persistCredentials = useCallback(() => {
    saveCredentials({ url, anonKey })
  }, [url, anonKey])

  async function handleTestConnection() {
    setLoading(true)
    setError(null)
    setMessage(null)
    persistCredentials()

    try {
      const res = await fetch("/api/setup/test-connection", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url, anonKey }),
      })
      const data = await res.json()

      if (!data.ok) {
        setError(data.message)
        setConnectionOk(false)
        return
      }

      setConnectionOk(true)
      setMigrationsNeeded(data.migrationsNeeded ?? false)
      setMessage(data.message)
    } catch {
      setError("Error de red al probar la conexión")
    } finally {
      setLoading(false)
    }
  }

  async function handleSaveEnv() {
    setLoading(true)
    setError(null)
    setMessage(null)
    persistCredentials()

    try {
      const res = await fetch("/api/setup/save-env", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url, anonKey }),
      })
      const data = await res.json()

      if (!data.ok) {
        setError(data.message)
        return
      }

      setEnvSaved(true)
      setMessage(data.message)
    } catch {
      setError("No se pudo guardar la configuración")
    } finally {
      setLoading(false)
    }
  }

  async function handleVerifyTables() {
    setLoading(true)
    setError(null)
    setMessage(null)

    try {
      const res = await fetch("/api/setup/verify-tables", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url, anonKey }),
      })
      const data = await res.json()

      if (!data.ok) {
        setError(data.message)
        return
      }

      setTableChecks(data.tables)
      if (data.tablesReady) {
        setMigrationsNeeded(false)
        setMessage("Todas las tablas están listas.")
      } else {
        setMessage(
          `Faltan tablas: ${data.missingTables.join(", ")}. Ejecuta las migraciones en Supabase.`
        )
      }
    } catch {
      setError("Error al verificar las tablas")
    } finally {
      setLoading(false)
    }
  }

  async function copySql(migration: Migration) {
    await navigator.clipboard.writeText(migration.sql)
    setCopiedId(migration.id)
    setTimeout(() => setCopiedId(null), 2000)
  }

  async function copySeedSql() {
    if (!seedSql || !seedReady) return
    await navigator.clipboard.writeText(seedSql)
    setCopiedId("seed")
    setTimeout(() => setCopiedId(null), 2000)
  }

  const stepIndex = STEPS.findIndex((s) => s.id === step)

  return (
    <div className="mx-auto w-full max-w-2xl space-y-6">
      <div className="text-center">
        <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-primary/10">
          <Database className="h-7 w-7 text-primary" />
        </div>
        <h1 className="text-3xl font-bold tracking-tight">
          Conectar Supabase
        </h1>
        <p className="mt-2 text-muted-foreground">
          Configura tu base de datos para LETS en unos minutos
        </p>
      </div>

      <nav className="flex items-center justify-between gap-1 px-2">
        {STEPS.map((s, i) => {
          const done = i < stepIndex
          const active = s.id === step
          return (
            <div key={s.id} className="flex flex-1 flex-col items-center gap-1">
              <div
                className={cn(
                  "flex h-8 w-8 items-center justify-center rounded-full border-2 text-xs font-medium transition-colors",
                  done && "border-primary bg-primary text-primary-foreground",
                  active && !done && "border-primary text-primary",
                  !done && !active && "border-muted-foreground/30 text-muted-foreground"
                )}
              >
                {done ? <CheckCircle2 className="h-4 w-4" /> : i + 1}
              </div>
              <span
                className={cn(
                  "hidden text-[10px] sm:block",
                  active ? "font-medium text-foreground" : "text-muted-foreground"
                )}
              >
                {s.label}
              </span>
            </div>
          )
        })}
      </nav>

      <Card>
        {step === "welcome" && (
          <>
            <CardHeader>
              <CardTitle>Bienvenido al asistente de setup</CardTitle>
              <CardDescription>
                Necesitas una cuenta gratuita en Supabase para almacenar datos de
                hoteles, habitaciones y tareas de limpieza.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <ol className="list-inside list-decimal space-y-3 text-sm text-muted-foreground">
                <li>Crea un proyecto en Supabase (si aún no tienes uno)</li>
                <li>Copia la URL del proyecto y la anon key</li>
                <li>Prueba la conexión desde esta app</li>
                <li>Ejecuta las migraciones SQL en el panel de Supabase</li>
              </ol>
              <p className="text-center text-xs text-muted-foreground">
                Checklist de lo que haces tú en Supabase: docs/TU_PARTE.md
              </p>
              <a
                href="https://supabase.com/dashboard/projects"
                target="_blank"
                rel="noopener noreferrer"
                className={cn(buttonVariants({ variant: "outline" }), "w-full")}
              >
                Abrir Supabase Dashboard
                <ExternalLink className="ml-2 h-4 w-4" />
              </a>
            </CardContent>
            <CardFooter>
              <Button className="w-full" onClick={() => setStep("credentials")}>
                Comenzar
              </Button>
            </CardFooter>
          </>
        )}

        {step === "credentials" && (
          <>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <KeyRound className="h-5 w-5" />
                Credenciales de Supabase
              </CardTitle>
              <CardDescription>
                En Supabase: Settings → API → Project URL y anon public key
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="supabase-url">Project URL</Label>
                <Input
                  id="supabase-url"
                  placeholder="https://xxxxx.supabase.co"
                  value={url}
                  onChange={(e) => setUrl(e.target.value.trim())}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="supabase-anon-key">Anon public key</Label>
                <Input
                  id="supabase-anon-key"
                  type="password"
                  placeholder="eyJhbGciOiJIUzI1NiIs..."
                  value={anonKey}
                  onChange={(e) => setAnonKey(e.target.value.trim())}
                />
              </div>

              {message && (
                <p className="rounded-md bg-primary/10 px-3 py-2 text-sm text-primary">
                  {message}
                </p>
              )}
              {error && (
                <p className="rounded-md bg-destructive/10 px-3 py-2 text-sm text-destructive">
                  {error}
                </p>
              )}

              {connectionOk && (
                <Badge variant="outline" className="border-primary text-primary">
                  <CheckCircle2 className="mr-1 h-3 w-3" />
                  Conexión verificada
                </Badge>
              )}
            </CardContent>
            <CardFooter className="flex gap-2">
              <Button variant="outline" onClick={() => setStep("welcome")}>
                Atrás
              </Button>
              <Button
                variant="secondary"
                className="flex-1"
                disabled={!url || !anonKey || loading}
                onClick={handleTestConnection}
              >
                {loading ? (
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                ) : null}
                Probar conexión
              </Button>
              <Button
                className="flex-1"
                disabled={!connectionOk}
                onClick={() => setStep("save")}
              >
                Siguiente
              </Button>
            </CardFooter>
          </>
        )}

        {step === "save" && (
          <>
            <CardHeader>
              <CardTitle>Guardar configuración</CardTitle>
              <CardDescription>
                Guardamos tus credenciales en{" "}
                <code className="rounded bg-muted px-1 text-xs">.env.local</code>{" "}
                para que la app pueda conectarse.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="rounded-lg border bg-muted/50 p-4 font-mono text-xs">
                <p>NEXT_PUBLIC_SUPABASE_URL={url || "..."}</p>
                <p>NEXT_PUBLIC_SUPABASE_ANON_KEY=••••••••</p>
              </div>

              {message && (
                <p className="rounded-md bg-primary/10 px-3 py-2 text-sm text-primary">
                  {message}
                </p>
              )}
              {error && (
                <p className="rounded-md bg-destructive/10 px-3 py-2 text-sm text-destructive">
                  {error}
                </p>
              )}

              {envSaved && (
                <div className="rounded-md border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-900">
                  Reinicia el servidor de desarrollo después de guardar:{" "}
                  <code className="text-xs">Ctrl+C</code> y luego{" "}
                  <code className="text-xs">npm run dev</code>
                </div>
              )}
            </CardContent>
            <CardFooter className="flex gap-2">
              <Button variant="outline" onClick={() => setStep("credentials")}>
                Atrás
              </Button>
              <Button
                className="flex-1"
                disabled={loading || envSaved}
                onClick={handleSaveEnv}
              >
                {loading ? (
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                ) : null}
                {envSaved ? "Guardado" : "Guardar .env.local"}
              </Button>
              <Button
                className="flex-1"
                disabled={!envSaved}
                onClick={() => setStep("migrations")}
              >
                Siguiente
              </Button>
            </CardFooter>
          </>
        )}

        {step === "migrations" && (
          <>
            <CardHeader>
              <CardTitle>Migraciones de base de datos</CardTitle>
              <CardDescription>
                Copia y ejecuta cada script en el SQL Editor de Supabase (en orden).
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <a
                href="https://supabase.com/dashboard/project/_/sql/new"
                target="_blank"
                rel="noopener noreferrer"
                className={cn(buttonVariants({ variant: "outline" }), "w-full")}
              >
                Abrir SQL Editor en Supabase
                <ExternalLink className="ml-2 h-4 w-4" />
              </a>

              {migrations.length > 0 && (
                <>
                  <div className="flex gap-2">
                    {migrations.map((m, i) => (
                      <Button
                        key={m.id}
                        size="sm"
                        variant={activeMigration === i ? "default" : "outline"}
                        onClick={() => setActiveMigration(i)}
                      >
                        {i + 1}. {m.name}
                      </Button>
                    ))}
                  </div>

                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <p className="text-sm text-muted-foreground">
                        {migrations[activeMigration]?.description}
                      </p>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => copySql(migrations[activeMigration])}
                      >
                        {copiedId === migrations[activeMigration]?.id ? (
                          <>
                            <CheckCircle2 className="mr-1 h-3 w-3" />
                            Copiado
                          </>
                        ) : (
                          <>
                            <Copy className="mr-1 h-3 w-3" />
                            Copiar SQL
                          </>
                        )}
                      </Button>
                    </div>
                    <Textarea
                      readOnly
                      className="min-h-[200px] font-mono text-xs"
                      value={migrations[activeMigration]?.sql ?? ""}
                    />
                  </div>
                </>
              )}

              {tableChecks.length > 0 && (
                <div className="space-y-2">
                  <p className="text-sm font-medium">Estado de tablas</p>
                  <div className="grid grid-cols-2 gap-2">
                    {tableChecks.map(({ table, exists }) => (
                      <div
                        key={table}
                        className="flex items-center gap-2 rounded-md border px-3 py-2 text-sm"
                      >
                        {exists ? (
                          <CheckCircle2 className="h-4 w-4 text-primary" />
                        ) : (
                          <Circle className="h-4 w-4 text-muted-foreground" />
                        )}
                        {table}
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {message && (
                <p className="rounded-md bg-primary/10 px-3 py-2 text-sm text-primary">
                  {message}
                </p>
              )}
              {error && (
                <p className="rounded-md bg-destructive/10 px-3 py-2 text-sm text-destructive">
                  {error}
                </p>
              )}
            </CardContent>
            <CardFooter className="flex gap-2">
              <Button variant="outline" onClick={() => setStep("save")}>
                Atrás
              </Button>
              <Button
                variant="secondary"
                className="flex-1"
                disabled={loading}
                onClick={handleVerifyTables}
              >
                {loading ? (
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                ) : null}
                Verificar tablas
              </Button>
              <Button
                className="flex-1"
                onClick={() => setStep("seed")}
              >
                Siguiente
              </Button>
            </CardFooter>
          </>
        )}

        {step === "seed" && (
          <>
            <CardHeader>
              <CardTitle>Datos iniciales y usuario Auth</CardTitle>
              <CardDescription>
                Crea un usuario Auth con el mismo email y ejecuta el SQL generado.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <ol className="list-inside list-decimal space-y-2 text-sm text-muted-foreground">
                <li>
                  Crea un usuario en{" "}
                  <strong>Authentication → Users → Add user</strong> (Auto Confirm ON)
                </li>
                <li>Usa el mismo email abajo — el SQL busca el UUID automáticamente</li>
                <li>Copia el SQL y ejecútalo en SQL Editor</li>
              </ol>

              <div className="grid gap-3 sm:grid-cols-2">
                <div className="space-y-2 sm:col-span-2">
                  <Label htmlFor="seed-email">Email del usuario Auth *</Label>
                  <Input
                    id="seed-email"
                    type="email"
                    value={seedEmail}
                    onChange={(e) => setSeedEmail(e.target.value.trim())}
                  />
                </div>
                <div className="space-y-2 sm:col-span-2">
                  <Label htmlFor="seed-name">Nombre</Label>
                  <Input
                    id="seed-name"
                    value={seedName}
                    onChange={(e) => setSeedName(e.target.value.trim())}
                  />
                </div>
              </div>

              {seedError && (
                <p className="rounded-md bg-destructive/10 px-3 py-2 text-sm text-destructive">
                  {seedError}
                </p>
              )}
              {seedReady && (
                <Badge variant="outline" className="border-primary text-primary">
                  <CheckCircle2 className="mr-1 h-3 w-3" />
                  SQL listo para ejecutar
                </Badge>
              )}

              <a
                href="https://supabase.com/dashboard/project/_/auth/users"
                target="_blank"
                rel="noopener noreferrer"
                className={cn(buttonVariants({ variant: "outline" }), "w-full")}
              >
                Abrir usuarios Auth en Supabase
                <ExternalLink className="ml-2 h-4 w-4" />
              </a>

              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <p className="text-sm text-muted-foreground">
                    Seed: hotel, habitaciones, tareas y permisos
                  </p>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={copySeedSql}
                    disabled={!seedReady}
                  >
                    {copiedId === "seed" ? (
                      <>
                        <CheckCircle2 className="mr-1 h-3 w-3" />
                        Copiado
                      </>
                    ) : (
                      <>
                        <Copy className="mr-1 h-3 w-3" />
                        Copiar SQL
                      </>
                    )}
                  </Button>
                </div>
                <Textarea
                  readOnly
                  className="min-h-[220px] font-mono text-xs"
                  value={seedSql}
                />
              </div>
              <p className="text-xs text-muted-foreground">
                O en terminal: <code className="rounded bg-muted px-1">npm run setup:seed</code>
              </p>
            </CardContent>
            <CardFooter className="flex gap-2">
              <Button variant="outline" onClick={() => setStep("migrations")}>
                Atrás
              </Button>
              <Button className="flex-1" onClick={() => setStep("done")}>
                Siguiente
              </Button>
            </CardFooter>
          </>
        )}

        {step === "done" && (
          <>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Rocket className="h-5 w-5 text-primary" />
                ¡Supabase conectado!
              </CardTitle>
              <CardDescription>
                Tu app está lista para usar la base de datos. Sigue con el login
                y la configuración inicial de datos.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-3 text-sm text-muted-foreground">
              <p>Verifica el setup local:</p>
              <code className="block rounded-md bg-muted px-3 py-2 text-xs">
                npm run setup:check
              </code>
              <p className="pt-2">Luego inicia sesión con el usuario que creaste en Auth.</p>
            </CardContent>
            <CardFooter className="flex gap-2">
              <Link
                href="/setup"
                className={buttonVariants({ variant: "outline" })}
              >
                Revisar setup
              </Link>
              <Link
                href="/login"
                className={cn(buttonVariants(), "flex-1")}
              >
                Ir al login
              </Link>
            </CardFooter>
          </>
        )}
      </Card>
    </div>
  )
}
