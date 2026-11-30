'use server'

import { authorize } from '@/utils/supabase/auth'
import { LEADERS } from '@/utils/roles'
import { revalidatePath } from 'next/cache'

const AUDIENCES = ['all', 'student', 'staff']

export async function createNotice(formData: FormData) {
  const auth = await authorize(LEADERS)
  if (!auth.ok) return { error: auth.error }

  const title = formData.get('title') as string
  const content = formData.get('content') as string
  const audience = formData.get('audience') as string

  if (!title?.trim() || !content?.trim()) return { error: 'Title and message are required.' }
  if (!AUDIENCES.includes(audience)) return { error: 'Choose who this notice is for.' }

  const { error } = await auth.supabase
    .from('notices')
    .insert({
      title,
      content,
      audience,
      author_id: auth.session.userId
    })

  if (error) return { error: error.message }

  revalidatePath('/communication')
  revalidatePath('/dashboard') // Update dashboard immediately
  return { success: true, message: 'Notice posted successfully!' }
}

export async function deleteNotice(id: string) {
  const auth = await authorize(LEADERS)
  if (!auth.ok) return { error: auth.error }

  const { error } = await auth.supabase.from('notices').delete().eq('id', id)
  if (error) return { error: error.message }

  revalidatePath('/communication')
  revalidatePath('/dashboard')
  return { success: true, message: 'Notice deleted.' }
}
