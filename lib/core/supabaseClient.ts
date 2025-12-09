import { createClient } from "@supabase/supabase-js"
import { createBrowserClient, createServerClient as createSSRServerClient } from "@supabase/ssr"
import { cookies } from "next/headers"

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!

if (!supabaseUrl || !supabaseAnonKey) {
  throw new Error("Missing Supabase environment variables")
}

// Server-side client (for server components)
export function createServerClient() {
  const cookieStore = cookies()
  
  return createSSRServerClient(supabaseUrl, supabaseAnonKey, {
    cookies: {
      getAll() {
        return cookieStore.getAll()
      },
      setAll(cookiesToSet) {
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

// Client-side client
export function createClientClient() {
  return createBrowserClient(supabaseUrl, supabaseAnonKey)
}

// Direct client for simple queries (use with caution)
export const supabase = createClient(supabaseUrl, supabaseAnonKey)

