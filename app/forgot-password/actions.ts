'use server'

import { createAdminClient } from '@/utils/supabase/admin'

const STUDENT_DOMAIN = '@aladab.ng'

// Public endpoint. Students have no real inbox, so instead of emailing them we
// leave a request for the school office. Everyone else gets the normal email
// (sent by the page). Unknown addresses are accepted silently.
export async function requestPasswordReset(rawEmail: string): Promise<{ mode: 'school' | 'email' | 'invalid' }> {
  const email = String(rawEmail || '').trim().toLowerCase()
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 254) return { mode: 'invalid' }
  if (!email.endsWith(STUDENT_DOMAIN)) return { mode: 'email' }

  const admin = createAdminClient()
  const { data: profile } = await admin
    .from('profiles')
    .select('id, role')
    .ilike('email', email)
    .maybeSingle()

  if (profile?.role === 'student') {
    // The unique index keeps this to one open request per student.
    await admin.from('password_reset_requests').insert({ profile_id: profile.id })
  }
  return { mode: 'school' }
}
