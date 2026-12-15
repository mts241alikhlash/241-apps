import { computed, type Ref } from 'vue'
import { useMutation, useQuery, useQueryClient } from '@tanstack/vue-query'
import { useRoleGuard } from '@mts241alikhlash/platform/auth'
import { notifyError } from '@mts241alikhlash/web-shared/utils/notify-error'
import { toast } from 'vue-sonner'
import { useScopedClassrooms } from '@/features/lookup/classroom'
import { EVERY_CLASSROOM } from '@/features/lookup/teaching-assignment'
import { finalScoreApi } from '../../final-score/api/finalScoreApi'
import { finalScoreKeys } from '../../final-score/queryKeys'
import { raporFormatApi } from '../../rapor-format/api/raporFormatApi'
import { homeroomApi } from '../api/homeroomApi'
import { homeroomKeys } from '../queryKeys'
import {
  toHomeroomStudentInput,
  type HomeroomStudent,
  type HomeroomStudentRow,
  type StudentBiodata,
  type StudentScoreSummary,
  type StudentSubjectScore,
} from '../types'

export function useHomeroomData(
  studentId: Ref<string | null>,
  options?: {
    includeScores?: boolean
    includeIdentity?: boolean
    mineOnly?: boolean
  },
) {
  const includeScores = options?.includeScores ?? true
  const includeIdentity = options?.includeIdentity ?? true
  const { can } = useRoleGuard()
  const queryClient = useQueryClient()
  const scope = useScopedClassrooms(
    options?.mineOnly ? 'homeroom-data-mine' : 'homeroom-data',
    async (semesterId) => {
      const res = await homeroomApi.getClassrooms(
        semesterId,
        options?.mineOnly ? { mineOnly: true } : undefined,
      )
      return res.data?.data ?? []
    },
    { autoSelectSingle: true },
  )
  const canReadFinalScores = computed(() => can('student-scores.read'))
  const semesterReady = computed(
    () => !scope.canSemesters.value || scope.selectedSemesterId.value !== '',
  )

  const semesterId = computed(() => scope.selectedSemesterId.value || undefined)
  const classroomId = computed(() =>
    scope.selectedClassroomId.value === EVERY_CLASSROOM
      ? null
      : scope.selectedClassroomId.value,
  )

  const classroomOption = computed(() =>
    scope.classroomOptions.value.find((o) => o.id === classroomId.value),
  )

  const dataQuery = useQuery({
    queryKey: computed(() =>
      homeroomKeys.data(
        classroomId.value ?? '',
        scope.selectedSemesterId.value,
      ),
    ),
    queryFn: async () => {
      const res = await homeroomApi.getData(
        classroomId.value ?? '',
        semesterId.value,
      )
      return res.data.data
    },
    enabled: computed(() => classroomId.value !== null && semesterReady.value),
  })

  const finalQuery = useQuery({
    queryKey: computed(() =>
      finalScoreKeys.classroom(
        classroomId.value ?? '',
        scope.selectedSemesterId.value,
      ),
    ),
    queryFn: async () => {
      const res = await finalScoreApi.getClassroom(
        classroomId.value ?? '',
        semesterId.value,
      )
      return res.data.data
    },
    enabled: computed(
      () =>
        includeScores &&
        classroomId.value !== null &&
        semesterReady.value &&
        canReadFinalScores.value,
    ),
  })

  const leggerQuery = useQuery({
    queryKey: computed(() =>
      homeroomKeys.legger(
        classroomId.value ?? '',
        scope.selectedSemesterId.value,
      ),
    ),
    queryFn: async () => {
      const res = await homeroomApi.getLegger(
        classroomId.value ?? '',
        semesterId.value,
      )
      return res.data.data
    },
    enabled: computed(
      () => includeScores && classroomId.value !== null && semesterReady.value,
    ),
  })

  const identityQuery = useQuery({
    queryKey: computed(() =>
      homeroomKeys.identity(
        classroomId.value ?? '',
        scope.selectedSemesterId.value,
      ),
    ),
    queryFn: async () => {
      const res = await raporFormatApi.getIdentity(
        classroomId.value ?? '',
        semesterId.value,
      )
      return res.data.data
    },
    enabled: computed(
      () =>
        includeIdentity && classroomId.value !== null && semesterReady.value,
    ),
  })

  const rows = computed<HomeroomStudentRow[]>(() =>
    (dataQuery.data.value?.students ?? []).map((student, index) => ({
      ...student,
      no: index + 1,
      classroomId: classroomId.value ?? '',
      classroomCode: classroomOption.value?.code ?? '',
    })),
  )

  const editing = computed(
    () =>
      rows.value.find((row) => row.enrollmentId === studentId.value) ?? null,
  )

  const biodataMap = computed(() => {
    const entries: [string, StudentBiodata][] = []
    for (const student of identityQuery.data.value?.students ?? []) {
      if (student.biodata) entries.push([student.enrollmentId, student.biodata])
    }
    return new Map(entries)
  })

  const subjects = computed(() => finalQuery.data.value?.subjects ?? [])
  const ledgerSubjects = computed(() => leggerQuery.data.value?.subjects ?? [])
  const ledgerStudents = computed(() => leggerQuery.data.value?.students ?? [])

  const studentScores = computed<StudentSubjectScore[]>(() => {
    const finalOf = new Map(subjects.value.map((s) => [s.subjectId, s]))
    const order =
      ledgerSubjects.value.length > 0
        ? ledgerSubjects.value
        : subjects.value.map((s) => ({
            subjectId: s.subjectId,
            name: s.name,
            group: null,
          }))
    return order.map((subject) => {
      const found = finalOf
        .get(subject.subjectId)
        ?.students.find((s) => s.enrollmentId === studentId.value)
      return {
        subjectId: subject.subjectId,
        name: subject.name,
        group: subject.group ?? null,
        score: found?.score ?? null,
        predicate: found?.predicate ?? null,
        isComplete: found?.isComplete ?? null,
      }
    })
  })

  const studentNisn = computed(
    () =>
      subjects.value
        .flatMap((subject) => subject.students)
        .find((s) => s.enrollmentId === studentId.value)?.studentNisn ?? null,
  )

  const studentSummary = computed<StudentScoreSummary>(() => {
    const found = ledgerStudents.value.find(
      (s) => s.enrollmentId === studentId.value,
    )
    return {
      total: found?.total ?? 0,
      average: found?.average ?? null,
      rank: found?.rank ?? null,
    }
  })

  const isEvenSemester = computed(
    () => dataQuery.data.value?.isEvenSemester ?? false,
  )
  const isLocked = computed(() => dataQuery.data.value?.isLocked ?? false)
  const cocurricularActivityCount = computed(
    () => dataQuery.data.value?.cocurricularActivityCount ?? 0,
  )
  const loading = computed(
    () => classroomId.value !== null && dataQuery.isPending.value,
  )

  const saveMutation = useMutation({
    mutationFn: async (student: HomeroomStudent) => {
      const id = classroomId.value
      if (!id) return
      await homeroomApi.saveData(
        id,
        [toHomeroomStudentInput(student)],
        scope.selectedSemesterId.value || undefined,
      )
    },
    onSuccess: async () => {
      toast.success('Data rapor disimpan.')
      await queryClient.invalidateQueries({ queryKey: homeroomKeys.all })
    },
    onError: (err) => notifyError(err, 'Gagal menyimpan data rapor.'),
  })

  return {
    ...scope,
    classroomId,
    rows,
    editing,
    biodataMap,
    studentScores,
    studentNisn,
    studentSummary,
    isEvenSemester,
    isLocked,
    cocurricularActivityCount,
    loading,
    saving: saveMutation.isPending,
    save: (student: HomeroomStudent) => saveMutation.mutateAsync(student),
  }
}
