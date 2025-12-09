import { getCurrentUser } from "@/lib/core/auth"
import { getCurrentPropertyForUser } from "@/lib/core/property"
import { getRoomTasksForDay } from "@/lib/clean/queries"
import { redirect } from "next/navigation"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import Link from "next/link"
import { format } from "date-fns"
import { Clock, CheckCircle2, AlertCircle } from "lucide-react"

const statusColors: Record<string, string> = {
  pending: "bg-gray-500",
  in_progress: "bg-blue-500",
  ready_for_inspection: "bg-yellow-500",
  approved: "bg-green-500",
  redo: "bg-red-500",
}

const typeLabels: Record<string, string> = {
  checkout: "Checkout",
  stayover: "Stayover",
  arrival: "Arrival",
  deep_clean: "Deep Clean",
  special: "Special",
}

export default async function AttendantTodayPage({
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
  const tasks = await getRoomTasksForDay(propertyId, date, user.id)

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold">My Tasks Today</h1>
        <p className="text-muted-foreground">
          {format(new Date(date), "EEEE, MMMM d, yyyy")}
        </p>
      </div>

      {tasks.length === 0 ? (
        <Card>
          <CardContent className="pt-6">
            <p className="text-center text-muted-foreground">
              No tasks assigned for today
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
                : startTime
                ? Math.round((Date.now() - startTime.getTime()) / 60000)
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
                        {typeLabels[task.type] || task.type}
                      </p>
                    </div>
                    <Badge
                      className={statusColors[task.status] || "bg-gray-500"}
                    >
                      {task.status.replace("_", " ")}
                    </Badge>
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="space-y-3">
                    <div className="flex items-center gap-4 text-sm">
                      {startTime && (
                        <div className="flex items-center gap-1">
                          <Clock className="h-4 w-4 text-muted-foreground" />
                          <span>
                            Started: {format(startTime, "h:mm a")}
                          </span>
                        </div>
                      )}
                      {elapsed !== null && (
                        <span className="text-muted-foreground">
                          {elapsed} min elapsed
                        </span>
                      )}
                    </div>

                    {task.priority > 0 && (
                      <div className="flex items-center gap-1">
                        <AlertCircle className="h-4 w-4 text-yellow-500" />
                        <span className="text-sm text-yellow-600">
                          High Priority
                        </span>
                      </div>
                    )}

                    <div className="flex gap-2">
                      {task.status === "pending" && (
                        <form action={`/api/clean/tasks/${task.id}/start`} method="POST">
                          <Button type="submit" size="sm">
                            Start Task
                          </Button>
                        </form>
                      )}
                      {task.status === "in_progress" && (
                        <form action={`/api/clean/tasks/${task.id}/finish`} method="POST">
                          <Button type="submit" size="sm" variant="secondary">
                            Finish Task
                          </Button>
                        </form>
                      )}
                      <Link href={`/clean/attendant/tasks/${task.id}?property=${propertyId}`}>
                        <Button size="sm" variant="outline">
                          View Details
                        </Button>
                      </Link>
                    </div>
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

