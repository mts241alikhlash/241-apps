import { computed, ref, watch } from 'vue'
import { PAGINATION } from '@mts241alikhlash/web-shared/constants/pagination'
import { semesterApi } from '@/features/lookup/semester'
import type { Semester } from '@/features/lookup/semester'
import {
  buildGradeFilterOptions,
  filterClassroomsByGrade,
} from '@/features/lookup/classroom'
import {
  EVERY_CLASSROOM,
  EVERY_GRADE,
} from '@/features/lookup/teaching-assignment'
import { homeroomApi, type HomeroomClassroomOption } from '../api/homeroomApi'

export type HomeroomClassroom = HomeroomClassroomOption & {
  grade: { level: number; name: string } | null
}

type ClassroomLoader = (
  semesterId: string,
) => Promise<{ data?: { data?: HomeroomClassroomOption[] } }>

export function useHomeroomClassroom(
  fetchClassrooms: ClassroomLoader = homeroomApi.getClassrooms,
) {
  const semesters = ref<Semester[]>([])
  const classrooms = ref<HomeroomClassroom[]>([])
  const selectedSemesterId = ref('')
  const selectedGradeId = ref(EVERY_GRADE)
  const selectedClassroomId = ref(
    new URLSearchParams(window.location.search).get('classroomId') ??
      EVERY_CLASSROOM,
  )

  const gradeOptions = computed(() =>
    buildGradeFilterOptions(
      classrooms.value,
      new Set(classrooms.value.map((c) => c.id)),
    ),
  )

  const classroomOptions = computed(() =>
    filterClassroomsByGrade(
      classrooms.value,
      selectedGradeId.value,
      EVERY_GRADE,
    ),
  )

  const targetClassrooms = computed(() =>
    selectedClassroomId.value === EVERY_CLASSROOM
      ? classroomOptions.value
      : classroomOptions.value.filter(
          (c) => c.id === selectedClassroomId.value,
        ),
  )

  const singleClassroomId = computed(() =>
    targetClassrooms.value.length === 1
      ? (targetClassrooms.value[0]?.id ?? '')
      : '',
  )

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
    const res = await fetchClassrooms(semesterId)
    classrooms.value = (res.data?.data ?? []).map((c) => ({
      ...c,
      grade:
        c.gradeName === null
          ? null
          : { level: c.gradeLevel ?? 0, name: c.gradeName },
    }))
  }

  watch(classroomOptions, (options) => {
    if (
      classrooms.value.length > 0 &&
      selectedClassroomId.value !== EVERY_CLASSROOM &&
      !options.some((c) => c.id === selectedClassroomId.value)
    ) {
      selectedClassroomId.value = EVERY_CLASSROOM
    }
  })

  watch(selectedSemesterId, (next) => void loadClassrooms(next))

  return {
    semesters,
    gradeOptions,
    classroomOptions,
    targetClassrooms,
    singleClassroomId,
    selectedSemesterId,
    selectedGradeId,
    selectedClassroomId,
    loadSemesters,
  }
}
