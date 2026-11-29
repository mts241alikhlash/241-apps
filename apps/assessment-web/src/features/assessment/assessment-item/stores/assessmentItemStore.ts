import { defineStore } from 'pinia'
import { ref } from 'vue'
import type { AssessmentItem } from '../types'
import type { ClassroomOption } from '../constants/category'
import type { TeachingAssignment } from '@/features/lookup/teaching-assignment/types'
import type { Semester } from '@/features/lookup/semester'

export const useAssessmentItemStore = defineStore('assessmentItem', () => {
  const items = ref<AssessmentItem[]>([])
  const totalItems = ref(0)
  const loading = ref(false)
  const isSaving = ref(false)
  const formError = ref<string | null>(null)

  const allClassrooms = ref<ClassroomOption[]>([])
  const allSubjects = ref<{ id: string; name: string }[]>([])

  const classrooms = ref<ClassroomOption[]>([])
  const subjects = ref<{ id: string; name: string }[]>([])
  const semesters = ref<Semester[]>([])

  const selectedClassroomId = ref<string | null>(null)
  const selectedSubjectId = ref<string | null>(null)
  const selectedSemesterId = ref<string | null>(null)

  const assignments = ref<TeachingAssignment[]>([])

  const teachingAssignment = ref<TeachingAssignment | null>(null)

  return {
    items,
    totalItems,
    loading,
    isSaving,
    formError,
    allClassrooms,
    allSubjects,
    classrooms,
    subjects,
    semesters,
    selectedClassroomId,
    selectedSubjectId,
    selectedSemesterId,
    assignments,
    teachingAssignment,
  }
})
