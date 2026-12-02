import { defineStore } from 'pinia'
import { ref } from 'vue'
import type { Grade, GradeQueryParams } from '../types'
import { PAGINATION } from '@mts241alikhlash/web-shared/constants/pagination'

export const useGradeStore = defineStore('grade', () => {
  const items = ref<Grade[]>([])
  const totalItems = ref(0)
  const loading = ref(false)
  const isSaving = ref(false)
  const formError = ref<string | null>(null)
  const currentFilters = ref<GradeQueryParams>({
    page: 1,
    limit: PAGINATION.REFERENCE_LIMIT,
    search: '',
  })

  return {
    items,
    totalItems,
    loading,
    isSaving,
    formError,
    currentFilters,
  }
})
