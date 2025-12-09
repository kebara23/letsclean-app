import { NextRequest, NextResponse } from "next/server"
import { getCurrentUser } from "@/lib/core/auth"
import { updateRoomTaskStatus } from "@/lib/clean/queries"

export async function POST(
  request: NextRequest,
  { params }: { params: { taskId: string } }
) {
  try {
    const user = await getCurrentUser()
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    await updateRoomTaskStatus(
      params.taskId,
      "ready_for_inspection",
      undefined,
      new Date().toISOString()
    )

    return NextResponse.json({ success: true })
  } catch (error) {
    return NextResponse.json(
      { error: "Failed to finish task" },
      { status: 500 }
    )
  }
}

