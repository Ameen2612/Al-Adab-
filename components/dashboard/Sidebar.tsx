'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import {
  LayoutDashboard,
  Users,
  GraduationCap,
  CreditCard,
  FileText,
  Settings,
  LogOut,
  BookOpen,
  CalendarCheck,
  Megaphone,
  Globe,
  Shield,
  Calendar
} from 'lucide-react'
import { createClient } from '@/utils/supabase/client'
import { useRouter } from 'next/navigation'
import Image from 'next/image'
import { ACADEMIC_STAFF, ADMINS, EVERYONE, FINANCE, LEADERS, type Role } from '@/utils/roles'

// Who sees which menu item. The pages and server actions enforce the same
// rules; hiding a link is only a convenience, never the protection.
const allMenuItems: { icon: any; label: string; href: string; roles: Role[] }[] = [
  { icon: LayoutDashboard, label: 'Overview', href: '/dashboard', roles: EVERYONE },
  { icon: Users, label: 'Students', href: '/students', roles: ACADEMIC_STAFF },
  { icon: BookOpen, label: 'Academics', href: '/academics/subjects', roles: ACADEMIC_STAFF },
  { icon: Users, label: 'Classes', href: '/academics/classes', roles: ACADEMIC_STAFF },
  { icon: CalendarCheck, label: 'Attendance', href: '/attendance', roles: ['admin', 'proprietor', 'teacher'] },
  { icon: Calendar, label: 'Timetable', href: '/academics/timetable', roles: ACADEMIC_STAFF },
  { icon: GraduationCap, label: 'Results', href: '/results/upload', roles: ACADEMIC_STAFF },
  { icon: CreditCard, label: 'Finance', href: '/finance', roles: FINANCE },
  { icon: FileText, label: 'Admissions', href: '/admissions-portal', roles: ADMINS },
  { icon: Megaphone, label: 'Notices', href: '/communication', roles: LEADERS },
  { icon: Globe, label: 'Website CMS', href: '/website-admin', roles: ADMINS },
  { icon: Shield, label: 'Staff', href: '/staff', roles: LEADERS },
  { icon: Settings, label: 'Settings', href: '/settings', roles: EVERYONE },
]

// The role comes from the server (see app/(portal)/layout.tsx), so the menu
// is correct on first paint instead of loading after the page.
export default function Sidebar({ role, onClose }: { role: Role; onClose?: () => void }) {
  const pathname = usePathname()
  const router = useRouter()
  const supabase = createClient()

  const handleLogout = async () => {
    await supabase.auth.signOut()
    router.push('/login')
  }

  const visibleItems = allMenuItems.filter(item => item.roles.includes(role))

  return (
    <aside className="w-64 bg-brand-900 text-white flex flex-col h-full border-r border-brand-800 overflow-hidden">

      {/* Brand */}
      <div className="h-16 flex items-center px-6 border-b border-brand-800 shrink-0">
        <div className="flex items-center font-bold text-xl">
          <div className="relative w-10 h-10 shrink-0 mr-2">
             <Image
               src="/logo.png"
               alt="Logo"
               fill
               sizes="40px"
               className="object-contain p-0.5"
               unoptimized
             />
          </div>
          <span>Al-Adab</span>
        </div>
      </div>

      {/* Navigation */}
      <nav className="flex-1 p-4 space-y-2 overflow-y-auto custom-scrollbar min-h-0">
        {visibleItems.map((item) => {
          const isActive = item.href === '/dashboard'
            ? pathname === '/dashboard'
            : pathname.startsWith(item.href)

          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={onClose}
              className={`flex items-center gap-3 px-4 py-3 rounded-lg transition-colors ${
                isActive
                  ? 'bg-brand-600 text-white'
                  : 'text-brand-200 hover:bg-brand-800 hover:text-white'
              }`}
            >
              <item.icon className="w-5 h-5 flex-shrink-0" />
              <span className="font-medium">{item.label}</span>
            </Link>
          )
        })}
      </nav>

      {/* Footer / Logout */}
      <div className="p-4 border-t border-brand-800 shrink-0">
        <button
          onClick={handleLogout}
          className="flex items-center gap-3 px-4 py-3 w-full rounded-lg text-red-400 hover:bg-red-900/20 hover:text-red-300 transition-colors"
        >
          <LogOut className="w-5 h-5 flex-shrink-0" />
          <span className="font-medium">Sign Out</span>
        </button>
      </div>
    </aside>
  )
}
