
import { createClient } from "@supabase/supabase-js"

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL?.trim()
const supabaseKey = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY?.trim()

if (!supabaseUrl || !supabaseKey) {
  throw new Error("Supabase environment variables are missing!")
}

if (new URL(supabaseUrl).pathname !== "/") {
  throw new Error("Use the Supabase Project URL without /rest/v1")
}

export const supabase = createClient(
  supabaseUrl,
  supabaseKey
)
