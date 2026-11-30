'use server'

import { createAdminClient } from '@/utils/supabase/admin'
import { authorize } from '@/utils/supabase/auth'
import { ADMINS } from '@/utils/roles'
import { revalidatePath } from 'next/cache'
import { generateStudentLogin } from '../actions'

// Issue a new temporary password for a student who asked for one, then close the request.
export async function issueRequestedReset(requestId: string) {
  const auth = await authorize(ADMINS)
  if (!auth.ok) return { error: auth.error }

  const admin = createAdminClient()
  const { data: req } = await admin
    .from('password_reset_requests')
    .select('id, profile_id, status')
    .eq('id', requestId)
    .maybeSingle()
  if (!req || req.status !== 'pending') return { error: 'This request is already closed.' }

  const { data: student } = await admin
    .from('students')
    .select('id, admission_number')
    .eq('profile_id', req.profile_id)
    .maybeSingle()
  if (!student) return { error: 'Student record not found.' }

  const res = await generateStudentLogin(student.id, req.profile_id, student.admission_number)
  if (!res?.success) return res

  await admin
    .from('password_reset_requests')
    .update({ status: 'done', handled_by: auth.session.userId, handled_at: new Date().toISOString() })
    .eq('id', requestId)

  revalidatePath('/students/reset-requests')
  return res
}

export async function dismissResetRequest(requestId: string) {
  const auth = await authorize(ADMINS)
  if (!auth.ok) return { error: auth.error }

  const admin = createAdminClient()
  const { error } = await admin
    .from('password_reset_requests')
    .update({ status: 'dismissed', handled_by: auth.session.userId, handled_at: new Date().toISOString() })
    .eq('id', requestId)
    .eq('status', 'pending')
  if (error) return { error: error.message }

  revalidatePath('/students/reset-requests')
  return { success: true }
}
