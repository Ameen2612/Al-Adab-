'use client'

import { reverseLedgerEntry } from '../../ledger-actions'
import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { toast } from 'sonner'

export default function ReverseButton({ entryId }: { entryId: string }) {
  const [busy, setBusy] = useState(false)
  const router = useRouter()

  const run = async () => {
    const reason = prompt('Why is this entry being reversed? (required)')
    if (!reason?.trim()) return
    setBusy(true)
    const res = await reverseLedgerEntry(entryId, reason)
    setBusy(false)
    if (res?.success) { toast.success(res.message); router.refresh() }
    else toast.error(res?.error || 'Could not reverse')
  }

  return <button onClick={run} disabled={busy} className="text-xs text-red-600 font-medium hover:underline disabled:opacity-50">Reverse</button>
}
