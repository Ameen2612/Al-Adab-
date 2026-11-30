'use server'

import { revalidatePath } from 'next/cache'
import { createAdminClient } from '@/utils/supabase/admin'
import { authorize, getSession } from '@/utils/supabase/auth'
import { createClient } from '@/utils/supabase/server'
import { ADMINS } from '@/utils/roles'

// 1. Update Profile (administrators only)
export async function updateProfile(formData: FormData) {
  const auth = await authorize(ADMINS)
  if (!auth.ok) {
    return { error: 'Permission denied. Please contact the administrator to update your details.' }
  }

  const firstName = formData.get('firstName') as string
  const lastName = formData.get('lastName') as string
  const phone = formData.get('phone') as string

  // Profiles are written with the service role only; the database gives
  // signed-in users read access and nothing else, so nobody can edit their
  // own role through the public API.
  const supabaseAdmin = createAdminClient()
  const { error: profileError } = await supabaseAdmin
    .from('profiles')
    .update({
      first_name: firstName,
      last_name: lastName, // We use this column for "Other Names"
      phone_number: phone
    })
    .eq('id', auth.session.userId)

  if (profileError) return { error: profileError.message }

  revalidatePath('/settings')
  return { success: true, message: 'Profile updated successfully.' }
}

// 2. Change Password (everyone, including people on a temporary password)
export async function changePassword(formData: FormData) {
  const session = await getSession()
  if (!session) return { error: 'Your session has expired. Please sign in again.' }

  const password = formData.get('password') as string
  const confirm = formData.get('confirmPassword') as string

  if (password !== confirm) return { error: 'Passwords do not match.' }
  if (!password || password.length < 8) return { error: 'Password must be at least 8 characters.' }
  if (password.toLowerCase() === 'password123') return { error: 'Please choose a different password.' }

  const supabase = await createClient()
  const { error } = await supabase.auth.updateUser({ password })
  if (error) return { error: error.message }

  // Clear the "temporary password" flag. It lives in app_metadata, which only
  // the server can write, so users cannot clear it themselves.
  if (session.mustChangePassword) {
    const supabaseAdmin = createAdminClient()
    const { error: flagError } = await supabaseAdmin.auth.admin.updateUserById(session.userId, {
      app_metadata: { must_change_password: false }
    })
    if (flagError) {
      return { error: 'Your password was changed but we could not finish setup. Please try again.' }
    }
  }

  return { success: true, message: 'Password changed successfully.' }
}

// 3. Update System Configuration (Session & Term)
export async function updateSystemConfig(formData: FormData) {
  const auth = await authorize(ADMINS)
  if (!auth.ok) return { error: auth.error }
  const { supabase } = auth

  const sessionId = formData.get('sessionId') as string
  const currentTerm = formData.get('currentTerm') as string

  // 1. Set all sessions to false
  await supabase.from('academic_sessions').update({ is_current: false }).neq('id', '00000000-0000-0000-0000-000000000000')

  // 2. Set new active session AND term
  const { error } = await supabase
    .from('academic_sessions')
    .update({
      is_current: true,
      current_term: currentTerm
    })
    .eq('id', sessionId)

  if (error) return { error: error.message }

  revalidatePath('/')
  return { success: true, message: 'System configuration updated.' }
}

// 4. Create New Session
export async function createSession(formData: FormData) {
  const auth = await authorize(ADMINS)
  if (!auth.ok) return { error: auth.error }
  const { supabase } = auth

  const name = formData.get('name') as string
  const start = formData.get('startDate') as string
  const end = formData.get('endDate') as string

  const { error } = await supabase.from('academic_sessions').insert({
    name,
    start_date: start,
    end_date: end,
    is_current: false,
    current_term: '1st Term' // Default
  })

  if (error) return { error: error.message }

  revalidatePath('/settings')
  return { success: true, message: 'New session created.' }
}
