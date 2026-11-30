'use server'

import { authorize } from '@/utils/supabase/auth'
import { ADMINS } from '@/utils/roles'
import { checkImage } from '@/utils/uploads'
import { revalidatePath } from 'next/cache'

// 🖼️ GALLERY ACTIONS
export async function uploadImage(formData: FormData) {
  const auth = await authorize(ADMINS)
  if (!auth.ok) return { error: auth.error }
  const { supabase } = auth

  const file = formData.get('file') as File
  const caption = formData.get('caption') as string
  const category = formData.get('category') as string

  if (!file || file.size === 0) return { error: 'No file uploaded' }
  const imageError = checkImage(file)
  if (imageError) return { error: imageError }

  // 1. Upload to Supabase Storage
  const filename = `gallery/${Date.now()}-${file.name.replace(/[^a-zA-Z0-9.-]/g, '_')}`
  const { data, error: uploadError } = await supabase
    .storage
    .from('documents') // Reusing the documents bucket
    .upload(filename, file)

  if (uploadError) return { error: 'Upload failed: ' + uploadError.message }

  // 2. Get Public URL
  const { data: { publicUrl } } = supabase.storage.from('documents').getPublicUrl(data.path)

  // 3. Save to DB
  const { error: dbError } = await supabase
    .from('gallery')
    .insert({ image_url: publicUrl, caption, category })

  if (dbError) return { error: dbError.message }

  revalidatePath('/website-admin')
  revalidatePath('/gallery') // Update public site
  return { success: true, message: 'Image uploaded successfully' }
}

export async function deleteImage(id: string) {
  const auth = await authorize(ADMINS)
  if (!auth.ok) return { error: auth.error }

  await auth.supabase.from('gallery').delete().eq('id', id)
  revalidatePath('/website-admin')
  revalidatePath('/gallery')
}

// 📅 EVENT ACTIONS
export async function createEvent(formData: FormData) {
  const auth = await authorize(ADMINS)
  if (!auth.ok) return { error: auth.error }

  const title = formData.get('title') as string
  const date = formData.get('date') as string
  const location = formData.get('location') as string
  const description = formData.get('description') as string

  const { error } = await auth.supabase
    .from('events')
    .insert({ title, date, location, description })

  if (error) return { error: error.message }

  revalidatePath('/website-admin')
  revalidatePath('/') // Update homepage
  return { success: true, message: 'Event created' }
}

export async function deleteEvent(id: string) {
  const auth = await authorize(ADMINS)
  if (!auth.ok) return { error: auth.error }

  await auth.supabase.from('events').delete().eq('id', id)
  revalidatePath('/website-admin')
}
