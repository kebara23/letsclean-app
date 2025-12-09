import { getCurrentUser } from "@/lib/core/auth"
import { getCurrentPropertyForUser } from "@/lib/core/property"
import { getRoomTask, getChecklistsForRoomType } from "@/lib/clean/queries"
import { redirect } from "next/navigation"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { createServerClient } from "@/lib/core/supabaseClient"

export default async function TaskDetailPage({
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
    redirect("/clean/attendant/today")
  }

  // Get checklist for this room type
  const checklists = task.room.type
    ? await getChecklistsForRoomType(task.room.type)
    : []

  const defaultChecklist = checklists.find((c) => c.is_default) || checklists[0]

  // Get checklist responses
  const supabase = createServerClient()
  const { data: responses } = await supabase
    .from("task_checklist_responses")
    .select("*")
    .eq("room_task_id", task.id)

  const responseMap = new Map(
    responses?.map((r) => [r.checklist_item_id, r]) || []
  )

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold">
          Room {task.room.room_number} - Task Details
        </h1>
        <p className="text-muted-foreground">
          {task.room.floor && `Floor ${task.room.floor}`}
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
              <Label className="text-muted-foreground">Status</Label>
              <div>
                <Badge>{task.status.replace("_", " ")}</Badge>
              </div>
            </div>
            <div>
              <Label className="text-muted-foreground">Type</Label>
              <p>{task.type}</p>
            </div>
            {task.start_time && (
              <div>
                <Label className="text-muted-foreground">Start Time</Label>
                <p>{new Date(task.start_time).toLocaleString()}</p>
              </div>
            )}
            {task.end_time && (
              <div>
                <Label className="text-muted-foreground">End Time</Label>
                <p>{new Date(task.end_time).toLocaleString()}</p>
              </div>
            )}
            {task.notes && (
              <div>
                <Label className="text-muted-foreground">Notes</Label>
                <p>{task.notes}</p>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Room Information */}
        <Card>
          <CardHeader>
            <CardTitle>Room Information</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <Label className="text-muted-foreground">Room Number</Label>
              <p className="text-xl font-semibold">{task.room.room_number}</p>
            </div>
            {task.room.floor && (
              <div>
                <Label className="text-muted-foreground">Floor</Label>
                <p>{task.room.floor}</p>
              </div>
            )}
            {task.room.type && (
              <div>
                <Label className="text-muted-foreground">Room Type</Label>
                <p>{task.room.type}</p>
              </div>
            )}
            <div>
              <Label className="text-muted-foreground">Status</Label>
              <p>{task.room.status}</p>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Checklist */}
      {defaultChecklist && (
        <Card>
          <CardHeader>
            <CardTitle>Checklist: {defaultChecklist.name}</CardTitle>
          </CardHeader>
          <CardContent>
            <form action={`/api/clean/tasks/${task.id}/checklist`} method="POST">
              <div className="space-y-6">
                {Object.entries(
                  defaultChecklist.items.reduce((acc, item) => {
                    if (!acc[item.section]) {
                      acc[item.section] = []
                    }
                    acc[item.section].push(item)
                    return acc
                  }, {} as Record<string, typeof defaultChecklist.items>)
                ).map(([section, items]) => (
                  <div key={section}>
                    <h3 className="text-lg font-semibold mb-3">{section}</h3>
                    <div className="space-y-3">
                      {items.map((item) => {
                        const response = responseMap.get(item.id)
                        return (
                          <div
                            key={item.id}
                            className="flex items-start gap-3 p-3 rounded-lg border"
                          >
                            <Checkbox
                              name={`item_${item.id}`}
                              defaultChecked={response?.completed || false}
                            />
                            <div className="flex-1">
                              <Label
                                htmlFor={`item_${item.id}`}
                                className="font-medium"
                              >
                                {item.label}
                              </Label>
                              {item.is_required && (
                                <span className="text-red-500 ml-2">*</span>
                              )}
                            </div>
                          </div>
                        )
                      })}
                    </div>
                  </div>
                ))}
              </div>
              <div className="mt-6 flex gap-3">
                <Button type="submit">Save Checklist</Button>
                {task.status === "in_progress" && (
                  <form
                    action={`/api/clean/tasks/${task.id}/ready`}
                    method="POST"
                  >
                    <Button type="submit" variant="secondary">
                      Mark Ready for Inspection
                    </Button>
                  </form>
                )}
              </div>
            </form>
          </CardContent>
        </Card>
      )}

      {/* Actions */}
      <Card>
        <CardHeader>
          <CardTitle>Actions</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <form action={`/api/clean/issues`} method="POST">
            <input type="hidden" name="room_task_id" value={task.id} />
            <input type="hidden" name="property_id" value={propertyId} />
            <div className="space-y-3">
              <Label>Report Issue</Label>
              <Textarea
                name="description"
                placeholder="Describe the issue..."
                required
              />
              <Button type="submit" variant="outline" size="sm">
                Report Issue
              </Button>
            </div>
          </form>

          <form action={`/api/clean/lost-and-found`} method="POST">
            <input type="hidden" name="room_id" value={task.room_id} />
            <input type="hidden" name="property_id" value={propertyId} />
            <div className="space-y-3">
              <Label>Report Lost & Found</Label>
              <Textarea
                name="description"
                placeholder="Describe the item..."
                required
              />
              <Button type="submit" variant="outline" size="sm">
                Report Item
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  )
}

