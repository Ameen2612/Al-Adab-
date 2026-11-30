'use client'

import { useState } from 'react'
import Link from 'next/link'
import Image from 'next/image'
import { useRouter } from 'next/navigation'
import { Lock, Loader2 } from 'lucide-react'
import { toast } from 'sonner'
import { changePassword } from '@/app/(portal)/settings/actions'

export default function ResetPasswordPage() {
  const router = useRouter()
  const [loading, setLoading] = useState(false)
  const [expired, setExpired] = useState(false)

  const submit = async (formData: FormData) => {
    setLoading(true)
    const res = await changePassword(formData)
    if (res?.success) {
      toast.success('Password updated.')
      router.push('/dashboard')
      router.refresh()
      return
    }
    if (res?.error?.includes('session has expired')) setExpired(true)
    else toast.error(res?.error || 'Could not change password.')
    setLoading(false)
  }

  const input = 'w-full rounded-xl border border-brand-200 py-3 pl-10 pr-3 outline-none focus:border-brand-600 focus:ring-2 focus:ring-brand-600/20'

  return (
    <div className="flex min-h-screen items-center justify-center bg-brand-50 p-6">
      <div className="w-full max-w-md rounded-3xl border border-brand-100 bg-white p-8 shadow-xl shadow-brand-900/10">
        <Link href="/" className="mb-6 flex items-center gap-2.5">
          <Image src="/logo.png" alt="" width={40} height={40} className="h-10 w-10 object-contain" />
          <span className="font-display text-lg font-extrabold text-brand-900">Al-Adab</span>
        </Link>

        {expired ? (
          <div className="space-y-4">
            <h1 className="font-display text-2xl font-extrabold">This link has expired</h1>
            <p className="text-slate-600">Reset links work once and for a short time. Request a new one.</p>
            <Link href="/forgot-password" className="block rounded-xl bg-brand-600 py-3.5 text-center font-bold text-white hover:bg-brand-700">Get a new link</Link>
          </div>
        ) : (
          <>
            <h1 className="font-display text-2xl font-extrabold">Choose a new password</h1>
            <p className="mb-6 mt-2 text-slate-600">Pick something you have not used elsewhere.</p>
            <form action={submit} className="space-y-4">
              <div>
                <label htmlFor="password" className="mb-1.5 block text-sm font-semibold text-slate-700">New password</label>
                <div className="relative">
                  <Lock className="pointer-events-none absolute left-3 top-1/2 h-5 w-5 -translate-y-1/2 text-slate-400" />
                  <input id="password" name="password" type="password" required minLength={8} autoComplete="new-password" className={input} />
                </div>
                <p className="mt-1 text-xs text-slate-500">At least 8 characters.</p>
              </div>
              <div>
                <label htmlFor="confirmPassword" className="mb-1.5 block text-sm font-semibold text-slate-700">Confirm new password</label>
                <div className="relative">
                  <Lock className="pointer-events-none absolute left-3 top-1/2 h-5 w-5 -translate-y-1/2 text-slate-400" />
                  <input id="confirmPassword" name="confirmPassword" type="password" required minLength={8} autoComplete="new-password" className={input} />
                </div>
              </div>
              <button type="submit" disabled={loading} className="flex w-full items-center justify-center rounded-xl bg-brand-600 py-3.5 font-bold text-white hover:bg-brand-700 disabled:opacity-70">
                {loading ? <Loader2 className="h-5 w-5 animate-spin" /> : 'Save password'}
              </button>
            </form>
          </>
        )}
      </div>
    </div>
  )
}
