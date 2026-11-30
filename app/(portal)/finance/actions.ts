'use server'

import { authorize } from '@/utils/supabase/auth'
import { ADMINS, FINANCE } from '@/utils/roles'
import { revalidatePath } from 'next/cache'

const TERMS = ['1st Term', '2nd Term', '3rd Term']

function parseAmount(raw: FormDataEntryValue | null) {
  const value = parseFloat(String(raw ?? '').replace(/,/g, ''))
  return Number.isFinite(value) && value > 0 ? value : null
}

// ... createFee, updateFee, deleteFee logic remains ...
export async function createFee(formData: FormData) {
  const auth = await authorize(ADMINS)
  if (!auth.ok) return { error: auth.error }
  const { supabase } = auth

  const classId = formData.get('classId') as string
  const term = formData.get('term') as string
  const amount = parseAmount(formData.get('amount'))
  const description = formData.get('description') as string

  if (!classId) return { error: 'Choose a class.' }
  if (!TERMS.includes(term)) return { error: 'Invalid term.' }
  if (amount === null) return { error: 'Enter an amount greater than zero.' }

  const { data: session } = await supabase.from('academic_sessions').select('id').eq('is_current', true).single()
  if (!session) return { error: 'No active academic session found.' }

  const { error } = await supabase.from('fee_structures').insert({
    class_id: classId,
    session_id: session.id,
    term: term,
    amount: amount,
    description: description
  })

  if (error) return { error: error.message }
  revalidatePath('/finance/fees')
  revalidatePath('/finance')
  return { success: true, message: 'Fee added successfully' }
}

export async function updateFee(id: string, formData: FormData) {
  const auth = await authorize(ADMINS)
  if (!auth.ok) return { error: auth.error }
  const { supabase } = auth

  const classId = formData.get('classId') as string
  const term = formData.get('term') as string
  const amount = parseAmount(formData.get('amount'))
  const description = formData.get('description') as string

  if (!TERMS.includes(term)) return { error: 'Invalid term.' }
  if (amount === null) return { error: 'Enter an amount greater than zero.' }

  const { error } = await supabase
    .from('fee_structures')
    .update({ class_id: classId, term, amount, description })
    .eq('id', id)

  if (error) return { error: error.message }
  revalidatePath('/finance/fees')
  revalidatePath('/finance')
  return { success: true, message: 'Fee updated successfully' }
}

export async function deleteFee(feeId: string) {
  const auth = await authorize(ADMINS)
  if (!auth.ok) return { error: auth.error }

  const { error } = await auth.supabase.from('fee_structures').delete().eq('id', feeId)
  if (error) return { error: error.message }
  revalidatePath('/finance/fees')
  return { success: true, message: 'Fee deleted successfully' }
}

// 👇 UPDATED: Record Payment (Locks Term & Revalidates)
// Phase 2 replaces this with the full payments/charges model.
export async function recordPayment(formData: FormData) {
  const auth = await authorize(FINANCE)
  if (!auth.ok) return { error: auth.error }
  const { supabase } = auth

  const studentId = formData.get('studentId') as string
  const amount = parseAmount(formData.get('amount'))
  // Note: We ignore 'term' from formData now as we use system default

  if (!studentId) return { error: 'Choose a student.' }
  if (amount === null) return { error: 'Enter an amount greater than zero.' }

  // 1. Get Current Session AND Term
  const { data: session } = await supabase
    .from('academic_sessions')
    .select('id, current_term')
    .eq('is_current', true)
    .single()

  if (!session) return { error: 'No active session found.' }

  const reference = `RCP-${Date.now().toString().slice(-8)}`

  // 2. Insert Payment
  const { error } = await supabase
    .from('payments')
    .insert({
      student_id: studentId,
      session_id: session.id,
      term: session.current_term || '1st Term', // 👈 USE SYSTEM TERM
      amount_paid: amount,
      payment_reference: reference,
      status: 'success',
    })

  if (error) return { error: error.message }

  // 3. Force Refresh of Finance Dashboard
  revalidatePath('/finance')
  return { success: true }
}
