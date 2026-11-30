'use client'

import { recordLedgerPayment } from '../ledger-actions'
import { naira } from '@/utils/format'
import { CheckCircle, Loader2, Search } from 'lucide-react'
import Link from 'next/link'
import { useMemo, useState } from 'react'
import { toast } from 'sonner'

type Student = { id: string; name: string; admission: string; className: string; balance: number }
type Account = { id: string; name: string; kind: string }

// The money account that usually goes with each payment method
const defaultAccountKind: Record<string, string> = { cash: 'cash', transfer: 'bank', pos: 'pos' }

export default function RecordPaymentForm({
  students, accounts, initialStudentId,
}: { students: Student[]; accounts: Account[]; initialStudentId?: string }) {
  const [query, setQuery] = useState('')
  const [studentId, setStudentId] = useState(initialStudentId || '')
  const [method, setMethod] = useState('cash')
  const [accountId, setAccountId] = useState(accounts.find(a => a.kind === 'cash')?.id || accounts[0]?.id || '')
  const [saving, setSaving] = useState(false)
  const [done, setDone] = useState<{ id: string; receiptNo: string } | null>(null)

  const matches = useMemo(() => {
    const q = query.trim().toLowerCase()
    const list = q ? students.filter(s => s.name.toLowerCase().includes(q) || s.admission.toLowerCase().includes(q)) : students
    return list.slice(0, 100)
  }, [students, query])

  const selected = students.find(s => s.id === studentId)

  const changeMethod = (m: string) => {
    setMethod(m)
    const match = accounts.find(a => a.kind === defaultAccountKind[m])
    if (match) setAccountId(match.id)
  }

  const submit = async (formData: FormData) => {
    setSaving(true)
    const res = await recordLedgerPayment(formData)
    setSaving(false)
    if (res?.success && res.id) {
      toast.success(res.message)
      setDone({ id: res.id, receiptNo: res.receiptNo })
    } else {
      toast.error(res?.error || 'Could not record payment')
    }
  }

  if (done) {
    return (
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-8 text-center">
        <div className="w-16 h-16 bg-green-100 text-green-700 rounded-full flex items-center justify-center mx-auto mb-4"><CheckCircle className="w-8 h-8" /></div>
        <h2 className="text-xl font-bold text-slate-900">Payment recorded</h2>
        <p className="text-slate-500 mt-1">Receipt {done.receiptNo}</p>
        <div className="flex flex-col sm:flex-row gap-3 mt-6">
          <Link href={`/finance/receipt/${done.id}`} className="flex-1 py-3 bg-green-700 text-white rounded-lg font-bold hover:bg-green-800">View / print receipt</Link>
          <button onClick={() => { setDone(null); setStudentId(''); setQuery('') }} className="flex-1 py-3 border border-slate-300 rounded-lg font-bold text-slate-700 hover:bg-slate-50">Record another</button>
        </div>
      </div>
    )
  }

  return (
    <form action={submit} className="bg-white rounded-xl border border-slate-200 shadow-sm p-6 sm:p-8 space-y-6">
      <div>
        <label className="block text-sm font-medium text-slate-700 mb-2">Student</label>
        <div className="relative mb-2">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 w-4 h-4" />
          <input value={query} onChange={e => setQuery(e.target.value)} placeholder="Type a name or admission number"
            className="w-full pl-9 pr-3 py-2.5 border border-slate-200 rounded-lg outline-none focus:ring-2 focus:ring-green-600" />
        </div>
        <select name="studentId" required value={studentId} onChange={e => setStudentId(e.target.value)} size={5}
          className="w-full border border-slate-200 rounded-lg outline-none focus:ring-2 focus:ring-green-600 bg-white">
          {matches.map(s => (
            <option key={s.id} value={s.id}>{s.name} · {s.admission}{s.className ? ` · ${s.className}` : ''}</option>
          ))}
        </select>
        {selected && (
          <p className="mt-2 text-sm">
            <span className="text-slate-500">Owes now: </span>
            <span className={`font-bold ${selected.balance > 0 ? 'text-red-600' : 'text-green-700'}`}>{naira(selected.balance)}</span>
            <Link href={`/finance/student/${selected.id}`} className="ml-3 text-green-700 font-medium hover:underline">View statement</Link>
          </p>
        )}
      </div>

      <div>
        <label className="block text-sm font-medium text-slate-700 mb-2">Amount (₦)</label>
        <input name="amount" type="number" step="0.01" min="0.01" required inputMode="decimal" placeholder="0.00"
          className="w-full p-4 border border-slate-200 rounded-lg outline-none focus:ring-2 focus:ring-green-600 font-mono text-xl" />
      </div>

      <div className="grid sm:grid-cols-2 gap-6">
        <div>
          <label className="block text-sm font-medium text-slate-700 mb-2">How was it paid?</label>
          <select name="method" value={method} onChange={e => changeMethod(e.target.value)} className="w-full p-3 border border-slate-200 rounded-lg bg-white outline-none focus:ring-2 focus:ring-green-600">
            <option value="cash">Cash</option>
            <option value="transfer">Bank transfer</option>
            <option value="pos">POS</option>
          </select>
        </div>
        <div>
          <label className="block text-sm font-medium text-slate-700 mb-2">Money went into</label>
          <select name="accountId" value={accountId} onChange={e => setAccountId(e.target.value)} required className="w-full p-3 border border-slate-200 rounded-lg bg-white outline-none focus:ring-2 focus:ring-green-600">
            {accounts.map(a => <option key={a.id} value={a.id}>{a.name}</option>)}
          </select>
        </div>
      </div>

      <div className="grid sm:grid-cols-2 gap-6">
        <div>
          <label className="block text-sm font-medium text-slate-700 mb-2">Date paid</label>
          <input name="paidOn" type="date" defaultValue={new Date().toISOString().slice(0, 10)} max={new Date().toISOString().slice(0, 10)} required
            className="w-full p-3 border border-slate-200 rounded-lg outline-none focus:ring-2 focus:ring-green-600" />
        </div>
        <div>
          <label className="block text-sm font-medium text-slate-700 mb-2">Paid by (optional)</label>
          <input name="payerName" placeholder="e.g. Mrs. Adeyemi" className="w-full p-3 border border-slate-200 rounded-lg outline-none focus:ring-2 focus:ring-green-600" />
        </div>
      </div>

      <div>
        <label className="block text-sm font-medium text-slate-700 mb-2">Note (optional)</label>
        <input name="note" placeholder="e.g. Part payment, Zenith transfer" className="w-full p-3 border border-slate-200 rounded-lg outline-none focus:ring-2 focus:ring-green-600" />
      </div>

      <button disabled={saving || !studentId} className="w-full py-4 bg-green-700 text-white rounded-xl font-bold text-lg hover:bg-green-800 disabled:opacity-50 flex items-center justify-center gap-2">
        {saving ? <Loader2 className="w-5 h-5 animate-spin" /> : <><CheckCircle className="w-6 h-6" /> Confirm payment</>}
      </button>
    </form>
  )
}
