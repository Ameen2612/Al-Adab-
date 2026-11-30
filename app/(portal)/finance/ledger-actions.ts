'use server'

import { authorize } from '@/utils/supabase/auth'
import { ADMINS, FINANCE } from '@/utils/roles'
import { revalidatePath } from 'next/cache'

const TERMS = ['1st Term', '2nd Term', '3rd Term']
const METHODS = ['cash', 'transfer', 'pos']

function money(raw: FormDataEntryValue | null) {
  const v = Math.round(parseFloat(String(raw ?? '').replace(/,/g, '')) * 100) / 100
  return Number.isFinite(v) && v > 0 ? v : null
}

const today = () => new Date().toISOString().slice(0, 10)

function refresh() {
  revalidatePath('/finance')
  revalidatePath('/dashboard')
}

// Record a payment against a student's account.
export async function recordLedgerPayment(formData: FormData) {
  const auth = await authorize(FINANCE)
  if (!auth.ok) return { error: auth.error }
  const { supabase, session } = auth

  const studentId = formData.get('studentId') as string
  const amount = money(formData.get('amount'))
  const method = formData.get('method') as string
  const accountId = formData.get('accountId') as string
  const paidOn = (formData.get('paidOn') as string) || today()
  const payerName = (formData.get('payerName') as string)?.trim() || null
  const note = (formData.get('note') as string)?.trim() || null

  if (!studentId) return { error: 'Choose a student.' }
  if (amount === null) return { error: 'Enter an amount greater than zero.' }
  if (!METHODS.includes(method)) return { error: 'Choose how it was paid.' }
  if (!accountId) return { error: 'Choose where the money went.' }
  if (!/^\d{4}-\d{2}-\d{2}$/.test(paidOn) || paidOn > today()) return { error: 'Enter a valid payment date (not in the future).' }

  const { data: current } = await supabase
    .from('academic_sessions').select('id, current_term').eq('is_current', true).single()
  if (!current) return { error: 'No active session found.' }

  const { data, error } = await supabase
    .from('student_ledger')
    .insert({
      student_id: studentId,
      session_id: current.id,
      term: current.current_term || '1st Term',
      entry_type: 'payment',
      amount,
      method,
      account_id: accountId,
      paid_on: paidOn,
      payer_name: payerName,
      description: note,
      created_by: session.userId,
    })
    .select('id, receipt_no')
    .single()

  if (error) return { error: error.message }
  refresh()
  return { success: true, message: `Payment recorded. Receipt ${data.receipt_no}`, id: data.id, receiptNo: data.receipt_no }
}

// Undo a wrong entry by adding a reversal (the original stays visible).
export async function reverseLedgerEntry(entryId: string, reason: string) {
  const auth = await authorize(ADMINS)
  if (!auth.ok) return { error: auth.error }

  if (!reason?.trim()) return { error: 'Give a reason for the reversal.' }

  const { error } = await auth.supabase
    .from('student_ledger')
    .insert({ reverses_id: entryId, reason: reason.trim(), created_by: auth.session.userId })

  if (error) {
    if (error.message.includes('duplicate')) return { error: 'This entry has already been reversed.' }
    return { error: error.message }
  }
  refresh()
  return { success: true, message: 'Entry reversed.' }
}

// Charge every student in a class their fees for a term (safe to run twice).
export async function billTerm(term: string) {
  const auth = await authorize(FINANCE)
  if (!auth.ok) return { error: auth.error }
  if (!TERMS.includes(term)) return { error: 'Invalid term.' }

  const { data: current } = await auth.supabase
    .from('academic_sessions').select('id').eq('is_current', true).single()
  if (!current) return { error: 'No active session found.' }

  const { data, error } = await auth.supabase.rpc('bill_term', { p_session: current.id, p_term: term })
  if (error) return { error: error.message }

  refresh()
  return { success: true, message: data ? `Billed ${data} fee lines.` : 'Nothing new to bill.' }
}

// What a student already owed before the portal started (from the paper ledger).
export async function setOpeningBalance(formData: FormData) {
  const auth = await authorize(FINANCE)
  if (!auth.ok) return { error: auth.error }

  const studentId = formData.get('studentId') as string
  const amount = money(formData.get('amount'))
  if (!studentId) return { error: 'Choose a student.' }
  if (amount === null) return { error: 'Enter an amount greater than zero.' }

  const { data: current } = await auth.supabase
    .from('academic_sessions').select('id, current_term').eq('is_current', true).single()

  const { error } = await auth.supabase.from('student_ledger').insert({
    student_id: studentId,
    session_id: current?.id ?? null,
    term: current?.current_term ?? null,
    entry_type: 'opening_balance',
    amount,
    description: 'Balance brought forward from paper ledger',
    created_by: auth.session.userId,
  })

  if (error) return { error: error.message }
  refresh()
  return { success: true, message: 'Opening balance saved.' }
}

// Expenses: the bursar submits, the proprietor/admin approves.
export async function createExpense(formData: FormData) {
  const auth = await authorize(FINANCE)
  if (!auth.ok) return { error: auth.error }

  const amount = money(formData.get('amount'))
  const categoryId = formData.get('categoryId') as string
  const accountId = formData.get('accountId') as string
  const description = (formData.get('description') as string)?.trim()
  const payee = (formData.get('payee') as string)?.trim() || null
  const spentOn = (formData.get('spentOn') as string) || today()

  if (amount === null) return { error: 'Enter an amount greater than zero.' }
  if (!categoryId || !accountId) return { error: 'Choose a category and where the money came from.' }
  if (!description) return { error: 'Say what it was for.' }
  if (!/^\d{4}-\d{2}-\d{2}$/.test(spentOn) || spentOn > today()) return { error: 'Enter a valid date (not in the future).' }

  const { error } = await auth.supabase.from('expenses').insert({
    amount, category_id: categoryId, account_id: accountId, description, payee,
    spent_on: spentOn, status: 'pending', submitted_by: auth.session.userId,
  })

  if (error) return { error: error.message }
  refresh()
  return { success: true, message: 'Expense submitted for approval.' }
}

export async function decideExpense(expenseId: string, decision: 'approved' | 'rejected' | 'void', note?: string) {
  const auth = await authorize(ADMINS)
  if (!auth.ok) return { error: auth.error }
  if (!['approved', 'rejected', 'void'].includes(decision)) return { error: 'Invalid decision.' }
  if (decision !== 'approved' && !note?.trim()) return { error: 'Give a reason.' }

  const { data: row } = await auth.supabase.from('expenses').select('status').eq('id', expenseId).single()
  if (!row) return { error: 'Expense not found.' }
  const ok = (row.status === 'pending' && decision !== 'void') || (row.status === 'approved' && decision === 'void')
  if (!ok) return { error: `A ${row.status} expense cannot be marked ${decision}.` }

  const { error } = await auth.supabase.from('expenses').update({
    status: decision,
    decided_by: auth.session.userId,
    decided_at: new Date().toISOString(),
    decision_note: note?.trim() || null,
  }).eq('id', expenseId)

  if (error) return { error: error.message }
  refresh()
  return { success: true, message: `Expense ${decision}.` }
}
