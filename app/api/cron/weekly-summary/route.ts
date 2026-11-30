import { createAdminClient } from '@/utils/supabase/admin'
import { buildSummary } from '@/utils/finance-summary'
import { naira, methodLabel } from '@/utils/format'

// Weekly money summary emailed to the proprietor.
// Vercel calls this on the schedule in vercel.json and sends
// "Authorization: Bearer <CRON_SECRET>" automatically.
//
// Needs these environment variables:
//   CRON_SECRET       any long random string
//   RESEND_API_KEY    from resend.com (free tier is enough)
//   SUMMARY_FROM      e.g. "Al-Adab <reports@yourdomain.com>" (a domain verified in Resend)
// Without RESEND_API_KEY it does nothing but report what it would have sent.

const iso = (d: Date) => d.toISOString().slice(0, 10)

export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET
  if (!secret || request.headers.get('authorization') !== `Bearer ${secret}`) {
    return new Response('Unauthorized', { status: 401 })
  }

  const admin = createAdminClient()
  const to = new Date()
  const from = new Date(); from.setDate(to.getDate() - 6)
  const s = await buildSummary(admin, iso(from), iso(to))

  const { data: owners } = await admin.from('profiles').select('email, first_name').eq('role', 'proprietor')
  const recipients = (owners || []).map(o => o.email).filter(Boolean) as string[]

  const row = (k: string, v: string) => `<tr><td style="padding:6px 0;color:#4A5B53">${k}</td><td style="padding:6px 0;text-align:right;font-weight:600">${v}</td></tr>`
  const html = `
  <div style="font-family:system-ui,sans-serif;max-width:520px;margin:auto;color:#10201A">
    <h2 style="color:#0F6B45;margin-bottom:4px">Al-Adab weekly money summary</h2>
    <p style="margin-top:0;color:#4A5B53">${s.from} to ${s.to}</p>
    <table style="width:100%;border-collapse:collapse">
      ${row('Money in', naira(s.collected))}
      ${Object.entries(s.byMethod).map(([k, v]) => row('&nbsp;&nbsp;' + (methodLabel[k] || k), naira(v))).join('')}
      ${row('Money out (approved)', naira(s.spent))}
      ${row('Net for the week', naira(s.net))}
      <tr><td colspan="2"><hr style="border:none;border-top:1px solid #E3ECE6"></td></tr>
      ${row('Fees still owed', naira(s.owedTotal))}
      ${row('Students owing', String(s.owingCount))}
      ${row('Expenses waiting for your approval', `${s.pendingExpenses} (${naira(s.pendingTotal)})`)}
    </table>
    <p style="margin-top:24px"><a href="${process.env.NEXT_PUBLIC_SITE_URL ?? ''}/finance" style="background:#0F6B45;color:#fff;padding:10px 18px;border-radius:8px;text-decoration:none">Open the finance page</a></p>
  </div>`

  if (!process.env.RESEND_API_KEY || !process.env.SUMMARY_FROM) {
    return Response.json({ sent: false, reason: 'RESEND_API_KEY or SUMMARY_FROM not set', recipients, summary: s })
  }
  if (recipients.length === 0) return Response.json({ sent: false, reason: 'No proprietor email found' })

  const res = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { Authorization: `Bearer ${process.env.RESEND_API_KEY}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ from: process.env.SUMMARY_FROM, to: recipients, subject: `Al-Adab money summary, ${s.from} to ${s.to}`, html }),
  })
  return Response.json({ sent: res.ok, status: res.status, recipients: recipients.length })
}
