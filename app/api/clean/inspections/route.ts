import { NextRequest, NextResponse } from "next/server"
import { getCurrentUser } from "@/lib/core/auth"
import { createInspection } from "@/lib/clean/queries"

export async function POST(request: NextRequest) {
  try {
    const user = await getCurrentUser()
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const formData = await request.formData()
    const propertyId = formData.get("property_id") as string
    const roomTaskId = formData.get("room_task_id") as string
    const score = parseInt(formData.get("score") as string)
    const comments = formData.get("comments") as string | null
    const status = formData.get("status") as "approved" | "redo"

    if (!propertyId || !roomTaskId || !status) {
      return NextResponse.json(
        { error: "Missing required fields" },
        { status: 400 }
      )
    }

    await createInspection(
      propertyId,
      roomTaskId,
      user.id,
      score,
      comments,
      status
    )

    return NextResponse.redirect(
      new URL(`/clean/supervisor/inspections?property=${propertyId}`, request.url)
    )
  } catch (error) {
    return NextResponse.json(
      { error: "Failed to create inspection" },
      { status: 500 }
    )
  }
}

