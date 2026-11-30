'use client'

import { Suspense, useState } from 'react'
import Link from 'next/link'
import Image from 'next/image'
import { useSearchParams } from 'next/navigation'
import { Mail, Loader2, MailCheck } from 'lucide-react'
import { createClient } from '@/utils/supabase/client'
import { requestPasswordReset } from './actions'

function Form() {
  const expired = useSearchParams().get('expired')
  const [email, setEmail] = useState('')
  const [loading, setLoading] = useState(false)
  const [sent, setSent] = useState<false | 'email' | 'school'>(false)
  const [error, setError] = useState<string | null>(null)

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    setError(null)
    const route = await requestPasswordReset(email)
    if (route.mode === 'invalid') {
      setLoading(false)
      setError('Please enter a valid email address.')
      return
    }
    if (route.mode === 'school') {
      setLoading(false)
      setSent('school')
      return
    }
    const supabase = createClient()
    const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), {
      redirectTo: `${window.location.origin}/auth/callback`,
    })
    setLoading(false)
    // Only surface real failures (rate limit, network). Never reveal whether the email has an account.
    if (error && /rate|limit|network|fetch/i.test(error.message)) {
      setError('Too many attempts or no connection. Please wait a few minutes and try again.')
      return
    }
    setSent('email')
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-brand-50 p-6">
      <div className="w-full max-w-md rounded-3xl border border-brand-100 bg-white p-8 shadow-xl shadow-brand-900/10">
        <Link href="/" className="mb-6 flex items-center gap-2.5">
          <Image src="/logo.png" alt="" width={40} height={40} className="h-10 w-10 object-contain" />
          <span className="font-display text-lg font-extrabold text-brand-900">Al-Adab</span>
        </Link>

        {sent ? (
          <div className="space-y-4 text-center">
            <MailCheck className="mx-auto h-12 w-12 text-brand-600" />
            {sent === 'school' ? (
              <>
                <h1 className="font-display text-2xl font-extrabold">Request sent to the school office</h1>
                <p className="text-slate-600">
                  The school office will give you a new temporary password. Please see them or ask your class teacher. You will choose your own password when you next sign in.
                </p>
              </>
            ) : (
              <>
                <h1 className="font-display text-2xl font-extrabold">Check your email</h1>
                <p className="text-slate-600">
                  If an account exists for <strong>{email}</strong>, we have sent a link to choose a new password. It can take a few minutes. Check spam too.
                </p>
              </>
            )}
            <Link href="/login" className="inline-block font-bold text-brand-600 hover:text-brand-700">&larr; Back to sign in</Link>
          </div>
        ) : (
          <>
            <h1 className="font-display text-2xl font-extrabold">Forgot your password?</h1>
            <p className="mb-6 mt-2 text-slate-600">Enter your email and we will send you a link to choose a new one.</p>
            {expired && (
              <div role="alert" className="mb-5 rounded-xl border-l-4 border-amber-500 bg-amber-50 p-4 text-sm text-amber-800">
                That link has expired or was already used. Request a new one below.
              </div>
            )}
            {error && <div role="alert" className="mb-5 rounded-xl border-l-4 border-red-500 bg-red-50 p-4 text-sm text-red-700">{error}</div>}
            <form onSubmit={submit} className="space-y-5">
              <div>
                <label htmlFor="email" className="mb-1.5 block text-sm font-semibold text-slate-700">Email address</label>
                <div className="relative">
                  <Mail className="pointer-events-none absolute left-3 top-1/2 h-5 w-5 -translate-y-1/2 text-slate-400" />
                  <input id="email" type="email" required autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com"
                    className="block w-full rounded-xl border border-brand-200 py-3 pl-10 pr-3 outline-none focus:border-brand-600 focus:ring-2 focus:ring-brand-600/20" />
                </div>
              </div>
              <button type="submit" disabled={loading} className="flex w-full items-center justify-center rounded-xl bg-brand-600 py-3.5 font-bold text-white hover:bg-brand-700 disabled:opacity-70">
                {loading ? <Loader2 className="h-5 w-5 animate-spin" /> : 'Send reset link'}
              </button>
            </form>
            <Link href="/login" className="mt-6 inline-block text-sm font-bold text-brand-600 hover:text-brand-700">&larr; Back to sign in</Link>
          </>
        )}
      </div>
    </div>
  )
}

export default function ForgotPasswordPage() {
  return <Suspense><Form /></Suspense>
}
