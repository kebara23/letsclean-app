// Core types
export type Property = {
  id: string
  name: string
  location: string | null
  timezone: string
  created_at: string
}

export type Room = {
  id: string
  property_id: string
  room_number: string
  floor: string | null
  type: string | null
  status: "active" | "out_of_order" | "out_of_service"
  created_at: string
}

export type User = {
  id: string
  name: string
  email: string | null
  created_at: string
}

export type UserProperty = {
  id: string
  user_id: string
  property_id: string
  role: "attendant" | "supervisor" | "manager" | "gm" | "admin"
  active: boolean
  created_at: string
}

export type UserModuleAccess = {
  id: string
  user_id: string
  property_id: string
  module: "clean" | "go" | "rooms" | "track" | "energy" | "manage"
  enabled: boolean
  created_at: string
}

export type ModuleSetting = {
  id: string
  property_id: string
  module: string
  key: string
  value: any // JSONB
  created_at: string
}

// LETS Clean types
export type RoomType = {
  id: string
  property_id: string
  name: string
  standard_clean_time_minutes: number
  requires_inspection: boolean
  is_vip_default: boolean
  created_at: string
}

export type DailyPlan = {
  id: string
  property_id: string
  date: string
  status: "open" | "closed"
  created_at: string
}

export type RoomTask = {
  id: string
  property_id: string
  daily_plan_id: string
  room_id: string
  type: "checkout" | "stayover" | "arrival" | "deep_clean" | "special"
  assigned_to: string | null
  status: "pending" | "in_progress" | "ready_for_inspection" | "approved" | "redo"
  priority: number
  start_time: string | null
  end_time: string | null
  notes: string | null
  created_at: string
}

export type Checklist = {
  id: string
  property_id: string
  room_type_id: string
  name: string
  is_default: boolean
  created_at: string
}

export type ChecklistItem = {
  id: string
  checklist_id: string
  section: string
  label: string
  is_required: boolean
  sort_order: number
}

export type TaskChecklistResponse = {
  id: string
  room_task_id: string
  checklist_item_id: string
  completed: boolean
  comment: string | null
  photo_url: string | null
  created_at: string
}

export type Inspection = {
  id: string
  property_id: string
  room_task_id: string
  inspector_id: string
  score: number
  comments: string | null
  status: "approved" | "redo"
  created_at: string
}

export type Issue = {
  id: string
  property_id: string
  room_task_id: string | null
  reporter_id: string
  type: string
  description: string
  photo_url: string | null
  status: "open" | "in_progress" | "closed"
  created_at: string
}

export type LostAndFound = {
  id: string
  property_id: string
  room_id: string
  reported_by: string
  description: string
  photo_url: string | null
  found_at: string
  status: "stored" | "returned" | "donated" | "discarded"
  resolution_notes: string | null
  created_at: string
}

export type AmenityStandard = {
  id: string
  property_id: string
  room_type_id: string
  name: string
  standard_qty: number
  created_at: string
}

export type AmenityMovement = {
  id: string
  property_id: string
  amenity_name: string
  date: string
  type: "usage" | "purchase" | "adjustment"
  qty: number
  notes: string | null
  created_at: string
}

// Extended types with relations
export type RoomTaskWithRelations = RoomTask & {
  room: Room
  assigned_user: User | null
  daily_plan: DailyPlan
}

export type ChecklistWithItems = Checklist & {
  items: ChecklistItem[]
}

