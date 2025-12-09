import { getCurrentUser } from "@/lib/core/auth"
import { getPropertiesForUser, getEnabledModulesForUser } from "@/lib/core/property"
import { redirect } from "next/navigation"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Sparkles, Navigation, Package, Activity, Settings } from "lucide-react"
import Link from "next/link"
import { Button } from "@/components/ui/button"

const moduleIcons: Record<string, any> = {
  clean: Sparkles,
  go: Navigation,
  rooms: Package,
  track: Activity,
  energy: Settings,
}

const moduleNames: Record<string, string> = {
  clean: "LETS Clean",
  go: "LETS Go",
  rooms: "LETS Rooms",
  track: "LETS Track",
  energy: "LETS Energy",
}

export default async function MasterPage({
  searchParams,
}: {
  searchParams: { property?: string }
}) {
  const user = await getCurrentUser()
  if (!user) {
    redirect("/login")
  }

  const propertyId = searchParams.property
  if (!propertyId) {
    // Redirect to first property or show property selector
    const properties = await getPropertiesForUser(user.id)
    if (properties.length > 0) {
      redirect(`/master?property=${properties[0].id}`)
    }
  }

  const enabledModules = propertyId
    ? await getEnabledModulesForUser(user.id, propertyId)
    : []

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold">Master Overview</h1>
        <p className="text-muted-foreground">
          Welcome to LETS - Your hospitality management ecosystem
        </p>
      </div>

      {!propertyId ? (
        <Card>
          <CardHeader>
            <CardTitle>Select a Property</CardTitle>
            <CardDescription>
              Please select a property to view modules and data
            </CardDescription>
          </CardHeader>
        </Card>
      ) : (
        <>
          {/* Available Modules */}
          <div>
            <h2 className="text-2xl font-semibold mb-4">Available Modules</h2>
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              {enabledModules.map((module) => {
                const Icon = moduleIcons[module] || Sparkles
                const name = moduleNames[module] || module

                return (
                  <Card key={module} className="hover:shadow-lg transition-shadow">
                    <CardHeader>
                      <div className="flex items-center gap-3">
                        <Icon className="h-8 w-8 text-primary" />
                        <CardTitle>{name}</CardTitle>
                      </div>
                    </CardHeader>
                    <CardContent>
                      <Link href={`/${module}?property=${propertyId}`}>
                        <Button className="w-full">Open Module</Button>
                      </Link>
                    </CardContent>
                  </Card>
                )
              })}
            </div>
          </div>

          {/* Quick KPIs */}
          <div>
            <h2 className="text-2xl font-semibold mb-4">Quick Overview</h2>
            <div className="grid gap-4 md:grid-cols-3">
              <Card>
                <CardHeader>
                  <CardTitle className="text-lg">Rooms Cleaned Today</CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-3xl font-bold">-</p>
                  <p className="text-sm text-muted-foreground">
                    From LETS Clean module
                  </p>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle className="text-lg">Active Modules</CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-3xl font-bold">{enabledModules.length}</p>
                  <p className="text-sm text-muted-foreground">
                    Enabled for this property
                  </p>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle className="text-lg">Property Status</CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-3xl font-bold">Active</p>
                  <p className="text-sm text-muted-foreground">
                    All systems operational
                  </p>
                </CardContent>
              </Card>
            </div>
          </div>
        </>
      )}
    </div>
  )
}

