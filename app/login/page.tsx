'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { createClient } from '@/utils/supabase/client'
import { Mail, Lock, Loader2, ArrowRight } from 'lucide-react'
import Link from 'next/link'
import Image from 'next/image'

export default function LoginPage() {
  const router = useRouter()
  const supabase = createClient()
  
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  
  // Form States
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    setError(null)

    const { error } = await supabase.auth.signInWithPassword({
      email,
      password,
    })

    if (error) {
      setError(error.message)
      setLoading(false)
    } else {
      // Login Successful -> Redirect to Dashboard
      // (We will build the dashboard next, so for now it might 404, which is fine)
      router.push('/dashboard') 
      router.refresh()
    }
  }

  const field = 'block w-full rounded-xl border border-brand-200 py-3 pl-10 pr-3 outline-none focus:border-brand-600 focus:ring-2 focus:ring-brand-600/20'
  return (
    <div className="grid min-h-screen w-full lg:grid-cols-2">
      <div className="relative hidden flex-col justify-between overflow-hidden bg-brand-900 p-12 text-white lg:flex">
        <Image src="/school.jpg" alt="" fill priority className="object-cover opacity-25" />
        <div className="absolute inset-0 bg-gradient-to-b from-brand-900/40 to-brand-950" />
        <Link href="/" className="relative flex items-center gap-3">
          <Image src="/logo.png" alt="" width={52} height={52} className="h-[52px] w-[52px] object-contain" />
          <span className="font-display text-2xl font-extrabold">Al-Adab</span>
        </Link>
        <div className="relative">
          <h1 className="max-w-md font-display text-5xl font-extrabold leading-[1.08]">Knowledge is light.</h1>
          <p className="mt-4 max-w-md text-lg text-brand-100">Staff, parents and students sign in here to reach results, attendance and fees.</p>
        </div>
      </div>

      <div className="flex flex-col bg-white">
        <div className="relative overflow-hidden bg-brand-900 px-6 pb-14 pt-10 text-white lg:hidden">
          <Image src="/school.jpg" alt="" fill className="object-cover opacity-20" />
          <div className="relative">
            <Link href="/" className="flex items-center gap-2.5">
              <Image src="/logo.png" alt="" width={44} height={44} className="h-11 w-11 object-contain" />
              <span className="font-display text-xl font-extrabold">Al-Adab</span>
            </Link>
            <p className="mt-8 font-display text-3xl font-extrabold leading-tight">Knowledge is light.</p>
          </div>
        </div>

        <div className="-mt-6 flex flex-1 items-center justify-center rounded-t-3xl bg-white p-6 lg:mt-0 lg:rounded-none lg:p-12">
          <div className="w-full max-w-sm space-y-7">
            <div>
              <h2 className="font-display text-3xl font-extrabold">Welcome back</h2>
              <p className="mt-2 text-slate-600">Enter your details to sign in.</p>
            </div>

            {error && <div role="alert" className="rounded-xl border-l-4 border-red-500 bg-red-50 p-4 text-sm text-red-700">{error}</div>}

            <form onSubmit={handleLogin} className="space-y-5">
              <div>
                <label htmlFor="email" className="mb-1.5 block text-sm font-semibold text-slate-700">Email address</label>
                <div className="relative">
                  <Mail className="pointer-events-none absolute left-3 top-1/2 h-5 w-5 -translate-y-1/2 text-slate-400" />
                  <input id="email" type="email" required autoComplete="username" value={email} onChange={(e) => setEmail(e.target.value)} className={field} placeholder="you@example.com" />
                </div>
              </div>
              <div>
                <div className="mb-1.5 flex items-center justify-between">
                  <label htmlFor="password" className="text-sm font-semibold text-slate-700">Password</label>
                  <Link href="/forgot-password" className="text-sm font-bold text-brand-600 hover:text-brand-700">Forgot password?</Link>
                </div>
                <div className="relative">
                  <Lock className="pointer-events-none absolute left-3 top-1/2 h-5 w-5 -translate-y-1/2 text-slate-400" />
                  <input id="password" type="password" required autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} className={field} placeholder="••••••••" />
                </div>
              </div>
              <button type="submit" disabled={loading} className="flex w-full items-center justify-center rounded-xl bg-brand-600 px-4 py-3.5 font-bold text-white transition-colors hover:bg-brand-700 disabled:cursor-not-allowed disabled:opacity-70">
                {loading ? (<><Loader2 className="-ml-1 mr-2 h-5 w-5 animate-spin" />Signing in...</>) : (<>Sign in <ArrowRight className="ml-2 h-5 w-5" /></>)}
              </button>
            </form>

            <p className="text-sm leading-relaxed text-slate-500">
              New accounts are created by the school. First time here? Use the password the school gave you, then choose your own.
            </p>
            <div className="flex items-center justify-between text-sm font-bold text-brand-600">
              <Link href="/" className="hover:text-brand-700">&larr; Back to school website</Link>
              <Link href="/admissions" className="hover:text-brand-700">Apply for admission</Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
