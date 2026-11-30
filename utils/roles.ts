// Shared role definitions. Safe to import from both server and client code.

export type Role =
  | 'admin'
  | 'principal'
  | 'teacher'
  | 'student'
  | 'parent'
  | 'bursar'
  | 'proprietor'

// Role groups used by pages, server actions and the sidebar.
// The database policies (supabase/migrations) use the same groupings.
export const ADMINS: Role[] = ['admin', 'proprietor']
export const LEADERS: Role[] = ['admin', 'proprietor', 'principal']
export const ACADEMIC_STAFF: Role[] = ['admin', 'proprietor', 'principal', 'teacher']
export const FINANCE: Role[] = ['admin', 'proprietor', 'bursar']
export const ALL_STAFF: Role[] = ['admin', 'proprietor', 'principal', 'teacher', 'bursar']
export const EVERYONE: Role[] = [...ALL_STAFF, 'student', 'parent']

export const roleLabels: Record<Role, string> = {
  admin: 'Administrator',
  proprietor: 'Proprietor',
  principal: 'Principal',
  teacher: 'Academic Staff',
  bursar: 'Bursar',
  student: 'Student',
  parent: 'Parent',
}

// Roles that can be given to a staff account from the Staff page.
export const STAFF_ROLES: Role[] = ['teacher', 'principal', 'bursar', 'admin', 'proprietor']
