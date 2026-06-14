import { createBrowserClient } from "@supabase/ssr"
import { getSupabaseEnv } from "./supabase-config"

export function createClientClient() {
  const { url, anonKey } = getSupabaseEnv()
  return createBrowserClient(url, anonKey)
}
