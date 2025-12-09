import { createServerClient } from "./supabaseClient"
import type { Property, UserProperty, UserModuleAccess } from "@/lib/types/database"

export async function getPropertiesForUser(userId: string): Promise<Property[]> {
  const supabase = createServerClient()
  const { data, error } = await supabase
    .from("user_properties")
    .select("property:properties(*)")
    .eq("user_id", userId)
    .eq("active", true)

  if (error || !data) {
    return []
  }

  return data.map((item: any) => item.property).filter(Boolean)
}

export async function getUserRolesForProperty(
  userId: string,
  propertyId: string
): Promise<UserProperty | null> {
  const supabase = createServerClient()
  const { data, error } = await supabase
    .from("user_properties")
    .select("*")
    .eq("user_id", userId)
    .eq("property_id", propertyId)
    .eq("active", true)
    .single()

  if (error || !data) {
    return null
  }

  return data
}

export async function getCurrentPropertyForUser(
  userId: string,
  propertyId: string | null
): Promise<Property | null> {
  if (!propertyId) {
    const properties = await getPropertiesForUser(userId)
    return properties[0] || null
  }

  const supabase = createServerClient()
  const { data, error } = await supabase
    .from("properties")
    .select("*")
    .eq("id", propertyId)
    .single()

  if (error || !data) {
    return null
  }

  // Verify user has access
  const userProperty = await getUserRolesForProperty(userId, propertyId)
  if (!userProperty) {
    return null
  }

  return data
}

export async function hasModuleAccess(
  userId: string,
  propertyId: string,
  module: string
): Promise<boolean> {
  const supabase = createServerClient()
  const { data, error } = await supabase
    .from("user_module_access")
    .select("*")
    .eq("user_id", userId)
    .eq("property_id", propertyId)
    .eq("module", module)
    .eq("enabled", true)
    .single()

  return !error && !!data
}

export async function getEnabledModulesForUser(
  userId: string,
  propertyId: string
): Promise<string[]> {
  const supabase = createServerClient()
  const { data, error } = await supabase
    .from("user_module_access")
    .select("module")
    .eq("user_id", userId)
    .eq("property_id", propertyId)
    .eq("enabled", true)

  if (error || !data) {
    return []
  }

  return data.map((item) => item.module)
}

