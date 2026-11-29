import { computed, ref, watch } from 'vue'
import { semesterApi } from '@/features/lookup/semester'
import type { Semester } from '@/features/lookup/semester'
import { PAGINATION } from '@mts241alikhlash/web-shared/constants/pagination'
import { homeroomApi, type HomeroomClassroomOption } from '../api/homeroomApi'

export function useHomeroomClassroom() {
  const semesters = ref<Semester[]>([])
  const classrooms = ref<HomeroomClassroomOption[]>([])
  const selectedSemesterId = ref('')
  const selectedClassroomId = ref(
    new URLSearchParams(window.location.search).get('classroomId') ?? '',
  )
  const loading = ref(false)

  const semesterModel = computed({
    get: () => selectedSemesterId.value,
    set: (value: string) => {
      selectedSemesterId.value = value
    },
  })

  const classroomModel = computed({
    get: () => selectedClassroomId.value,
    set: (value: string) => {
      selectedClassroomId.value = value
    },
  })

  async function loadSemesters() {
    const res = await semesterApi.getSemesters({
      limit: PAGINATION.REFERENCE_LIMIT,
    })
    semesters.value = res.data?.data ?? []
    const active = semesters.value.find((s) => s.isActive) ?? semesters.value[0]
    if (active && !selectedSemesterId.value) {
      selectedSemesterId.value = active.id
    }
  }

  async function loadClassrooms(semesterId: string) {
    if (!semesterId) {
      classrooms.value = []
      return
    }
    loading.value = true
    try {
      const res = await homeroomApi.getClassrooms(semesterId)
      classrooms.value = res.data?.data ?? []
      if (
        selectedClassroomId.value &&
        !classrooms.value.some((c) => c.id === selectedClassroomId.value)
      ) {
        selectedClassroomId.value = ''
      }
      if (!selectedClassroomId.value && classrooms.value.length === 1) {
        selectedClassroomId.value = classrooms.value[0]?.id ?? ''
      }
    } finally {
      loading.value = false
    }
  }

  watch(selectedSemesterId, (next) => void loadClassrooms(next))

  return {
    semesters,
    classrooms,
    selectedSemesterId,
    selectedClassroomId,
    semesterModel,
    classroomModel,
    loading,
    loadSemesters,
  }
}
