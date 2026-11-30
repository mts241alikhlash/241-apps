import { attendanceApi } from '../api/attendanceApi'
import { useAttendanceStore } from '../stores/attendanceStore'
import { getIndonesianErrorMessage } from '@mts241alikhlash/web-shared/utils/error-handler'
import { PAGINATION } from '@mts241alikhlash/web-shared/constants/pagination'
import { toast } from 'vue-sonner'
import { useReferenceList } from '@mts241alikhlash/platform/reference-data'
import { classroomApi } from '@/features/lookup/classroom'
import { semesterApi } from '@/features/lookup/semester'
import { studentEnrollmentApi } from '@/features/lookup/classroom'
import type { StudentEnrollment } from '@/features/lookup/classroom'
import type {
  AttendanceInputRow,
  AttendanceTrendPoint,
  BulkUpsertAttendancePayload,
} from '../types'
import { notifyError } from '@mts241alikhlash/web-shared/utils/notify-error'

function recapTargets(store: ReturnType<typeof useAttendanceStore>) {
  return store.selectedClassroomId
    ? [store.selectedClassroomId]
    : store.recapClassroomIds
}

export function mergeTrend(
  series: AttendanceTrendPoint[][],
): AttendanceTrendPoint[] {
  if (series.length === 1) return series[0] ?? []
  const byMonth = new Map<string, AttendanceTrendPoint>()
  for (const point of series.flat()) {
    const key = `${point.year}-${point.month}`
    const sum = byMonth.get(key)
    if (!sum) {
      byMonth.set(key, { ...point })
      continue
    }
    sum.PRESENT += point.PRESENT
    sum.SICK += point.SICK
    sum.EXCUSED += point.EXCUSED
    sum.ABSENT += point.ABSENT
    sum.LATE += point.LATE
    sum.total += point.total
  }
  return [...byMonth.values()]
    .map((point) => ({
      ...point,
      percentage:
        point.total === 0
          ? 0
          : Math.round(((point.PRESENT + point.LATE) / point.total) * 1000) /
            10,
    }))
    .sort((a, b) => a.year - b.year || a.month - b.month)
}

