import Link from 'next/link'
import { createAdminClient } from '@/utils/supabase/admin'
import { requireRole } from '@/utils/supabase/auth'
import { ADMINS } from '@/utils/roles'
import RequestRow from './RequestRow'

export const dynamic = 'force-dynamic'

export default async function ResetRequestsPage() {
  await requireRole(ADMINS)

  const admin = createAdminClient()
  const { data } = await admin
    .from('password_reset_requests')
    .select('id, requested_at, profile_id, profiles:profile_id(first_name, last_name, email)')
    .eq('status', 'pending')
    .order('requested_at')

  const ids = (data || []).map((r: any) => r.profile_id)
  const { data: studs } = ids.length
    ? await admin.from('students').select('profile_id, admission_number').in('profile_id', ids)
    : { data: [] as any[] }
  const adm = new Map((studs || []).map((s: any) => [s.profile_id, s.admission_number]))

  return (
    <div className="mx-auto max-w-3xl space-y-6 p-6">
      <div>
        <Link href="/students" className="text-sm font-bold text-brand-600 hover:text-brand-700">&larr; Students</Link>
        <h1 className="mt-2 text-2xl font-bold text-slate-900">Password reset requests</h1>
        <p className="text-slate-500">Students who tapped &ldquo;Forgot password?&rdquo;. Issue a new temporary password and hand it to them in person.</p>
      </div>

      {data && data.length > 0 ? (
        <ul className="space-y-3">
          {data.map((r: any) => (
            <RequestRow
              key={r.id}
              id={r.id}
              name={`${r.profiles?.last_name ?? ''} ${r.profiles?.first_name ?? ''}`.trim() || 'Student'}
              email={r.profiles?.email ?? ''}
              admission={adm.get(r.profile_id) ?? ''}
              when={new Date(r.requested_at).toLocaleString('en-GB', { dateStyle: 'medium', timeStyle: 'short' })}
            />
          ))}
        </ul>
      ) : (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center text-slate-500">No pending requests.</div>
      )}
    </div>
  )
}
