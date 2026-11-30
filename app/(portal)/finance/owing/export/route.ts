import { createClient } from '@/utils/supabase/server'
import { getSession } from '@/utils/supabase/auth'
import { FINANCE } from '@/utils/roles'
import { fullName } from '@/utils/format'

// CSV of everyone who owes, for Excel or sharing.
export async function GET(request: Request) {
  const session = await getSession()
  if (!session || !FINANCE.includes(session.role)) return new Response('Forbidden', { status: 403 })

  const classId = new URL(request.url).searchParams.get('classId')
  const supabase = await createClient()
  const [{ data: students }, { data: balances }] = await Promise.all([
    supabase.from('students').select('id, admission_number, current_class_id, profiles:student_profile_link(first_name, last_name, phone_number), classes(name)'),
    supabase.from('student_balances').select('student_id, total_charged, total_paid, balance').gt('balance', 0),
  ])
  const byId = new Map((students || []).map((s: any) => [s.id, s]))
  const q = (v: unknown) => `"${String(v ?? '').replace(/"/g, '""')}"`

  const lines = ['Name,Admission No,Class,Phone,Charged,Paid,Owes']
  for (const b of (balances || []).sort((a, b) => Number(b.balance) - Number(a.balance))) {
    const s: any = byId.get(b.student_id)
    if (!s || (classId && s.current_class_id !== classId)) continue
    lines.push([fullName(s.profiles), s.admission_number, s.classes?.name, s.profiles?.phone_number, b.total_charged, b.total_paid, b.balance].map(q).join(','))
  }

  return new Response(lines.join('\n'), {
    headers: { 'Content-Type': 'text/csv', 'Content-Disposition': 'attachment; filename="who-owes.csv"' },
  })
}
