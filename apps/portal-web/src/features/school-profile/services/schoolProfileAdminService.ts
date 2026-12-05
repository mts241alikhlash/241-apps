import { toast } from 'vue-sonner'
import { getIndonesianErrorMessage } from '@mts241alikhlash/web-shared/utils/error-handler'
import { notifyError } from '@mts241alikhlash/web-shared/utils/notify-error'
import { schoolProfileAdminApi } from '../api/schoolProfileAdminApi'
import type {
  AdminSchoolProfileResponse,
  PortalFileResponse,
  SaveSchoolProfileDraftPayload,
} from '../types'

const ALLOWED_IMAGE_MIME_TYPES = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
])
const MAX_UPLOAD_BYTES = 5 * 1024 * 1024

export type AdminProfileResult =
  { data: AdminSchoolProfileResponse } | { error: string; conflict?: boolean }

export type UploadProfileImageResult =
  { data: PortalFileResponse } | { error: string }

function errorStatus(error: unknown): number | undefined {
  return (error as { response?: { status?: number } })?.response?.status
}

export function validateProfileImageFile(file: File): string | null {
  if (!ALLOWED_IMAGE_MIME_TYPES.has(file.type)) {
    return 'Gambar harus berformat JPG, PNG, atau WebP.'
  }
  if (file.size > MAX_UPLOAD_BYTES) {
    return 'Ukuran gambar maksimal 5 MB.'
  }
  return null
}

export const schoolProfileAdminService = {
  async fetchProfile(): Promise<AdminProfileResult> {
    try {
      const data = await schoolProfileAdminApi.getProfile()
      return { data }
    } catch (error: unknown) {
      return {
        error: getIndonesianErrorMessage(
          error,
          'Gagal memuat pengaturan profil madrasah.',
        ),
      }
    }
  },

  async saveDraft(
    payload: SaveSchoolProfileDraftPayload,
  ): Promise<AdminProfileResult> {
    try {
      const data = await schoolProfileAdminApi.saveDraft(payload)
      toast.success('Draf profil madrasah tersimpan.')
      return { data }
    } catch (error: unknown) {
      const message = getIndonesianErrorMessage(
        error,
        'Gagal menyimpan draf profil madrasah.',
      )
      notifyError(error, 'Gagal menyimpan draf profil madrasah.')
      return { error: message }
    }
  },

  async publish(): Promise<AdminProfileResult> {
    try {
      const data = await schoolProfileAdminApi.publish()
      toast.success('Profil madrasah diterbitkan.')
      return { data }
    } catch (error: unknown) {
      if (errorStatus(error) === 409) {
        const message =
          'Tidak ada draf yang siap diterbitkan atau draf berubah di sesi lain. Muat ulang halaman.'
        toast.error(message)
        return { error: message, conflict: true }
      }
      const message = getIndonesianErrorMessage(
        error,
        'Gagal menerbitkan profil madrasah.',
      )
      notifyError(error, 'Gagal menerbitkan profil madrasah.')
      return { error: message }
    }
  },

  async discard(): Promise<AdminProfileResult> {
    try {
      const data = await schoolProfileAdminApi.discard()
      toast.success('Perubahan draf dibuang.')
      return { data }
    } catch (error: unknown) {
      const message = getIndonesianErrorMessage(
        error,
        'Gagal membuang perubahan draf.',
      )
      notifyError(error, 'Gagal membuang perubahan draf.')
      return { error: message }
    }
  },

  async uploadImage(file: File): Promise<UploadProfileImageResult> {
    const problem = validateProfileImageFile(file)
    if (problem) {
      toast.error(problem)
      return { error: problem }
    }
    try {
      const data = await schoolProfileAdminApi.uploadImage(file)
      toast.success('Foto diunggah.')
      return { data }
    } catch (error: unknown) {
      const message = getIndonesianErrorMessage(
        error,
        'Gagal mengunggah foto profil.',
      )
      notifyError(error, 'Gagal mengunggah foto profil.')
      return { error: message }
    }
  },

  async fetchMediaObjectUrl(fileId: string): Promise<string | null> {
    try {
      const blob = await schoolProfileAdminApi.fetchMediaBlob(fileId)
      if (blob instanceof Blob && typeof URL.createObjectURL === 'function') {
        return URL.createObjectURL(blob)
      }
      return null
    } catch {
      return null
    }
  },
}
