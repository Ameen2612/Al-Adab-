'use server'

import { authorize } from '@/utils/supabase/auth'
import { revalidatePath } from 'next/cache'

const STATUSES = ['present', 'absent', 'late', 'excused']

export async function saveAttendance(formData: FormData) {
  // Administrators can mark any class. A teacher can only mark a class they
  // are class teacher of (the database enforces the same rule).
  const auth = await authorize(['admin', 'proprietor', 'teacher'])
  if (!auth.ok) return { error: auth.error }
  const { supabase, session } = auth

  const classId = formData.get('classId') as string
  const date = formData.get('date') as string

  if (!classId) return { error: 'Choose a class first.' }
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date || '')) return { error: 'Choose a valid date.' }

  if (session.role === 'teacher') {
    const { data: link } = await supabase
      .from('class_teachers')
      .select('class_id')
      .eq('class_id', classId)
      .eq('teacher_id', session.userId)
      .maybeSingle()
    const { data: own } = await supabase
      .from('classes')
      .select('id')
      .eq('id', classId)
      .eq('class_teacher_id', session.userId)
      .maybeSingle()
    if (!link && !own) return { error: 'You can only mark attendance for your own class.' }
  }

  // Get Current Session (and its term)
  const { data: current } = await supabase
    .from('academic_sessions')
    .select('id, current_term')
    .eq('is_current', true)
    .single()

  if (!current) return { error: 'No active session found.' }
  const term = current.current_term || '1st Term'

  // Only students who really are in this class can be marked
  const { data: classStudents } = await supabase
    .from('students')
    .select('id')
    .eq('current_class_id', classId)
  const allowedIds = new Set((classStudents || []).map((s: any) => s.id))

  // Parse Form Data
  const updates: any[] = []
  const rawData = Object.fromEntries(formData.entries())

  Object.keys(rawData).forEach((key) => {
    if (key.startsWith('status_')) {
      const studentId = key.split('_')[1]
      const status = rawData[key] as string

      if (!allowedIds.has(studentId) || !STATUSES.includes(status)) return

      updates.push({
        student_id: studentId,
        class_id: classId,
        session_id: current.id,
        term: term,
        date: date,
        status: status,
        recorded_by: session.userId
      })
    }
  })

  if (updates.length === 0) return { error: 'No data to save' }

  // Upsert (Insert or Update if exists for that day)
  const { error } = await supabase
    .from('attendance')
    .upsert(updates, { onConflict: 'student_id, date' })

  if (error) return { error: error.message }

  revalidatePath('/attendance')
  return { success: true, message: 'Attendance marked successfully.' }
}
