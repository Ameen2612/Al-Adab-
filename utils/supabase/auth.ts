import 'server-only'

import { cache } from 'react'
import { redirect } from 'next/navigation'
import { createClient } from './server'
import type { Role } from '@/utils/roles'

export type SupabaseServer = Awaited<ReturnType<typeof createClient>>

export type Profile = {
  id: string
  role: Role
  first_name: string | null
  last_name: string | null
  email: string | null
  phone_number: string | null
  specialization: string | null
  [key: string]: any
}

export type Session = {
  userId: string
  role: Role
  profile: Profile
  mustChangePassword: boolean
}

// Who is signed in? Cached per request, so calling it from a layout, a page
// and a component only asks Supabase once. Uses getUser(), which checks the
// session with Supabase Auth instead of trusting the cookie alone.
export const getSession = cache(async (): Promise<Session | null> => {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return null

  const { data: profile } = await supabase
    .from('profiles')
    .select('*')
    .eq('id', user.id)
    .single()

  if (!profile) return null

  return {
    userId: user.id,
    role: profile.role as Role,
    profile: profile as Profile,
    mustChangePassword: user.app_metadata?.must_change_password === true,
  }
})

// For pages and layouts: sends signed-out people to /login and people with
// the wrong role back to their dashboard.
export async function requireRole(allowed: Role[]): Promise<Session> {
  const session = await getSession()
  if (!session) redirect('/login')
  if (!allowed.includes(session.role)) redirect('/dashboard')
  return session
}

export type Authorized =
  | { ok: true; session: Session; supabase: SupabaseServer }
  | { ok: false; error: string }

// For server actions. Server actions are public HTTP endpoints, so every one
// of them must call this first:
//
//   const auth = await authorize(ADMINS)
//   if (!auth.ok) return { error: auth.error }
//
export async function authorize(allowed: Role[]): Promise<Authorized> {
  const session = await getSession()
  if (!session) return { ok: false, error: 'Your session has expired. Please sign in again.' }
  if (session.mustChangePassword) {
    return { ok: false, error: 'Please change your temporary password first.' }
  }
  if (!allowed.includes(session.role)) {
    return { ok: false, error: 'You do not have permission to do this.' }
  }
  const supabase = await createClient()
  return { ok: true, session, supabase }
}
