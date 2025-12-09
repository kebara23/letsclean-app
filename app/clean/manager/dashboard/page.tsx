import { getCurrentUser } from "@/lib/core/auth"
import { getCurrentPropertyForUser } from "@/lib/core/property"
import { redirect } from "next/navigation"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { createServerClient } from "@/lib/core/supabaseClient"
import { format } from "date-fns"

export default async function ManagerDashboard({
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
  const supabase = createServerClient()

  // Get daily plan
  const { data: dailyPlan } = await supabase
    .from("daily_plans")
    .select("id")
    .eq("property_id", propertyId)
    .eq("date", date)
    .single()

  let totalTasks = 0
  let approvedTasks = 0
  let redoTasks = 0

  if (dailyPlan) {
    const { data: tasks } = await supabase
      .from("room_tasks")
      .select("status")
      .eq("property_id", propertyId)
      .eq("daily_plan_id", dailyPlan.id)

    if (tasks) {
      totalTasks = tasks.length
      approvedTasks = tasks.filter((t) => t.status === "approved").length
      redoTasks = tasks.filter((t) => t.status === "redo").length
    }
  }

  const approvalRate =
    totalTasks > 0 ? Math.round((approvedTasks / totalTasks) * 100) : 0

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold">Dashboard</h1>
        <p className="text-muted-foreground">
          {format(new Date(date), "EEEE, MMMM d, yyyy")}
        </p>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Total Rooms Cleaned</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-3xl font-bold">{totalTasks}</p>
            <p className="text-sm text-muted-foreground">Today</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Approval Rate</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-3xl font-bold">{approvalRate}%</p>
            <p className="text-sm text-muted-foreground">
              {approvedTasks} of {totalTasks} approved
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Redo Tasks</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-3xl font-bold">{redoTasks}</p>
            <p className="text-sm text-muted-foreground">Require attention</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Average Time</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-3xl font-bold">-</p>
            <p className="text-sm text-muted-foreground">Per room type</p>
          </CardContent>
        </Card>
      </div>

      {/* Placeholder for charts */}
      <Card>
        <CardHeader>
          <CardTitle>Performance Trends</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-center text-muted-foreground py-8">
            Charts and detailed analytics coming soon
          </p>
        </CardContent>
      </Card>
    </div>
  )
}

