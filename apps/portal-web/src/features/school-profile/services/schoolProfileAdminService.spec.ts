// @vitest-environment happy-dom
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { toast } from 'vue-sonner'
import { schoolProfileAdminApi } from '../api/schoolProfileAdminApi'
import { schoolProfileAdminService } from './schoolProfileAdminService'
import type {
  AdminSchoolProfileResponse,
  SaveSchoolProfileDraftPayload,
} from '../types'

vi.mock('vue-sonner', () => ({
  toast: { success: vi.fn(), error: vi.fn() },
}))

vi.mock('../api/schoolProfileAdminApi', () => ({
  schoolProfileAdminApi: {
    getProfile: vi.fn(),
    saveDraft: vi.fn(),
    publish: vi.fn(),
    discard: vi.fn(),
    uploadImage: vi.fn(),
    fetchMediaBlob: vi.fn(),
  },
}))

const sampleResponse = {
  hasUnpublishedChanges: true,
} as unknown as AdminSchoolProfileResponse

const samplePayload = {
  hero: {
    headline: 'Headline',
    description: 'Description',
    primaryCtaLabel: 'Daftar',
    primaryCtaUrl: 'https://admission.mts241alikhlash.sch.id',
    slides: [],
  },
  about: {
    principalGreetingTitle: null,
    principalGreetingBody: null,
    principalPhotoFileId: null,
    history: null,
    vision: null,
    missions: [],
    accreditation: null,
    serviceHours: null,
  },
  highlights: [],
  gravityPills: [],
} satisfies SaveSchoolProfileDraftPayload

describe('schoolProfileAdminService', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('saves draft, publishes, and discards with Indonesian toast feedback', async () => {
    vi.mocked(schoolProfileAdminApi.saveDraft).mockResolvedValue(sampleResponse)
    vi.mocked(schoolProfileAdminApi.publish).mockResolvedValue(sampleResponse)
    vi.mocked(schoolProfileAdminApi.discard).mockResolvedValue(sampleResponse)

    await schoolProfileAdminService.saveDraft(samplePayload)
    expect(toast.success).toHaveBeenCalledWith(
      'Draf profil madrasah tersimpan.',
    )

    await schoolProfileAdminService.publish()
    expect(toast.success).toHaveBeenCalledWith('Profil madrasah diterbitkan.')

    await schoolProfileAdminService.discard()
    expect(toast.success).toHaveBeenCalledWith('Perubahan draf dibuang.')
  })

  it('handles 409 publish conflicts cleanly with a specific toast error', async () => {
    vi.mocked(schoolProfileAdminApi.publish).mockRejectedValueOnce({
      response: { status: 409 },
    })

    const result = await schoolProfileAdminService.publish()
    expect(result).toEqual({
      error:
        'Tidak ada draf yang siap diterbitkan atau draf berubah di sesi lain. Muat ulang halaman.',
      conflict: true,
    })
    expect(toast.error).toHaveBeenCalledWith(
      'Tidak ada draf yang siap diterbitkan atau draf berubah di sesi lain. Muat ulang halaman.',
    )
  })

  it('uploads valid image with toast feedback and rejects invalid image locally', async () => {
    const badFile = new File(['x'], 'doc.pdf', { type: 'application/pdf' })
    const badResult = await schoolProfileAdminService.uploadImage(badFile)
    expect('error' in badResult).toBe(true)
    expect(schoolProfileAdminApi.uploadImage).not.toHaveBeenCalled()
    expect(toast.error).toHaveBeenCalledWith(
      'Gambar harus berformat JPG, PNG, atau WebP.',
    )

    const goodFile = new File(['x'], 'photo.webp', { type: 'image/webp' })
    vi.mocked(schoolProfileAdminApi.uploadImage).mockResolvedValue({
      id: 'f-1',
      url: 'https://cdn.example.com/photo.webp',
    } as never)

    const okResult = await schoolProfileAdminService.uploadImage(goodFile)
    expect('data' in okResult && okResult.data.id).toBe('f-1')
    expect(toast.success).toHaveBeenCalledWith('Foto diunggah.')
  })

  it('creates an object URL from authenticated media blob and falls back to null on failure', async () => {
    const blob = new Blob(['img'], { type: 'image/webp' })
    vi.mocked(schoolProfileAdminApi.fetchMediaBlob).mockResolvedValueOnce(blob)
    const createSpy = vi
      .spyOn(URL, 'createObjectURL')
      .mockReturnValue('blob:mock-1')

    expect(await schoolProfileAdminService.fetchMediaObjectUrl('file-1')).toBe(
      'blob:mock-1',
    )
    expect(createSpy).toHaveBeenCalledWith(blob)

    vi.mocked(schoolProfileAdminApi.fetchMediaBlob).mockRejectedValueOnce(
      new Error('404'),
    )
    expect(
      await schoolProfileAdminService.fetchMediaObjectUrl('file-2'),
    ).toBeNull()
  })
})
