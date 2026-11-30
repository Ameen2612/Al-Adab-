import { createClient } from '@/utils/supabase/server'
import { fullName } from '@/utils/format'
import { ArrowLeft } from 'lucide-react'
import Link from 'next/link'
import RecordPaymentForm from './RecordPaymentForm'

export default async function RecordPaymentPage({ searchParams }: { searchParams: Promise<{ student?: string }> }) {
  const supabase = await createClient()
  const params = await searchParams

  const [studentsRes, balancesRes, accountsRes, sessionRes] = await Promise.all([
    supabase.from('students')
      .select('id, admission_number, profiles:student_profile_link(first_name, last_name), classes(name)')
      .order('admission_number'),
    supabase.from('student_balances').select('student_id, balance'),
    supabase.from('money_accounts').select('id, name, kind').eq('is_active', true).order('name'),
    supabase.from('academic_sessions').select('name, current_term').eq('is_current', true).single(),
  ])

  const balanceOf = new Map((balancesRes.data || []).map(b => [b.student_id, Number(b.balance)]))
  const students = (studentsRes.data || []).map((s: any) => ({
    id: s.id as string,
    name: fullName(s.profiles),
    admission: s.admission_number as string,
    className: (s.classes?.name as string) || '',
    balance: balanceOf.get(s.id) ?? 0,
  })).sort((a, b) => a.name.localeCompare(b.name))

  return (
    <div className="max-w-2xl mx-auto pb-20">
      <div className="flex items-center gap-4 mb-8">
        <Link href="/finance" className="p-2 hover:bg-slate-100 rounded-full text-slate-500"><ArrowLeft className="w-6 h-6" /></Link>
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Record payment</h1>
          <p className="text-slate-500">{sessionRes.data ? `${sessionRes.data.name} · ${sessionRes.data.current_term}` : 'No active session'}</p>
        </div>
      </div>
      <RecordPaymentForm students={students} accounts={accountsRes.data || []} initialStudentId={params.student} />
    </div>
  )
}
