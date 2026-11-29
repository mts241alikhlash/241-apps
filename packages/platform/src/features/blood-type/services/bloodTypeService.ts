import { toast } from 'vue-sonner'
import { bloodTypeApi } from '../api/bloodTypeApi'
import type {
  BloodType,
  BloodTypeCreatePayload,
  BloodTypeUpdatePayload,
} from '../types'
import { notifyIfOutage } from '@mts241alikhlash/web-shared/utils/notify-outage'
import { notifyError } from '@mts241alikhlash/web-shared/utils/notify-error'

export const bloodTypeService = {
  getBloodTypes: async (): Promise<BloodType[]> => {
    try {
      const res = await bloodTypeApi.getBloodTypes({ limit: 100 })
      return res.data.data
    } catch (err) {
      notifyIfOutage(err)
      return []
    }
  },

  createBloodType: async (payload: BloodTypeCreatePayload) => {
    try {
      await bloodTypeApi.createBloodType(payload)
      toast.success('Golongan Darah berhasil ditambahkan')
      return true
    } catch (error: unknown) {
      notifyError(error, 'Gagal menambahkan golongan darah')
      return false
    }
  },

  updateBloodType: async (id: string, payload: BloodTypeUpdatePayload) => {
    try {
      await bloodTypeApi.updateBloodType(id, payload)
      toast.success('Golongan Darah berhasil diperbarui')
      return true
    } catch (error: unknown) {
      notifyError(error, 'Gagal memperbarui golongan darah')
      return false
    }
  },

  deleteBloodType: async (
    id: string,
    callbacks?: {
      closeAlert: () => void
      setLoading: (state: boolean) => void
    },
  ) => {
    if (callbacks) callbacks.setLoading(true)
    try {
      await bloodTypeApi.deleteBloodType(id)
      toast.success('Berhasil menghapus golongan darah')
      if (callbacks) callbacks.closeAlert()
      return true
    } catch (error: unknown) {
      notifyError(error, 'Gagal menghapus golongan darah')
      return false
    } finally {
      if (callbacks) callbacks.setLoading(false)
    }
  },
}
