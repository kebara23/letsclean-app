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
    const roomId = formData.get("room_id") as string
    const description = formData.get("description") as string

    if (!propertyId || !roomId || !description) {
      return NextResponse.json(
        { error: "Missing required fields" },
        { status: 400 }
      )
    }

    const supabase = createServerClient()
    const { error } = await supabase.from("lost_and_found").insert({
      property_id: propertyId,
      room_id: roomId,
      reported_by: user.id,
      description,
      found_at: new Date().toISOString(),
      status: "stored",
    })

    if (error) {
      throw error
    }

    // Get room_task_id from query params if available
    const url = new URL(request.url)
    const roomTaskId = url.searchParams.get("room_task_id")

    const redirectUrl = roomTaskId
      ? `/clean/attendant/tasks/${roomTaskId}?property=${propertyId}`
      : `/clean/attendant/today?property=${propertyId}`

    return NextResponse.redirect(new URL(redirectUrl, request.url))
  } catch (error) {
    return NextResponse.json(
      { error: "Failed to create lost and found item" },
      { status: 500 }
    )
  }
}

