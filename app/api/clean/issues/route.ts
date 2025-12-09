import { NextRequest, NextResponse } from "next/server"
import { getCurrentUser } from "@/lib/core/auth"
import { createServerClient } from "@/lib/core/supabaseClient"

export async function POST(request: NextRequest) {
  try {
    const user = await getCurrentUser()
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const formData = await request.formData()
    const propertyId = formData.get("property_id") as string
    const roomTaskId = formData.get("room_task_id") as string | null
    const description = formData.get("description") as string

    if (!propertyId || !description) {
      return NextResponse.json(
        { error: "Missing required fields" },
        { status: 400 }
      )
    }

    const supabase = createServerClient()
    const { error } = await supabase.from("issues").insert({
      property_id: propertyId,
      room_task_id: roomTaskId,
      reporter_id: user.id,
      type: "damage", // Default, can be enhanced
      description,
      status: "open",
    })

    if (error) {
      throw error
    }

    const redirectUrl = roomTaskId
      ? `/clean/attendant/tasks/${roomTaskId}?property=${propertyId}`
      : `/clean/attendant/today?property=${propertyId}`

    return NextResponse.redirect(new URL(redirectUrl, request.url))
  } catch (error) {
    return NextResponse.json(
      { error: "Failed to create issue" },
      { status: 500 }
    )
  }
}

