import { getCurrentUser } from "@/lib/core/auth"
import { getCurrentPropertyForUser } from "@/lib/core/property"
import { getRoomTypes } from "@/lib/clean/queries"
import { redirect } from "next/navigation"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import Link from "next/link"

export default async function ManagerConfigPage({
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
    redirect("/master")
  }

  const property = await getCurrentPropertyForUser(user.id, propertyId)
  if (!property) {
    redirect("/master")
  }

  const roomTypes = await getRoomTypes(propertyId)

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold">Configuration</h1>
        <p className="text-muted-foreground">
          Manage LETS Clean settings
        </p>
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        {/* Room Types */}
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle>Room Types</CardTitle>
              <Button size="sm" variant="outline">
                Add Type
              </Button>
            </div>
          </CardHeader>
          <CardContent>
            {roomTypes.length === 0 ? (
              <p className="text-sm text-muted-foreground">
                No room types configured
              </p>
            ) : (
              <div className="space-y-2">
                {roomTypes.map((type) => (
                  <div
                    key={type.id}
                    className="flex items-center justify-between p-3 rounded-lg border"
                  >
                    <div>
                      <p className="font-medium">{type.name}</p>
                      <p className="text-sm text-muted-foreground">
                        {type.standard_clean_time_minutes} min standard time
                      </p>
                    </div>
                    <Button size="sm" variant="ghost">
                      Edit
                    </Button>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Checklists */}
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle>Checklists</CardTitle>
              <Button size="sm" variant="outline">
                Add Checklist
              </Button>
            </div>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-muted-foreground">
              Manage checklists by room type
            </p>
            <div className="mt-4 space-y-2">
              {roomTypes.map((type) => (
                <Link
                  key={type.id}
                  href={`/clean/manager/config/checklists?roomType=${type.id}&property=${propertyId}`}
                >
                  <div className="p-3 rounded-lg border hover:bg-accent cursor-pointer">
                    <p className="font-medium">{type.name} Checklists</p>
                  </div>
                </Link>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* Amenities */}
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle>Amenities</CardTitle>
              <Button size="sm" variant="outline">
                Manage
              </Button>
            </div>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-muted-foreground">
              Configure standard amenity quantities by room type
            </p>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}

