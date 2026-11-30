'use server'

import { createAdminClient } from '@/utils/supabase/admin'
import { checkImage } from '@/utils/uploads'
import { redirect } from 'next/navigation'

const clean = (v: FormDataEntryValue | null, max = 200) => String(v ?? '').trim().slice(0, max)

// Public form: anyone can apply, but nobody can read applications back.
// Passport photos go to a private bucket and only the file path is stored.
export async function submitApplication(formData: FormData) {
  const firstName = clean(formData.get('firstName'), 80)
  const lastName = clean(formData.get('lastName'), 80)
  const email = clean(formData.get('email'), 120).toLowerCase()
  const phone = clean(formData.get('phone'), 30)
  const gender = clean(formData.get('gender'), 10)
  const dob = clean(formData.get('dob'), 10)
  const classId = clean(formData.get('classId'), 64)
  const address = clean(formData.get('address'), 300)

  if (!firstName || !lastName) return { error: 'Please enter the applicant\'s full name.' }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return { error: 'Please enter a valid email address.' }
  if (!['Male', 'Female'].includes(gender)) return { error: 'Please choose a gender.' }
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dob)) return { error: 'Please enter a valid date of birth.' }
  if (!classId) return { error: 'Please choose a class.' }

  const supabaseAdmin = createAdminClient()

  // The class must exist (stops junk ids)
  const { data: cls } = await supabaseAdmin.from('classes').select('id').eq('id', classId).maybeSingle()
  if (!cls) return { error: 'Please choose a valid class.' }

  // Passport photo -> private bucket
  const passportFile = formData.get('passport') as File | null
  let passportPath: string | null = null

  if (passportFile && passportFile.size > 0) {
    const imageError = checkImage(passportFile)
    if (imageError) return { error: imageError }

    const ext = (passportFile.type.split('/')[1] || 'jpg').replace('jpeg', 'jpg')
    const path = `applicants/${crypto.randomUUID()}.${ext}`

    const { error: uploadError } = await supabaseAdmin
      .storage
      .from('applicant-passports')
      .upload(path, passportFile, { contentType: passportFile.type })

    if (uploadError) return { error: 'Image upload failed. Please try again.' }
    passportPath = path
  }

  const { error: dbError } = await supabaseAdmin
    .from('admissions')
    .insert({
      first_name: firstName,
      last_name: lastName,
      email,
      phone,
      gender,
      dob,
      class_id: classId,
      address,
      passport_url: passportPath, // a storage path; the admissions page signs it when viewed
      status: 'pending'
    })

  if (dbError) {
    if (passportPath) await supabaseAdmin.storage.from('applicant-passports').remove([passportPath])
    return { error: 'We could not submit your application. Please try again.' }
  }

  redirect('/admissions/success')
}
