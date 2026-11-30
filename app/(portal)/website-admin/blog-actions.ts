'use server'

import { authorize } from '@/utils/supabase/auth'
import { ADMINS } from '@/utils/roles'
import { checkImage } from '@/utils/uploads'
import { revalidatePath } from 'next/cache'

// --- CREATE ---
export async function createPost(formData: FormData) {
  const auth = await authorize(ADMINS)
  if (!auth.ok) return { error: auth.error }
  const { supabase } = auth

  try {
    const title = formData.get('title') as string
    const content = formData.get('content') as string
    const excerpt = formData.get('excerpt') as string
    const imageFile = formData.get('image') as File | null

    if (!title || !content) {
      return { error: 'Title and Content are required.' }
    }

    const slug = title.toLowerCase().replace(/ /g, '-').replace(/[^\w-]+/g, '') + '-' + Date.now()
    let imageUrl = null

    // 1. Upload Image (If exists)
    if (imageFile && imageFile.size > 0) {
      const imageError = checkImage(imageFile)
      if (imageError) return { error: imageError }

      const filename = `blog/${Date.now()}-${imageFile.name.replace(/[^a-zA-Z0-9.-]/g, '')}`

      const { data, error: uploadError } = await supabase.storage
        .from('documents')
        .upload(filename, imageFile)

      if (uploadError) return { error: 'Upload failed: ' + uploadError.message }

      // Get Public URL
      const { data: publicUrlData } = supabase.storage.from('documents').getPublicUrl(data.path)
      imageUrl = publicUrlData.publicUrl
    }

    // 2. Insert Record
    const { error: dbError } = await supabase
      .from('posts')
      .insert({
        title,
        slug,
        content,
        excerpt,
        image_url: imageUrl,
        published: true
      })

    if (dbError) return { error: 'Database error: ' + dbError.message }

    revalidatePath('/blog')
    revalidatePath('/website-admin')
    return { success: true, message: 'Post published successfully!' }

  } catch (err: any) {
    return { error: 'Server error: ' + (err.message || 'Unknown') }
  }
}

// --- UPDATE (New!) ---
export async function updatePost(id: string, formData: FormData) {
  const auth = await authorize(ADMINS)
  if (!auth.ok) return { error: auth.error }
  const { supabase } = auth

  try {
    const title = formData.get('title') as string
    const content = formData.get('content') as string
    const excerpt = formData.get('excerpt') as string
    const imageFile = formData.get('image') as File | null

    // (The posts table has no updated_at column, so it is not set here.)
    const updates: any = { title, content, excerpt }

    // Only upload if a NEW file is provided
    if (imageFile && imageFile.size > 0) {
      const imageError = checkImage(imageFile)
      if (imageError) return { error: imageError }

      const filename = `blog/${Date.now()}-${imageFile.name.replace(/[^a-zA-Z0-9.-]/g, '')}`
      const { data, error: uploadError } = await supabase.storage
        .from('documents')
        .upload(filename, imageFile)

      if (uploadError) return { error: 'Upload failed: ' + uploadError.message }

      const { data: publicUrlData } = supabase.storage.from('documents').getPublicUrl(data.path)
      updates.image_url = publicUrlData.publicUrl
    }

    const { error } = await supabase
      .from('posts')
      .update(updates)
      .eq('id', id)

    if (error) return { error: error.message }

    revalidatePath('/blog')
    revalidatePath('/website-admin')
    return { success: true, message: 'Post updated successfully!' }

  } catch (err: any) {
    return { error: 'Server error: ' + (err.message || 'Unknown') }
  }
}

// --- DELETE ---
export async function deletePost(id: string) {
  const auth = await authorize(ADMINS)
  if (!auth.ok) return { error: auth.error }

  const { error } = await auth.supabase.from('posts').delete().eq('id', id)

  if (error) return { error: error.message }

  revalidatePath('/blog')
  revalidatePath('/website-admin')
  return { success: true, message: 'Post deleted.' }
}
