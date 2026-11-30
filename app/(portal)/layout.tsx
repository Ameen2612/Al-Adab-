import { redirect } from 'next/navigation'
import PortalShell from '@/components/dashboard/PortalShell'
import { getSession } from '@/utils/supabase/auth'

// Server layout: every portal page is behind a signed-in user with a profile,
// and the menu/header get the role on the first render (no flicker).
export default async function PortalLayout({ children }: { children: React.ReactNode }) {
  const session = await getSession()
  if (!session) redirect('/login')

  return (
    <PortalShell role={session.role} userProfile={session.profile}>
      {children}
    </PortalShell>
  )
}
