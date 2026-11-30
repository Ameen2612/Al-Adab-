'use server'

import { authorize } from '@/utils/supabase/auth'
import { revalidatePath } from 'next/cache'

const TERMS = ['1st Term', '2nd Term', '3rd Term']

export async function saveResults(formData: FormData) {
  // Administrators can enter any result. A teacher can only enter results for
  // subjects assigned to them (the database enforces the same rule).
  const auth = await authorize(['admin', 'proprietor', 'teacher'])
  if (!auth.ok) return { error: auth.error }
  const { supabase, session } = auth

  // 1. Get Context Data
  const classId = formData.get('classId') as string
  const subjectId = formData.get('subjectId') as string
  const term = formData.get('term') as string

  if (!classId || !subjectId) return { error: 'Choose a class and subject first.' }
  if (!TERMS.includes(term)) return { error: 'Invalid term.' }

  if (session.role === 'teacher') {
    const { data: subject } = await supabase
      .from('subjects')
      .select('id')
      .eq('id', subjectId)
      .eq('teacher_id', session.userId)
      .maybeSingle()
    if (!subject) return { error: 'You can only enter results for subjects assigned to you.' }
  }

  // 2. Get Current Session
  const { data: academicSession } = await supabase
    .from('academic_sessions')
    .select('id')
    .eq('is_current', true)
    .single()

  if (!academicSession) return { error: 'No active session.' }

  // Only students who really are in this class can receive scores
  const { data: classStudents } = await supabase
    .from('students')
    .select('id')
    .eq('current_class_id', classId)
  const allowedIds = new Set((classStudents || []).map((s: any) => s.id))

  // 3. Parse the Form Data (It's a bit tricky because it's a list)
  // We expect inputs named like: "student_<ID>_ca" and "student_<ID>_exam"
  const rawData = Object.fromEntries(formData.entries())
  const updates: any[] = []

  // Loop through keys to find student IDs
  Object.keys(rawData).forEach((key) => {
    if (key.startsWith('student_') && key.endsWith('_ca')) {
      const studentId = key.split('_')[1] // Extract ID
      if (!allowedIds.has(studentId)) return

      const ca = Number(formData.get(`student_${studentId}_ca`) || 0)
      const exam = Number(formData.get(`student_${studentId}_exam`) || 0)

      // Basic Validation
      if (!Number.isFinite(ca) || !Number.isFinite(exam)) return
      if (ca < 0 || ca > 40) return // CA must be 0-40
      if (exam < 0 || exam > 60) return // Exam must be 0-60

      updates.push({
        student_id: studentId,
        subject_id: subjectId,
        class_id: classId,
        session_id: academicSession.id,
        term: term,
        ca_score: ca,
        exam_score: exam,
        // total_score is auto-calculated by DB (Generated Column)
        // grade can be calculated here or in DB. Let's let DB handle total.
      })
    }
  })

  if (updates.length === 0) return { success: true, message: 'No changes detected.' }

  // 4. Bulk Upsert to Database
  const { error } = await supabase
    .from('results')
    .upsert(updates, {
      onConflict: 'student_id, subject_id, class_id, session_id, term'
    })

  if (error) {
    console.error(error)
    return { error: error.message }
  }

  revalidatePath('/results/upload')
  return { success: true, message: `Saved ${updates.length} results successfully!` }
}
