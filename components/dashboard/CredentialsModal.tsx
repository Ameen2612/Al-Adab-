'use client'

import { Copy, Download, KeyRound, X } from 'lucide-react'
import { toast } from 'sonner'

type Login = { name: string; email: string; password: string }

// Shows freshly issued logins once. Passwords are random and are never stored
// in readable form, so this is the only time they can be copied.
export default function CredentialsModal({ logins, onClose }: { logins: Login[]; onClose: () => void }) {
  const asText = logins.map(l => `${l.name}\nLogin: ${l.email}\nPassword: ${l.password}`).join('\n\n')

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(asText)
      toast.success('Copied to clipboard')
    } catch {
      toast.error('Could not copy. Select the text manually.')
    }
  }

  const download = () => {
    const quote = (v: string) => `"${v.replace(/"/g, '""')}"`
    const csv = ['Name,Login,Temporary Password', ...logins.map(l => [l.name, l.email, l.password].map(quote).join(','))].join('\n')
    const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv' }))
    const a = document.createElement('a')
    a.href = url
    a.download = 'new-logins.csv'
    a.click()
    URL.revokeObjectURL(url)
  }

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center bg-slate-900/60 backdrop-blur-sm p-4">
      <div className="bg-white rounded-xl shadow-xl max-w-lg w-full overflow-hidden flex flex-col max-h-[90vh]">
        <div className="p-4 border-b border-slate-100 flex justify-between items-center bg-slate-50">
          <h3 className="font-bold text-slate-800 flex items-center gap-2">
            <KeyRound className="w-5 h-5 text-green-700" /> New login{logins.length > 1 ? 's' : ''}
          </h3>
          <button onClick={onClose} className="p-1 hover:bg-slate-200 rounded-full text-slate-500" aria-label="Close">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-4 overflow-y-auto space-y-3">
          <p className="text-sm text-amber-800 bg-amber-50 border border-amber-200 rounded-lg p-3">
            Copy these now. They are shown only once. Each person must choose a new password the first time they sign in.
          </p>
          {logins.map((l, i) => (
            <div key={i} className="border border-slate-200 rounded-lg p-3 text-sm">
              <p className="font-semibold text-slate-900">{l.name}</p>
              <p className="text-slate-600">Login: <span className="font-mono select-all">{l.email}</span></p>
              <p className="text-slate-600">Password: <span className="font-mono select-all">{l.password}</span></p>
            </div>
          ))}
        </div>

        <div className="p-4 border-t border-slate-100 flex gap-3">
          <button onClick={copy} className="flex-1 py-2.5 border border-slate-300 rounded-lg font-bold text-slate-700 hover:bg-slate-50 flex items-center justify-center gap-2">
            <Copy className="w-4 h-4" /> Copy
          </button>
          {logins.length > 1 && (
            <button onClick={download} className="flex-1 py-2.5 border border-slate-300 rounded-lg font-bold text-slate-700 hover:bg-slate-50 flex items-center justify-center gap-2">
              <Download className="w-4 h-4" /> CSV
            </button>
          )}
          <button onClick={onClose} className="flex-1 py-2.5 bg-slate-900 text-white rounded-lg font-bold hover:bg-slate-800">
            Done
          </button>
        </div>
      </div>
    </div>
  )
}
