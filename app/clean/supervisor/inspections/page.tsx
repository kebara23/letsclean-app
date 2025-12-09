import { getCurrentUser } from "@/lib/core/auth"
import { getCurrentPropertyForUser } from "@/lib/core/property"
import { getTasksReadyForInspection } from "@/lib/clean/queries"
import { redirect } from "next/navigation"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import Link from "next/link"
import { format } from "date-fns"
import { Clock } from "lucide-react"

export default async function InspectionsPage({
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

  const tasks = await getTasksReadyForInspection(propertyId)

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold">Inspections</h1>
        <p className="text-muted-foreground">
          Tasks ready for inspection
        </p>
      </div>

      {tasks.length === 0 ? (
        <Card>
          <CardContent className="pt-6">
            <p className="text-center text-muted-foreground">
              No tasks ready for inspection
            </p>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4">
          {tasks.map((task) => {
            const startTime = task.start_time
              ? new Date(task.start_time)
              : null
            const endTime = task.end_time ? new Date(task.end_time) : null
            const elapsed =
              startTime && endTime
                ? Math.round((endTime.getTime() - startTime.getTime()) / 60000)
                : null

            return (
              <Card key={task.id} className="hover:shadow-lg transition-shadow">
                <CardHeader>
                  <div className="flex items-start justify-between">
                    <div>
                      <CardTitle className="text-xl">
                        Room {task.room.room_number}
                      </CardTitle>
                      <p className="text-sm text-muted-foreground mt-1">
                        {task.type}
                      </p>
                    </div>
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="space-y-3">
                    {task.assigned_user && (
                      <div>
                        <p className="text-sm">
                          <span className="text-muted-foreground">Attendant: </span>
                          {task.assigned_user.name}
                        </p>
                      </div>
                    )}
                    {elapsed !== null && (
                      <div className="flex items-center gap-1 text-sm">
                        <Clock className="h-4 w-4 text-muted-foreground" />
                        <span>{elapsed} minutes</span>
                      </div>
                    )}
                    <Link
                      href={`/clean/supervisor/inspections/${task.id}?property=${propertyId}`}
                    >
                      <Button className="w-full">Inspect</Button>
                    </Link>
                  </div>
                </CardContent>
              </Card>
            )
          })}
        </div>
      )}
    </div>
  )
}

