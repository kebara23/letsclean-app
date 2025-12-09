import { NextRequest, NextResponse } from "next/server"
import { getCurrentUser } from "@/lib/core/auth"
import { createServerClient } from "@/lib/core/supabaseClient"

export async function POST(
  request: NextRequest,
  { params }: { params: { taskId: string } }
) {
  try {
    const user = await getCurrentUser()
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const formData = await request.formData()
    const supabase = createServerClient()

    // Get all checklist item responses from form
    const responses: Array<{
      room_task_id: string
      checklist_item_id: string
      completed: boolean
    }> = []

    for (const [key, value] of formData.entries()) {
      if (key.startsWith("item_")) {
        const itemId = key.replace("item_", "")
        responses.push({
          room_task_id: params.taskId,
          checklist_item_id: itemId,
          completed: value === "on",
        })
      }
    }

    // Upsert all responses
    for (const response of responses) {
      await supabase.from("task_checklist_responses").upsert(
        {
          room_task_id: response.room_task_id,
          checklist_item_id: response.checklist_item_id,
          completed: response.completed,
        },
        {
          onConflict: "room_task_id,checklist_item_id",
        }
      )
    }

    return NextResponse.json({ success: true })
  } catch (error) {
    return NextResponse.json(
      { error: "Failed to save checklist" },
      { status: 500 }
    )
  }
}

