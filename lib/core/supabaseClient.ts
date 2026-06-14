import { createServerClient as createSSRServerClient } from "@supabase/ssr"
import { cookies } from "next/headers"
import { getSupabaseEnv } from "./supabase-config"

type CookieToSet = {
  name: string
  value: string
  options?: Parameters<ReturnType<typeof cookies>["set"]>[2]
}

// Server-side client (for server components)
export function createServerClient() {
  const { url, anonKey } = getSupabaseEnv()
  const cookieStore = cookies()

  return createSSRServerClient(url, anonKey, {
    cookies: {
      getAll() {
        return cookieStore.getAll()
      },
      setAll(cookiesToSet: CookieToSet[]) {
        try {
          cookiesToSet.forEach(({ name, value, options }) =>
            cookieStore.set(name, value, options)
          )
        } catch {
          // The `setAll` method was called from a Server Component.
          // This can be ignored if you have middleware refreshing
          // user sessions.
        }
      },
    },
  })
}
