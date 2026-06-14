import { getCurrentUser } from "@/lib/core/auth"
import { getCurrentPropertyForUser } from "@/lib/core/property"
import { getRoomTasksForDay } from "@/lib/clean/queries"
import { redirect } from "next/navigation"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import Link from "next/link"
import { format } from "date-fns"

const statusGroups = [
  "pending",
  "in_progress",
  "ready_for_inspection",
  "approved",
  "redo",
]

const statusLabels: Record<string, string> = {
  pending: "Pending",
  in_progress: "In Progress",
  ready_for_inspection: "Ready for Inspection",
  approved: "Approved",
  redo: "Redo",
}

const typeLabels: Record<string, string> = {
  checkout: "Checkout",
  stayover: "Stayover",
  arrival: "Arrival",
  deep_clean: "Deep Clean",
  special: "Special",
}

export default async function SupervisorTodayPage({
  searchParams,
}: {
  searchParams: { property?: string; date?: string }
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

  const date = searchParams.date || new Date().toISOString().split("T")[0]
  const tasks = await getRoomTasksForDay(propertyId, date)

  // Group tasks by status
  const tasksByStatus = statusGroups.reduce((acc, status) => {
    acc[status] = tasks.filter((t) => t.status === status)
    return acc
  }, {} as Record<string, typeof tasks>)

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold">Today&apos;s Overview</h1>
        <p className="text-muted-foreground">
          {format(new Date(date), "EEEE, MMMM d, yyyy")}
        </p>
      </div>

      {/* Kanban Board */}
      <div className="grid gap-4 md:grid-cols-5">
        {statusGroups.map((status) => {
          const statusTasks = tasksByStatus[status] || []
          return (
            <div key={status} className="space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="font-semibold">{statusLabels[status]}</h3>
                <Badge variant="secondary">{statusTasks.length}</Badge>
              </div>
              <div className="space-y-2">
                {statusTasks.map((task) => (
                  <Card
                    key={task.id}
                    className="hover:shadow-md transition-shadow cursor-pointer"
                  >
                    <Link
                      href={`/clean/supervisor/tasks/${task.id}?property=${propertyId}`}
                    >
                      <CardContent className="p-4">
                        <div className="space-y-2">
                          <div className="flex items-start justify-between">
                            <span className="font-semibold">
                              Room {task.room.room_number}
                            </span>
                            {task.priority > 0 && (
                              <Badge variant="destructive">High</Badge>
                            )}
                          </div>
                          <p className="text-sm text-muted-foreground">
                            {typeLabels[task.type] || task.type}
                          </p>
                          {task.assigned_user && (
                            <p className="text-xs text-muted-foreground">
                              {task.assigned_user.name}
                            </p>
                          )}
                          {task.start_time && (
                            <p className="text-xs text-muted-foreground">
                              Started: {format(new Date(task.start_time), "h:mm a")}
                            </p>
                          )}
                        </div>
                      </CardContent>
                    </Link>
                  </Card>
                ))}
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}

