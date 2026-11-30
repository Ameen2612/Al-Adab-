import { requireRole } from '@/utils/supabase/auth'
import { FINANCE } from '@/utils/roles'

// Server-side gate for this whole section (works for client pages too).
export default async function Layout({ children }: { children: React.ReactNode }) {
  await requireRole(FINANCE)
  return <>{children}</>
}
