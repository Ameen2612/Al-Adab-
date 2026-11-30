'use client'

import { decideExpense } from '../ledger-actions'
import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { toast } from 'sonner'

export default function ExpenseActions({ id, status }: { id: string; status: string }) {
  const [busy, setBusy] = useState(false)
  const router = useRouter()

  const act = async (decision: 'approved' | 'rejected' | 'void') => {
    let note: string | undefined
    if (decision !== 'approved') {
      note = prompt(decision === 'void' ? 'Why is this expense being voided?' : 'Why is it rejected?') || undefined
      if (!note) return
    }
    setBusy(true)
    const res = await decideExpense(id, decision, note)
    setBusy(false)
    if (res?.success) { toast.success(res.message); router.refresh() }
    else toast.error(res?.error || 'Failed')
  }

  if (status === 'pending') {
    return (
      <div className="flex gap-2">
        <button disabled={busy} onClick={() => act('approved')} className="text-xs font-bold text-green-700 hover:underline disabled:opacity-50">Approve</button>
        <button disabled={busy} onClick={() => act('rejected')} className="text-xs font-bold text-red-600 hover:underline disabled:opacity-50">Reject</button>
      </div>
    )
  }
  if (status === 'approved') {
    return <button disabled={busy} onClick={() => act('void')} className="text-xs font-bold text-slate-500 hover:underline disabled:opacity-50">Void</button>
  }
  return null
}
