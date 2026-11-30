import { requireRole } from '@/utils/supabase/auth'

export default async function Layout({ children }: { children: React.ReactNode }) {
  await requireRole(['admin', 'proprietor', 'teacher'])
  return <>{children}</>
}
