import { academicYearApi } from '../api/academicYearApi'
import { useAcademicYearStore } from '../stores/academicYearStore'
import { getIndonesianErrorMessage } from '@mts241alikhlash/web-shared/utils/error-handler'
import { PAGINATION } from '@mts241alikhlash/web-shared/constants/pagination'
import { toast } from 'vue-sonner'
import type { AcademicYearSavePayload } from '../types'
import { useReferenceList } from '@mts241alikhlash/platform/reference-data'
import { notifyError } from '@mts241alikhlash/web-shared/utils/notify-error'

export const academicYearService = {
  fetchAcademicYears: async () => {
    const store = useAcademicYearStore()
    store.loading = true
    try {
      const res = await academicYearApi.getAcademicYears({
        limit: PAGINATION.REFERENCE_LIMIT,
      })
      store.academicYears = res.data.data
      store.totalItems = res.data.meta?.total ?? res.data.data.length
    } catch (error: unknown) {
      notifyError(error, 'Gagal memuat data tahun ajaran.')
    } finally {
      store.loading = false
    }
  },

  saveAcademicYear: async (
    id: string | null,
    payload: AcademicYearSavePayload,
    originalIsActive?: boolean,
  ) => {
    const store = useAcademicYearStore()
    store.isSaving = true
    store.formError = null
    try {
      if (id) {
        await academicYearApi.updateAcademicYear(id, {
          name: payload.name,
          startYear: payload.startYear,
        })
        if (
          payload.isActive !== undefined &&
          payload.isActive !== originalIsActive
        ) {
          if (payload.isActive) {
            await academicYearApi.activateAcademicYear(id)
          } else {
            await academicYearApi.deactivateAcademicYear(id)
          }
        }
      } else {
        await academicYearApi.createAcademicYear(payload)
      }
      useReferenceList().invalidate('academicYears')
      return { success: true }
    } catch (error: unknown) {
      store.formError = getIndonesianErrorMessage(
        error,
        'Gagal menyimpan tahun ajaran.',
      )
      return { success: false, error: store.formError }
    } finally {
      store.isSaving = false
    }
  },

  deleteAcademicYear: async (id: string) => {
    try {
      await academicYearApi.deleteAcademicYear(id)
      toast.success('Tahun ajaran berhasil dihapus.')
      useReferenceList().invalidate('academicYears')
      return { success: true }
    } catch (error: unknown) {
      const msg = getIndonesianErrorMessage(
        error,
        'Gagal menghapus tahun ajaran.',
      )
      toast.error(msg)
      return { success: false, error: msg }
    }
  },

  activateAcademicYear: async (id: string) => {
    try {
      await academicYearApi.activateAcademicYear(id)
      toast.success('Tahun ajaran berhasil diaktifkan.')
      useReferenceList().invalidate('academicYears')
      return { success: true }
    } catch (error: unknown) {
      const msg = getIndonesianErrorMessage(
        error,
        'Gagal mengaktifkan tahun ajaran.',
      )
      toast.error(msg)
      return { success: false, error: msg }
    }
  },

  deactivateAcademicYear: async (id: string) => {
    try {
      await academicYearApi.deactivateAcademicYear(id)
      toast.success('Tahun ajaran berhasil dinonaktifkan.')
      useReferenceList().invalidate('academicYears')
      return { success: true }
    } catch (error: unknown) {
      const msg = getIndonesianErrorMessage(
        error,
        'Gagal menonaktifkan tahun ajaran.',
      )
      toast.error(msg)
      return { success: false, error: msg }
    }
  },
}
