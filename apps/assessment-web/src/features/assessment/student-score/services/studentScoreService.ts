import { studentScoreApi } from '../api/studentScoreApi'
import { useStudentScoreStore } from '../stores/studentScoreStore'
import type { StudentScoreRosterItem } from '../types'
import {
  isAdjusted,
  keepsAdjustment,
} from '../components/studentScoreInputColumns'
import { getIndonesianErrorMessage } from '@mts241alikhlash/web-shared/utils/error-handler'
import { useRoleGuard } from '@mts241alikhlash/platform/auth'
import { toast } from 'vue-sonner'
import { notifyError } from '@mts241alikhlash/web-shared/utils/notify-error'

export const studentScoreService = {
  fetchRoster: async (assessmentItemId: string) => {
    const store = useStudentScoreStore()
    store.loading = true
    try {
      const res = await studentScoreApi.getRoster(assessmentItemId)
      const item = res.data?.data.assessmentItem ?? null
      const isExamItem = item?.type === 'MIDTERM' || item?.type === 'FINAL'
      store.assessmentItem = item
      store.roster = (res.data?.data.items ?? []).map((row) => ({
        ...row,
        hadAdjustment: isAdjusted(row),
        preservesOriginalScore:
          isExamItem && row.score !== null && row.score !== undefined,
      }))
    } catch (error: unknown) {
      notifyError(error, 'Gagal memuat data penilaian.')
    } finally {
      store.loading = false
    }
  },

  saveRoster: async (
    assessmentItemId: string,
    rows: StudentScoreRosterItem[],
  ) => {
    const store = useStudentScoreStore()
    store.isSaving = true
    store.formError = null
    try {
      const records = rows
        .filter(
          (row) =>
            (row.score !== null && row.score !== undefined) ||
            keepsAdjustment(row) ||
            (row.note?.trim().length ?? 0) > 0,
        )
        .map((row) => ({
          enrollmentId: row.enrollmentId,
          ...(keepsAdjustment(row)
            ? { adjustedScore: row.adjustedScore ?? null }
            : { score: row.score ?? undefined }),
          note: row.note?.trim()
            ? row.note.trim()
            : row.scoreId
              ? ''
              : undefined,
        }))

      if (records.length === 0) {
        return { success: false, empty: true }
      }

      const { can } = useRoleGuard()
      if (can('student-scores.manage')) {
        await studentScoreApi.bulkUpsertScores({ assessmentItemId, records })
      } else {
        await studentScoreApi.bulkUpsertAssignedScores({
          assessmentItemId,
          records,
        })
      }
      await studentScoreService.fetchRoster(assessmentItemId)
      return { success: true }
    } catch (error: unknown) {
      store.formError = getIndonesianErrorMessage(
        error,
        'Gagal menyimpan nilai siswa.',
      )
      toast.error(store.formError)
      return { success: false, error: store.formError }
    } finally {
      store.isSaving = false
    }
  },
}