export const attendanceService = {
  fetchFilterOptions: async () => {
    const store = useAttendanceStore()
    try {
      const [classrooms, semesters] = await Promise.all([
        useReferenceList().read('classrooms', async () => {
          const res = await classroomApi.getClassrooms({
            limit: PAGINATION.REFERENCE_LIMIT,
          })
          return res.data?.data ?? []
        }),
        useReferenceList().read('semesters', async () => {
          const res = await semesterApi.getSemesters({
            limit: PAGINATION.REFERENCE_LIMIT,
          })
          return res.data?.data ?? []
        }),
      ])
      store.classrooms = classrooms
      store.semesters = semesters
    } catch (error: unknown) {
      notifyError(error, 'Gagal memuat data referensi.')
    }
  },

  loadAttendanceInput: async () => {
    const store = useAttendanceStore()
    if (
      !store.selectedClassroomId ||
      !store.selectedSemesterId ||
      !store.selectedDate
    ) {
      store.inputRows = []
      return
    }

    store.loading = true
    try {
      const enrollmentRes = await studentEnrollmentApi.getEnrollments({
        classroomId: store.selectedClassroomId,
        semesterId: store.selectedSemesterId,
        limit: PAGINATION.CHILD_ENTITY_LIMIT,
      })
      const enrollments: StudentEnrollment[] = enrollmentRes.data?.data ?? []

      const attendanceRes = await attendanceApi.getAttendances({
        classroomId: store.selectedClassroomId,
        date: store.selectedDate,
        limit: PAGINATION.CHILD_ENTITY_LIMIT,
      })
      const existingAttendances = attendanceRes.data?.data ?? []

      const attendanceMap = new Map(
        existingAttendances.map((a) => [a.enrollmentId, a]),
      )

      const gate = await attendanceService.loadGateSuggestions()
      const suggestionMap = new Map(
        gate.suggestions.map((s) => [s.enrollmentId, s]),
      )
      const unscanned = new Set(gate.unscannedEnrollmentIds)

      store.inputRows = enrollments.map((enrollment): AttendanceInputRow => {
        const existing = attendanceMap.get(enrollment.id)
        const suggestion = suggestionMap.get(enrollment.id)

        const status =
          existing?.status ??
          (suggestion?.suggestedStatus === 'LATE' ? 'LATE' : 'PRESENT')

        return {
          enrollmentId: enrollment.id,
          studentName: enrollment.student?.user?.profile?.name ?? '-',
          nis: enrollment.student?.nis ?? '-',
          status,
          note: existing?.note ?? '',
          existingId: existing?.id,
          fromGate: !existing && Boolean(suggestion),
          gateCheckInAt: suggestion?.checkInAt ?? null,
          needsDecision: !existing && unscanned.has(enrollment.id),
        }
      })
    } catch (error: unknown) {
      notifyError(error, 'Gagal memuat data kehadiran.')
    } finally {
      store.loading = false
    }
  },

  loadGateSuggestions: async () => {
    const store = useAttendanceStore()
    try {
      const res = await attendanceApi.getGateSuggestions({
        classroomId: store.selectedClassroomId,
        semesterId: store.selectedSemesterId,
        date: store.selectedDate,
      })
      const data = res.data?.data
      store.gateAvailable = data?.available ?? false
      return {
        suggestions: data?.suggestions ?? [],
        unscannedEnrollmentIds: data?.unscannedEnrollmentIds ?? [],
      }
    } catch {
      store.gateAvailable = false
      return { suggestions: [], unscannedEnrollmentIds: [] }
    }
  },

  bulkSaveAttendance: async () => {
    const store = useAttendanceStore()
    if (store.inputRows.length === 0) return { success: false }

    store.isSaving = true
    store.formError = null
    try {
      const payload: BulkUpsertAttendancePayload = {
        date: store.selectedDate,
        records: store.inputRows.map((row) => ({
          enrollmentId: row.enrollmentId,
          status: row.status,
          ...(row.note ? { note: row.note } : {}),
        })),
      }

      await attendanceApi.bulkUpsertAttendances(payload)
      toast.success('Kehadiran berhasil disimpan')

      await attendanceService.loadAttendanceInput()
      return { success: true }
    } catch (error: unknown) {
      store.formError = getIndonesianErrorMessage(
        error,
        'Gagal menyimpan kehadiran.',
      )
      return { success: false, error: store.formError }
    } finally {
      store.isSaving = false
    }
  },

  fetchRecap: async () => {
    const store = useAttendanceStore()
    const classroomIds = recapTargets(store)
    if (classroomIds.length === 0 || !store.selectedSemesterId) {
      store.recapItems = []
      return
    }

    store.recapLoading = true
    try {
      const results = await Promise.all(
        classroomIds.map((classroomId) =>
          attendanceApi.getRecap({
            classroomId,
            semesterId: store.selectedSemesterId,
            month: store.selectedMonth,
            year: store.selectedYear,
          }),
        ),
      )
      store.recapItems = results.flatMap((res) => res.data?.data ?? [])
    } catch (error: unknown) {
      notifyError(error, 'Gagal memuat rekapitulasi kehadiran.')
    } finally {
      store.recapLoading = false
    }
  },

  fetchTrend: async () => {
    const store = useAttendanceStore()
    const classroomIds = recapTargets(store)
    if (classroomIds.length === 0 || !store.selectedSemesterId) {
      store.trendData = []
      return
    }

    store.trendLoading = true
    try {
      const results = await Promise.all(
        classroomIds.map((classroomId) =>
          attendanceApi.getMonthlyTrend({
            classroomId,
            semesterId: store.selectedSemesterId,
          }),
        ),
      )
      store.trendData = mergeTrend(results.map((res) => res.data?.data ?? []))
    } catch (error: unknown) {
      notifyError(error, 'Gagal memuat tren kehadiran.')
    } finally {
      store.trendLoading = false
    }
  },

  fetchRecapAndTrend: async () => {
    await Promise.all([
      attendanceService.fetchRecap(),
      attendanceService.fetchTrend(),
    ])
  },
}
