
import { supabase } from "./supabase"

export async function getAnonymousSession() {
  const {
    data: { session },
    error
  } = await supabase.auth.getSession()

  if (error) throw error

  // Reuse the current session if it is still valid
  if (session) {
    const {
      data: { session: refreshedSession },
      error: refreshError
    } = await supabase.auth.refreshSession()

    if (refreshError) throw refreshError
    if (refreshedSession) return refreshedSession
  }

  // Create a new anonymous session if none exists
  const {
    data,
    error: signInError
  } = await supabase.auth.signInAnonymously()

  if (signInError) throw signInError
  if (!data.session) {
    throw new Error("Anonymous session was not created")
  }

  return data.session
}
