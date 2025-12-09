import { createServerClient } from "@/lib/core/supabaseClient"
import type {
  RoomTask,
  RoomTaskWithRelations,
  DailyPlan,
  RoomType,
  Checklist,
  ChecklistWithItems,
  Inspection,
} from "@/lib/types/database"

export async function getDailyPlan(
  propertyId: string,
  date: string
): Promise<DailyPlan | null> {
  const supabase = createServerClient()
  const { data, error } = await supabase
    .from("daily_plans")
    .select("*")
    .eq("property_id", propertyId)
    .eq("date", date)
    .single()

  if (error || !data) {
    return null
  }

  return data
}

export async function getOrCreateDailyPlan(
  propertyId: string,
  date: string
): Promise<DailyPlan> {
  const existing = await getDailyPlan(propertyId, date)
  if (existing) {
    return existing
  }

  const supabase = createServerClient()
  const { data, error } = await supabase
    .from("daily_plans")
    .insert({
      property_id: propertyId,
      date,
      status: "open",
    })
    .select()
    .single()

  if (error || !data) {
    throw new Error("Failed to create daily plan")
  }

  return data
}

export async function getRoomTasksForDay(
  propertyId: string,
  date: string,
  assignedTo?: string
): Promise<RoomTaskWithRelations[]> {
  const supabase = createServerClient()
  const dailyPlan = await getDailyPlan(propertyId, date)

  if (!dailyPlan) {
    return []
  }

  let query = supabase
    .from("room_tasks")
    .select(
      `
      *,
      room:rooms(*),
      assigned_user:users(*),
      daily_plan:daily_plans(*)
    `
    )
    .eq("property_id", propertyId)
    .eq("daily_plan_id", dailyPlan.id)

  if (assignedTo) {
    query = query.eq("assigned_to", assignedTo)
  }

  const { data, error } = await query.order("priority", { ascending: false })

  if (error || !data) {
    return []
  }

  return data as RoomTaskWithRelations[]
}

export async function getRoomTask(
  taskId: string
): Promise<RoomTaskWithRelations | null> {
  const supabase = createServerClient()
  const { data, error } = await supabase
    .from("room_tasks")
    .select(
      `
      *,
      room:rooms(*),
      assigned_user:users(*),
      daily_plan:daily_plans(*)
    `
    )
    .eq("id", taskId)
    .single()

  if (error || !data) {
    return null
  }

  return data as RoomTaskWithRelations
}

export async function updateRoomTaskStatus(
  taskId: string,
  status: RoomTask["status"],
  startTime?: string,
  endTime?: string
): Promise<void> {
  const supabase = createServerClient()
  const updateData: any = { status }
  if (startTime) updateData.start_time = startTime
  if (endTime) updateData.end_time = endTime

  const { error } = await supabase
    .from("room_tasks")
    .update(updateData)
    .eq("id", taskId)

  if (error) {
    throw new Error("Failed to update task status")
  }
}

export async function getRoomTypes(propertyId: string): Promise<RoomType[]> {
  const supabase = createServerClient()
  const { data, error } = await supabase
    .from("room_types")
    .select("*")
    .eq("property_id", propertyId)
    .order("name")

  if (error || !data) {
    return []
  }

  return data
}

export async function getChecklistsForRoomType(
  roomTypeId: string
): Promise<ChecklistWithItems[]> {
  const supabase = createServerClient()
  const { data: checklists, error } = await supabase
    .from("checklists")
    .select("*")
    .eq("room_type_id", roomTypeId)

  if (error || !checklists) {
    return []
  }

  const checklistIds = checklists.map((c) => c.id)
  const { data: items, error: itemsError } = await supabase
    .from("checklist_items")
    .select("*")
    .in("checklist_id", checklistIds)
    .order("sort_order")

  if (itemsError || !items) {
    return checklists.map((c) => ({ ...c, items: [] }))
  }

  return checklists.map((checklist) => ({
    ...checklist,
    items: items.filter((item) => item.checklist_id === checklist.id),
  }))
}

export async function getTasksReadyForInspection(
  propertyId: string
): Promise<RoomTaskWithRelations[]> {
  const supabase = createServerClient()
  const { data, error } = await supabase
    .from("room_tasks")
    .select(
      `
      *,
      room:rooms(*),
      assigned_user:users(*),
      daily_plan:daily_plans(*)
    `
    )
    .eq("property_id", propertyId)
    .eq("status", "ready_for_inspection")
    .order("created_at", { ascending: false })

  if (error || !data) {
    return []
  }

  return data as RoomTaskWithRelations[]
}

export async function createInspection(
  propertyId: string,
  roomTaskId: string,
  inspectorId: string,
  score: number,
  comments: string | null,
  status: "approved" | "redo"
): Promise<Inspection> {
  const supabase = createServerClient()

  // Create inspection record
  const { data: inspection, error: inspectionError } = await supabase
    .from("inspections")
    .insert({
      property_id: propertyId,
      room_task_id: roomTaskId,
      inspector_id: inspectorId,
      score,
      comments,
      status,
    })
    .select()
    .single()

  if (inspectionError || !inspection) {
    throw new Error("Failed to create inspection")
  }

  // Update room task status
  const newStatus = status === "approved" ? "approved" : "redo"
  await updateRoomTaskStatus(roomTaskId, newStatus)

  return inspection
}

