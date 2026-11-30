'use server'

import { createAdminClient } from '@/utils/supabase/admin'
import { authorize } from '@/utils/supabase/auth'
import { ADMINS, STAFF_ROLES, type Role } from '@/utils/roles'
import { generatePassword, type IssuedLogin } from '@/utils/passwords'
import { revalidatePath } from 'next/cache'

const TEMP_LOGIN_FLAG = { must_change_password: true }

// Only a proprietor can create or change another proprietor. Administrators
// manage everyone else on the staff list.
function canAssign(callerRole: Role, targetRole: Role) {
  if (!STAFF_ROLES.includes(targetRole)) return false
  if (targetRole === 'proprietor') return callerRole === 'proprietor'
  return true
}

export async function createStaff(formData: FormData) {
  const auth = await authorize(ADMINS)
  if (!auth.ok) return { error: auth.error }

  const firstName = (formData.get('firstName') as string || '').trim()
  const lastName = (formData.get('lastName') as string || '').trim()
  const email = (formData.get('email') as string || '').trim().toLowerCase()
  const phone = formData.get('phone') as string
  const role = formData.get('role') as Role

  if (!firstName || !lastName) return { error: 'First and last name are required.' }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return { error: 'Enter a valid email address.' }
  if (!canAssign(auth.session.role, role)) return { error: 'You cannot create an account with that role.' }

  const supabaseAdmin = createAdminClient()

  // Get all selected subjects and join them
  const subjects = formData.getAll('specialization') as string[]
  const specialization = role === 'teacher' ? subjects.join(', ') : null

  const password = generatePassword()

  // 1. Create Auth User
  const { data: authData, error: authError } = await supabaseAdmin.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
    user_metadata: { first_name: firstName, last_name: lastName },
    app_metadata: TEMP_LOGIN_FLAG
  })

  if (authError) return { error: authError.message }
  if (!authData.user) return { error: 'Failed to create user' }

  // 2. Create/Update Profile
  const { error: profileError } = await supabaseAdmin
    .from('profiles')
    .upsert({
      id: authData.user.id,
      first_name: firstName,
      last_name: lastName,
      email,
      phone_number: phone,
      role: role,
      specialization: specialization
    })

  if (profileError) {
    await supabaseAdmin.auth.admin.deleteUser(authData.user.id)
    return { error: 'Profile error: ' + profileError.message }
  }

  revalidatePath('/staff')
  return {
    success: true,
    message: `${role === 'admin' ? 'Admin' : 'Staff'} account created.`,
    logins: [{ name: `${firstName} ${lastName}`, email, password }] as IssuedLogin[]
  }
}

export async function updateStaff(id: string, formData: FormData) {
  const auth = await authorize(ADMINS)
  if (!auth.ok) return { error: auth.error }

  const supabaseAdmin = createAdminClient()

  const { data: target } = await supabaseAdmin.from('profiles').select('role').eq('id', id).single()
  if (!target || !STAFF_ROLES.includes(target.role as Role)) return { error: 'Staff member not found.' }
  if (!canAssign(auth.session.role, target.role as Role)) return { error: 'You cannot change this account.' }

  const firstName = formData.get('firstName') as string
  const lastName = formData.get('lastName') as string
  const phone = formData.get('phone') as string
  const requestedRole = formData.get('role') as Role

  // Nobody changes their own role (stops accidental lock-out and self-promotion).
  const role = id === auth.session.userId ? (target.role as Role) : requestedRole
  if (!canAssign(auth.session.role, role)) return { error: 'You cannot give an account that role.' }

  // Handle multiple subjects on update too
  const subjects = formData.getAll('specialization') as string[]
  const specialization = role === 'teacher' ? subjects.join(', ') : null

  const { error } = await supabaseAdmin
    .from('profiles')
    .update({
      first_name: firstName,
      last_name: lastName,
      phone_number: phone,
      role: role,
      specialization: specialization
    })
    .eq('id', id)

  if (error) return { error: 'Update failed: ' + error.message }

  revalidatePath('/staff')
  return { success: true, message: 'Staff details updated.' }
}

export async function deleteStaff(id: string) {
  const auth = await authorize(ADMINS)
  if (!auth.ok) return { error: auth.error }

  if (id === auth.session.userId) return { error: 'You cannot delete your own account.' }

  const supabaseAdmin = createAdminClient()

  const { data: target } = await supabaseAdmin.from('profiles').select('role').eq('id', id).single()
  if (!target || !STAFF_ROLES.includes(target.role as Role)) return { error: 'Staff member not found.' }
  if (!canAssign(auth.session.role, target.role as Role)) return { error: 'You cannot remove this account.' }

  const { error } = await supabaseAdmin.auth.admin.deleteUser(id)
  if (error) return { error: error.message }
  revalidatePath('/staff')
  return { success: true, message: 'Staff account removed.' }
}
