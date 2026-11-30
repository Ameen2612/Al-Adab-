'use client'

import { useState } from 'react'
import { Loader2 } from 'lucide-react'
import { toast } from 'sonner'
import CredentialsModal from '@/components/dashboard/CredentialsModal'
import { issueRequestedReset, dismissResetRequest } from './actions'

export default function RequestRow({ id, name, email, admission, when }: { id: string; name: string; email: string; admission: string; when: string }) {
  const [busy, setBusy] = useState(false)
  const [logins, setLogins] = useState<{ name: string; email: string; password: string }[] | null>(null)

  const issue = async () => {
    setBusy(true)
    const res: any = await issueRequestedReset(id)
    setBusy(false)
    if (res?.success && res.logins) setLogins(res.logins)
    else toast.error(res?.error || 'Could not reset.')
  }
  const dismiss = async () => {
    setBusy(true)
    const res: any = await dismissResetRequest(id)
    setBusy(false)
    if (res?.error) toast.error(res.error)
  }

  return (
    <>
      <li className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-4">
        <div className="min-w-0">
          <p className="font-bold text-slate-900">{name}</p>
          <p className="text-sm text-slate-500">{email} · {admission} · asked {when}</p>
        </div>
        <div className="flex gap-2">
          <button onClick={dismiss} disabled={busy} className="rounded-lg border border-slate-300 px-3 py-2 text-sm font-bold text-slate-700 hover:bg-slate-50 disabled:opacity-60">Dismiss</button>
          <button onClick={issue} disabled={busy} className="flex items-center gap-2 rounded-lg bg-brand-600 px-4 py-2 text-sm font-bold text-white hover:bg-brand-700 disabled:opacity-60">
            {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : 'Issue new password'}
          </button>
        </div>
      </li>
      {logins && <CredentialsModal logins={logins} onClose={() => setLogins(null)} />}
    </>
  )
}
