'use client'

import { billTerm } from './ledger-actions'
import { Loader2, Receipt } from 'lucide-react'
import { useState } from 'react'
import { toast } from 'sonner'

export default function BillTermCard({ term }: { term: string }) {
  const [busy, setBusy] = useState(false)

  const run = async () => {
    if (!confirm(`Charge every student their ${term} fees now? Students already charged are skipped.`)) return
    setBusy(true)
    const res = await billTerm(term)
    setBusy(false)
    if (res?.success) toast.success(res.message)
    else toast.error(res?.error || 'Billing failed')
  }

  return (
    <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm flex flex-col justify-between">
      <div>
        <div className="flex items-center justify-between mb-3">
          <h3 className="font-semibold text-slate-700">Bill {term}</h3>
          <div className="p-2 bg-green-100 text-brand-600 rounded-lg"><Receipt className="w-5 h-5" /></div>
        </div>
        <p className="text-sm text-slate-500">Adds this term&apos;s fees to every student&apos;s account, using the fee structure. Safe to press again.</p>
      </div>
      <button onClick={run} disabled={busy} className="mt-4 w-full py-2.5 bg-brand-600 text-white rounded-lg font-bold hover:bg-brand-700 disabled:opacity-50 flex items-center justify-center gap-2">
        {busy ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Charge fees now'}
      </button>
    </div>
  )
}
