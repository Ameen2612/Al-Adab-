'use client'

import { setOpeningBalance } from '../../ledger-actions'
import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { toast } from 'sonner'

export default function OpeningBalanceForm({ studentId }: { studentId: string }) {
  const [busy, setBusy] = useState(false)
  const router = useRouter()

  const submit = async (formData: FormData) => {
    setBusy(true)
    const res = await setOpeningBalance(formData)
    setBusy(false)
    if (res?.success) { toast.success(res.message); router.refresh() }
    else toast.error(res?.error || 'Could not save')
  }

  return (
    <form action={submit} className="bg-white rounded-xl border border-slate-200 p-5 flex flex-col sm:flex-row sm:items-end gap-3">
      <input type="hidden" name="studentId" value={studentId} />
      <div className="flex-1">
        <label className="block text-sm font-medium text-slate-700 mb-1">Amount owed from before the portal (₦)</label>
        <input name="amount" type="number" step="0.01" min="0.01" required className="w-full p-2.5 border border-slate-200 rounded-lg outline-none focus:ring-2 focus:ring-brand-500" placeholder="From the paper ledger" />
      </div>
      <button disabled={busy} className="px-5 py-2.5 bg-slate-900 text-white rounded-lg font-bold hover:bg-slate-800 disabled:opacity-50">Add old balance</button>
    </form>
  )
}
