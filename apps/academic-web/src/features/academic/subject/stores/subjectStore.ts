import { defineStore } from 'pinia'
import { ref } from 'vue'
import type { Subject, SubjectQueryParams } from '../types'
import { PAGINATION } from '@mts241alikhlash/web-shared/constants/pagination'

export const useSubjectStore = defineStore('subject', () => {
  const subjects = ref<Subject[]>([])
  const totalSubjects = ref(0)
  const loading = ref(false)
  const isSaving = ref(false)
  const formError = ref<string | null>(null)
  const currentFilters = ref<SubjectQueryParams>({
    page: 1,
    limit: PAGINATION.REFERENCE_LIMIT,
    search: '',
  })

  return {
    subjects,
    totalSubjects,
    loading,
    isSaving,
    formError,
    currentFilters,
  }
})
