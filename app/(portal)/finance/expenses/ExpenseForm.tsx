'use client'

import { createExpense } from '../ledger-actions'
import { Loader2, Plus } from 'lucide-react'
import { useRef, useState } from 'react'
import { useRouter } from 'next/navigation'
import { toast } from 'sonner'

export default function ExpenseForm({ categories, accounts }: { categories: { id: string; name: string }[]; accounts: { id: string; name: string }[] }) {
  const [busy, setBusy] = useState(false)
  const ref = useRef<HTMLFormElement>(null)
  const router = useRouter()
  const today = new Date().toISOString().slice(0, 10)

  const submit = async (formData: FormData) => {
    setBusy(true)
    const res = await createExpense(formData)
    setBusy(false)
    if (res?.success) { toast.success(res.message); ref.current?.reset(); router.refresh() }
    else toast.error(res?.error || 'Could not save')
  }

  const input = 'w-full p-2.5 border border-slate-200 rounded-lg bg-white outline-none focus:ring-2 focus:ring-green-600'

  return (
    <form ref={ref} action={submit} className="bg-white rounded-xl border border-slate-200 shadow-sm p-5 grid sm:grid-cols-6 gap-3">
      <input name="description" required placeholder="What was it for?" className={`${input} sm:col-span-3`} />
      <input name="amount" type="number" step="0.01" min="0.01" required placeholder="Amount (₦)" className={`${input} sm:col-span-1`} />
      <input name="spentOn" type="date" defaultValue={today} max={today} required className={`${input} sm:col-span-2`} />
      <select name="categoryId" required defaultValue="" className={`${input} sm:col-span-2`}>
        <option value="" disabled>Category</option>
        {categories.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
      </select>
      <select name="accountId" required defaultValue="" className={`${input} sm:col-span-2`}>
        <option value="" disabled>Paid from</option>
        {accounts.map(a => <option key={a.id} value={a.id}>{a.name}</option>)}
      </select>
      <input name="payee" placeholder="Paid to (optional)" className={`${input} sm:col-span-1`} />
      <button disabled={busy} className="sm:col-span-1 py-2.5 bg-green-700 text-white rounded-lg font-bold hover:bg-green-800 disabled:opacity-50 flex items-center justify-center gap-1">
        {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : <><Plus className="w-4 h-4" /> Add</>}
      </button>
    </form>
  )
}
