import { defineStore } from 'pinia'
import { ref } from 'vue'
import type { RaporData, RaporSummary } from '../types'

export const useRaporStore = defineStore('rapor', () => {
  const rapors = ref<RaporData[]>([])
  const totalItems = ref(0)
  const summary = ref<RaporSummary | null>(null)
  const currentPage = ref(1)
  const pageSize = ref(10)
  const loading = ref(false)
  const isSaving = ref(false)
  const isPublishing = ref(false)
  const formError = ref<string | null>(null)

  const selectedClassroomId = ref<string | null>(null)
  const selectedClassroomIds = ref<string[] | null>(null)
  const selectedSemesterId = ref<string | null>(null)

  return {
    rapors,
    totalItems,
    summary,
    currentPage,
    pageSize,
    loading,
    isSaving,
    isPublishing,
    formError,
    selectedClassroomId,
    selectedClassroomIds,
    selectedSemesterId,
  }
})
