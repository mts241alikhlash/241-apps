import { raporApi } from '../api/raporApi'
import { useRaporStore } from '../stores/raporStore'
import { getIndonesianErrorMessage } from '@mts241alikhlash/web-shared/utils/error-handler'
import { PAGINATION } from '@mts241alikhlash/web-shared/constants/pagination'
import { toast } from 'vue-sonner'
import type {
  GenerateRaporPayload,
  RaporQueryParams,
  RaporScoreRow,
  UpdateRaporPayload,
} from '../types'
import { studentScoreApi } from '@/features/assessment/student-score'
import type { StudentScoreItem } from '@/features/assessment/student-score/types'
import { notifyError } from '@mts241alikhlash/web-shared/utils/notify-error'
import { useAuthSession } from '@mts241alikhlash/platform/auth'

export const raporService = {
  fetchMine: async () => {
    const store = useRaporStore()
    store.loading = true
    try {
      const res = await raporApi.getMine({
        page: store.currentPage,
        limit: store.pageSize,
      })
      store.rapors = res.data?.data ?? []
      store.totalItems = res.data?.meta?.total ?? 0
      store.summary = res.data?.meta?.summary ?? null
    } catch (error: unknown) {
      store.rapors = []
      store.totalItems = 0
      store.summary = null
      notifyError(error, 'Gagal memuat rapor Anda.')
    } finally {
      store.loading = false
    }
  },

  fetchRapors: async () => {
    const store = useRaporStore()

    if (!store.selectedSemesterId) {
      store.rapors = []
      store.totalItems = 0
      store.summary = null
      return
    }

    store.loading = true
    try {
      const params: RaporQueryParams = {
        page: 1,
        limit: PAGINATION.CHILD_ENTITY_LIMIT,
        semesterId: store.selectedSemesterId,
        ...(store.selectedClassroomId
          ? { classroomId: store.selectedClassroomId }
          : store.selectedClassroomIds
            ? { classroomIds: store.selectedClassroomIds.join(',') }
            : {}),
      }
      if (
        store.selectedClassroomId &&
        useAuthSession().hasPermission('report-cards.create')
      ) {
        await raporApi.bulkGenerateRapor({
          classroomId: store.selectedClassroomId,
          semesterId: store.selectedSemesterId,
        })
      }
      const res = await raporApi.getRapors(params)
      store.rapors = res.data?.data ?? []
      store.totalItems = res.data?.meta?.total ?? 0
      store.summary = res.data?.meta?.summary ?? null
    } catch (error: unknown) {
      notifyError(error, 'Gagal memuat data rapor.')
    } finally {
      store.loading = false
    }
  },

  generateRapor: async (payload: GenerateRaporPayload) => {
    const store = useRaporStore()
    store.isSaving = true
    try {
      const promise = raporApi.generateRapor(payload)
      toast.promise(promise, {
        loading: 'Sedang men-generate rapor...',
        success: 'Rapor berhasil di-generate.',
        error: (err: unknown) =>
          getIndonesianErrorMessage(err, 'Gagal men-generate rapor.'),
      })
      await promise
      await raporService.fetchRapors()
      return { success: true }
    } catch {
      return { success: false }
    } finally {
      store.isSaving = false
    }
  },

  fetchRaporDetail: async (id: string, scope: 'own' | 'any' = 'any') => {
    try {
      const res =
        scope === 'own'
          ? await raporApi.getMyRaporDetail(id)
          : await raporApi.getRaporDetail(id)
      return res.data.data
    } catch (error: unknown) {
      notifyError(error, 'Gagal memuat detail rapor.')
      return null
    }
  },

  updateRapor: async (id: string, payload: UpdateRaporPayload) => {
    const store = useRaporStore()
    store.isSaving = true
    try {
      const promise = raporApi.updateRapor(id, payload)
      toast.promise(promise, {
        loading: 'Menyimpan perubahan rapor...',
        success: 'Rapor berhasil diperbarui.',
        error: (err: unknown) =>
          getIndonesianErrorMessage(err, 'Gagal memperbarui rapor.'),
      })
      await promise
      await raporService.fetchRapors()
      return { success: true }
    } catch {
      return { success: false }
    } finally {
      store.isSaving = false
    }
  },

  publishRapor: async (id: string) => {
    try {
      const promise = raporApi.publishRapor(id)
      toast.promise(promise, {
        loading: 'Mempublish rapor...',
        success: 'Rapor berhasil dipublish.',
        error: (err: unknown) =>
          getIndonesianErrorMessage(err, 'Gagal mempublish rapor.'),
      })
      await promise
      await raporService.fetchRapors()
      return { success: true }
    } catch {
      return { success: false }
    }
  },

  publishClass: async () => {
    const store = useRaporStore()
    const { selectedClassroomId, selectedSemesterId } = store
    if (!selectedClassroomId || !selectedSemesterId) {
      toast.error('Pilih kelas dan semester terlebih dahulu.')
      return { success: false }
    }

    store.isPublishing = true
    try {
      const promise = raporApi.publishClass({
        classroomId: selectedClassroomId,
        semesterId: selectedSemesterId,
      })
      toast.promise(promise, {
        loading: 'Menerbitkan rapor satu kelas...',
        success: (res: Awaited<typeof promise>) => {
          const result = res.data?.data
          const base = `${result?.published ?? 0} rapor diterbitkan.`
          return result?.withoutScores
            ? `${base} ${result.withoutScores} belum punya nilai.`
            : base
        },
        error: (err: unknown) =>
          getIndonesianErrorMessage(err, 'Gagal menerbitkan rapor kelas.'),
      })
      await promise
      await raporService.fetchRapors()
      return { success: true }
    } catch {
      return { success: false }
    } finally {
      store.isPublishing = false
    }
  },

  unpublishClass: async () => {
    const store = useRaporStore()
    const { selectedClassroomId, selectedSemesterId } = store
    if (!selectedClassroomId || !selectedSemesterId) {
      toast.error('Pilih kelas dan semester terlebih dahulu.')
      return { success: false }
    }

    store.isPublishing = true
    try {
      const promise = raporApi.unpublishClass({
        classroomId: selectedClassroomId,
        semesterId: selectedSemesterId,
      })
      toast.promise(promise, {
        loading: 'Membatalkan penerbitan rapor satu kelas...',
        success: (res: Awaited<typeof promise>) =>
          `${res.data?.data?.unpublished ?? 0} rapor dikembalikan ke draf.`,
        error: (err: unknown) =>
          getIndonesianErrorMessage(
            err,
            'Gagal membatalkan penerbitan rapor kelas.',
          ),
      })
      await promise
      await raporService.fetchRapors()
      return { success: true }
    } catch {
      return { success: false }
    } finally {
      store.isPublishing = false
    }
  },

  togglePublish: async (id: string, currentlyPublished: boolean) => {
    try {
      const promise = raporApi.publishRapor(id)
      toast.promise(promise, {
        loading: currentlyPublished
          ? 'Membatalkan penerbitan rapor...'
          : 'Menerbitkan rapor...',
        success: currentlyPublished
          ? 'Penerbitan rapor dibatalkan.'
          : 'Rapor berhasil diterbitkan.',
        error: (err: unknown) =>
          getIndonesianErrorMessage(
            err,
            'Gagal mengubah status penerbitan rapor.',
          ),
      })
      await promise
      await raporService.fetchRapors()
      return { success: true }
    } catch {
      return { success: false }
    }
  },

  fetchScoresForRapor: async (
    enrollmentId: string,
    scope: 'own' | 'any' = 'any',
  ): Promise<RaporScoreRow[]> => {
    try {
      const params = {
        enrollmentId,
        limit: PAGINATION.CHILD_ENTITY_LIMIT,
      }
      const res =
        scope === 'own'
          ? await studentScoreApi.getMyScores(params)
          : await studentScoreApi.getScores(params)
      const rawScores = res.data?.data ?? []
      return rawScores.map((s: StudentScoreItem): RaporScoreRow => ({
        subject: s.assessmentItem?.name ?? '-',
        type: s.assessmentItem?.type ?? '-',
        score: s.score,
        weight: s.assessmentItem?.weight ?? 1,
      }))
    } catch (error: unknown) {
      notifyError(error, 'Gagal memuat data nilai.')
      return []
    }
  },
}
