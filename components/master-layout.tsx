"use client"

import { useState, useEffect } from "react"
import Link from "next/link"
import { usePathname, useSearchParams, useRouter } from "next/navigation"
import {
  Home,
  Sparkles,
  Navigation,
  Package,
  Activity,
  Settings,
  Menu,
  X,
  Calendar,
  User,
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"

const modules = [
  { id: "clean", name: "LETS Clean", icon: Sparkles, path: "/clean" },
  { id: "go", name: "LETS Go", icon: Navigation, path: "/go", comingSoon: true },
  { id: "rooms", name: "LETS Rooms", icon: Package, path: "/rooms", comingSoon: true },
  { id: "track", name: "LETS Track", icon: Activity, path: "/track", comingSoon: true },
  { id: "energy", name: "LETS Energy", icon: Settings, path: "/energy", comingSoon: true },
]

export function MasterLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname()
  const searchParams = useSearchParams()
  const router = useRouter()
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [selectedProperty, setSelectedProperty] = useState<string | null>(null)
  const [selectedDate, setSelectedDate] = useState(new Date().toISOString().split("T")[0])

  useEffect(() => {
    const property = searchParams.get("property")
    if (property) {
      setSelectedProperty(property)
    }
  }, [searchParams])

  const updateProperty = (propertyId: string) => {
    const params = new URLSearchParams(searchParams.toString())
    params.set("property", propertyId)
    router.push(`${pathname}?${params.toString()}`)
    setSelectedProperty(propertyId)
  }

  const updateDate = (date: string) => {
    const params = new URLSearchParams(searchParams.toString())
    params.set("date", date)
    router.push(`${pathname}?${params.toString()}`)
    setSelectedDate(date)
  }

  return (
    <div className="min-h-screen bg-background">
      {/* Top Bar */}
      <header className="sticky top-0 z-50 w-full border-b bg-card">
        <div className="flex h-16 items-center px-4">
          <Button
            variant="ghost"
            size="icon"
            className="md:hidden"
            onClick={() => setSidebarOpen(!sidebarOpen)}
          >
            {sidebarOpen ? <X /> : <Menu />}
          </Button>

          <Link href="/master" className="flex items-center gap-2 px-4">
            <Home className="h-6 w-6 text-primary" />
            <span className="text-xl font-bold">LETS</span>
          </Link>

          <div className="ml-auto flex items-center gap-4">
            {/* Property Selector */}
            <select
              value={selectedProperty || ""}
              onChange={(e) => updateProperty(e.target.value)}
              className="h-9 rounded-md border border-input bg-background px-3 text-sm"
            >
              <option value="">Select Property</option>
              {/* TODO: Load from API */}
            </select>

            {/* Date Selector */}
            <input
              type="date"
              value={selectedDate}
              onChange={(e) => updateDate(e.target.value)}
              className="h-9 rounded-md border border-input bg-background px-3 text-sm"
            />

            {/* User Menu */}
            <Button variant="ghost" size="icon">
              <User className="h-5 w-5" />
            </Button>
          </div>
        </div>
      </header>

      <div className="flex">
        {/* Sidebar */}
        <aside
          className={cn(
            "fixed left-0 top-16 z-40 h-[calc(100vh-4rem)] w-64 border-r bg-card transition-transform md:translate-x-0",
            sidebarOpen ? "translate-x-0" : "-translate-x-full"
          )}
        >
          <nav className="flex flex-col gap-1 p-4">
            <Link
              href="/master"
              className={cn(
                "flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors",
                pathname === "/master"
                  ? "bg-primary text-primary-foreground"
                  : "hover:bg-accent"
              )}
            >
              <Home className="h-5 w-5" />
              Master Overview
            </Link>

            {modules.map((module) => {
              const Icon = module.icon
              const isActive = pathname.startsWith(module.path)
              const isComingSoon = module.comingSoon

              return (
                <Link
                  key={module.id}
                  href={isComingSoon ? "#" : module.path}
                  className={cn(
                    "flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors",
                    isActive && !isComingSoon
                      ? "bg-primary text-primary-foreground"
                      : "hover:bg-accent",
                    isComingSoon && "opacity-50 cursor-not-allowed"
                  )}
                  onClick={(e) => isComingSoon && e.preventDefault()}
                >
                  <Icon className="h-5 w-5" />
                  {module.name}
                  {isComingSoon && (
                    <span className="ml-auto text-xs text-muted-foreground">
                      Soon
                    </span>
                  )}
                </Link>
              )
            })}
          </nav>
        </aside>

        {/* Main Content */}
        <main className="flex-1 md:ml-64">
          <div className="p-6">{children}</div>
        </main>
      </div>

      {/* Overlay for mobile */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-30 bg-black/50 md:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}
    </div>
  )
}

