import { getCurrentUser } from "@/lib/core/auth"
import { getCurrentPropertyForUser } from "@/lib/core/property"
import { getRoomTask } from "@/lib/clean/queries"
import { redirect } from "next/navigation"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Label } from "@/components/ui/label"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { format } from "date-fns"
import { Clock } from "lucide-react"

export default async function InspectionDetailPage({
  params,
  searchParams,
}: {
  params: { taskId: string }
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

  const task = await getRoomTask(params.taskId)
  if (!task || task.property_id !== propertyId) {
    redirect("/clean/supervisor/inspections")
  }

  if (task.status !== "ready_for_inspection") {
    redirect("/clean/supervisor/inspections")
  }

  const startTime = task.start_time ? new Date(task.start_time) : null
  const endTime = task.end_time ? new Date(task.end_time) : null
  const elapsed =
    startTime && endTime
      ? Math.round((endTime.getTime() - startTime.getTime()) / 60000)
      : null

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold">Inspection</h1>
        <p className="text-muted-foreground">
          Room {task.room.room_number} - {task.type}
        </p>
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        {/* Task Information */}
        <Card>
          <CardHeader>
            <CardTitle>Task Information</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <Label className="text-muted-foreground">Room</Label>
              <p className="text-xl font-semibold">{task.room.room_number}</p>
            </div>
            {task.assigned_user && (
              <div>
                <Label className="text-muted-foreground">Attendant</Label>
                <p>{task.assigned_user.name}</p>
              </div>
            )}
            {elapsed !== null && (
              <div>
                <Label className="text-muted-foreground">Time Spent</Label>
                <div className="flex items-center gap-1">
                  <Clock className="h-4 w-4" />
                  <p>{elapsed} minutes</p>
                </div>
              </div>
            )}
            {task.start_time && (
              <div>
                <Label className="text-muted-foreground">Start Time</Label>
                <p>{format(new Date(task.start_time), "h:mm a")}</p>
              </div>
            )}
            {task.end_time && (
              <div>
                <Label className="text-muted-foreground">End Time</Label>
                <p>{format(new Date(task.end_time), "h:mm a")}</p>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Inspection Form */}
        <Card>
          <CardHeader>
            <CardTitle>Inspection</CardTitle>
          </CardHeader>
          <CardContent>
            <form action={`/api/clean/inspections`} method="POST">
              <input type="hidden" name="property_id" value={propertyId} />
              <input type="hidden" name="room_task_id" value={task.id} />
              <div className="space-y-4">
                <div>
                  <Label htmlFor="score">Score (0-100)</Label>
                  <Input
                    type="number"
                    id="score"
                    name="score"
                    min="0"
                    max="100"
                    defaultValue="100"
                    required
                  />
                </div>
                <div>
                  <Label htmlFor="comments">Comments</Label>
                  <Textarea
                    id="comments"
                    name="comments"
                    placeholder="Add inspection comments..."
                    rows={4}
                  />
                </div>
                <div className="flex gap-3">
                  <Button
                    type="submit"
                    name="status"
                    value="approved"
                    className="flex-1"
                  >
                    Approve
                  </Button>
                  <Button
                    type="submit"
                    name="status"
                    value="redo"
                    variant="destructive"
                    className="flex-1"
                  >
                    Request Redo
                  </Button>
                </div>
              </div>
            </form>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}

