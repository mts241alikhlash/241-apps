// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import type * as VueRouter from 'vue-router'
import type * as VueSonner from 'vue-sonner'
import type * as PlatformAuth from '@mts241alikhlash/platform/auth'
import { Select } from '@mts241alikhlash/ui/select'
import { MediaLibraryDialog } from '@/features/media'
import type * as SchoolProfileAdminService from '../services/schoolProfileAdminService'
import type { AdminSchoolProfileResponse } from '../types'
import SchoolProfileSettingsView from './SchoolProfileSettingsView.vue'
import SchoolProfilePreviewView from './SchoolProfilePreviewView.vue'
import ProfileHeroTab from '../components/ProfileHeroTab.vue'
import ProfileImageField from '../components/ProfileImageField.vue'

const service = vi.hoisted(() => ({
  fetchProfile: vi.fn(),
  saveDraft: vi.fn(),
  publish: vi.fn(),
  discard: vi.fn(),
  uploadImage: vi.fn(),
  fetchMediaObjectUrl: vi.fn(),
}))

vi.mock('../services/schoolProfileAdminService', async (importOriginal) => {
  const actual = await importOriginal<typeof SchoolProfileAdminService>()
  return {
    ...actual,
    schoolProfileAdminService: service,
  }
})

const access = vi.hoisted(() => ({ granted: new Set<string>() }))
vi.mock('@mts241alikhlash/platform/auth', async (importOriginal) => {
  const actual = await importOriginal<typeof PlatformAuth>()
  return {
    ...actual,
    useRoleGuard: () => ({
      can: (...permissions: string[]) =>
        permissions.some((permission) => access.granted.has(permission)),
    }),
  }
})

const router = vi.hoisted(() => ({
  push: vi.fn(),
  leaveGuards: [] as (() => unknown)[],
}))
vi.mock('vue-router', async () => {
  const actual = await vi.importActual<typeof VueRouter>('vue-router')
  return {
    ...actual,
    useRouter: () => router,
    onBeforeRouteLeave: vi.fn((guard: () => unknown) => {
      router.leaveGuards.push(guard)
    }),
  }
})

const toastSpy = vi.hoisted(() => ({ success: vi.fn(), error: vi.fn() }))
vi.mock('vue-sonner', async (importOriginal) => {
  const actual = await importOriginal<typeof VueSonner>()
  return {
    ...actual,
    toast: toastSpy,
  }
})

vi.mock('@/features/page', () => ({
  navigationService: { fetchPublic: vi.fn().mockResolvedValue(undefined) },
  usePageStore: () => ({ publicNav: [] }),
}))

vi.mock('@/features/homepage/services/homepageService', () => ({
  homepageService: { fetchPublic: vi.fn().mockResolvedValue(undefined) },
}))

function makeAdminResponse(
  overrides: Partial<AdminSchoolProfileResponse> = {},
): AdminSchoolProfileResponse {
  const defaults: AdminSchoolProfileResponse['defaults'] = {
    hero: {
      headline:
        'Ilmu syariah, akhlak, dan sains dalam satu keseharian madrasah.',
      description:
        'Madrasah Tsanawiyah Persis 241 Al-Ikhlash memadukan Kurikulum Merdeka dan pendidikan kepesantrenan Persis.',
      primaryCtaLabel: 'Daftar Santri Baru',
      primaryCtaUrl: 'https://admission.mts241alikhlash.sch.id',
      slides: [
        {
          fileId: null,
          builtInSrc: '/hero/baiat.webp',
          title: "Bai'at Santri",
          caption: 'Upacara ikrar kedisiplinan santri.',
          alt: 'Santri mengikuti upacara baiat',
        },
      ],
    },
    about: {
      principalGreetingTitle: 'Sambutan Kepala Madrasah',
      principalGreetingBody: 'Selamat datang di MTs Persis 241 Al-Ikhlash.',
      principalPhotoFileId: '22222222-2222-4222-8222-222222222222',
      history: 'Berdiri untuk membina generasi berakhlak.',
      vision: 'Menjadi madrasah unggul dan bertakwa.',
      missions: [
        'Membina tahfidz terstruktur.',
        'Menguatkan sains dan bahasa.',
      ],
      accreditation: {
        grade: 'A',
        certificateNumber: 'SK-123/BAN-SM/2025',
        year: 2025,
      },
      serviceHours: 'Senin - Jumat, 07.30 - 15.00 WIB',
    },
    highlights: [
      {
        title: 'Tahfidz Al-Quran',
        description: 'Pembinaan hafalan harian bersama ustadz pembimbing.',
      },
    ],
    gravityPills: ['Tahfidz Al-Quran', 'Kurikulum Merdeka'],
  }

  return {
    defaults,
    draft: null,
    published: defaults,
    liveSnapshot: {
      identity: {
        name: 'MTs Persis 241 Al-Ikhlash',
        surname: '241 Al-Ikhlash',
        status: 'PRIVATE',
        typeName: 'MTs',
        nsm: '121232050045',
        npsn: '20278900',
        email: 'info@mts241alikhlash.sch.id',
        phone: '0262-123456',
        website: 'https://mts241alikhlash.sch.id',
        address: 'Jl. Raya Al-Ikhlash No. 241, Garut',
        addressParts: null,
        latitude: -7.2564,
        longitude: 107.8241,
        socialMedias: [],
      },
      academic: {
        academicYear: { name: '2026/2027' },
        curricula: ['Kurikulum Merdeka'],
        primaryCurriculumName: 'Kurikulum Merdeka',
        classroomCount: 6,
        classrooms: ['7A', '7B', '8A', '8B', '9A', '9B'],
        subjectCount: 14,
        grades: [],
        extracurriculars: [
          { id: 'ex1', name: 'Pramuka Persis', description: null },
        ],
      },
      hr: {
        totalEmployees: 28,
        teacherCount: 24,
        staffCount: 4,
        leadership: [
          {
            userId: 'u1',
            name: 'Ustadz Ahmad Fauzi',
            positionName: 'Kepala Madrasah',
          },
        ],
      },
      student: {
        activeStudentCount: 188,
        graduatedStudentCount: 420,
      },
      syncedAt: '2026-12-04T09:00:00.000Z',
    },
    hasUnpublishedChanges: false,
    publishedAt: '2026-12-04T08:00:00.000Z',
    draftUpdatedAt: null,
    ...overrides,
  }
}

const passthrough = { template: '<div><slot /></div>' }
const stubs = {
  AlertDialog: passthrough,
  AlertDialogContent: passthrough,
  AlertDialogHeader: passthrough,
  AlertDialogTitle: passthrough,
  AlertDialogDescription: passthrough,
  AlertDialogFooter: passthrough,
  AlertDialogCancel: { template: '<button type="button"><slot /></button>' },
  AlertDialogAction: { template: '<button type="button"><slot /></button>' },
  MediaLibraryDialog: {
    props: ['open'],
    emits: ['select', 'update:open'],
    template: '<div data-test="media-library-dialog" :data-open="open" />',
  },
}

const findButton = (wrapper: ReturnType<typeof mount>, label: string) =>
  wrapper.findAll('button').find((button) => button.text().trim() === label)

const switchTab = async (wrapper: ReturnType<typeof mount>, label: string) => {
  const tab = wrapper
    .findAll('[role="tab"]')
    .find((candidate) => candidate.text().includes(label))
  expect(tab).toBeDefined()
  await tab!.trigger('mousedown')
  await tab!.trigger('click')
  await flushPromises()
}

describe('SchoolProfileSettingsView', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    vi.clearAllMocks()
    router.leaveGuards = []
    access.granted = new Set(['portal-settings.read', 'portal-settings.update'])
    service.fetchProfile.mockResolvedValue({ data: makeAdminResponse() })
    service.fetchMediaObjectUrl.mockResolvedValue(null)
  })

  afterEach(() => {
    vi.restoreAllMocks()
    vi.unstubAllGlobals()
  })

  it('loads profile and populates hero, about, vision/missions, accreditation/highlights, and read-only live DB snapshot tab', async () => {
    const wrapper = mount(SchoolProfileSettingsView, {
      global: { stubs },
    })
    await flushPromises()

    expect(service.fetchProfile).toHaveBeenCalledTimes(1)
    expect(
      (wrapper.get('input[name="hero.headline"]').element as HTMLInputElement)
        .value,
    ).toBe('Ilmu syariah, akhlak, dan sains dalam satu keseharian madrasah.')

    await switchTab(wrapper, 'Sambutan & Tentang')
    expect(
      (
        wrapper.get('input[name="about.principalGreetingTitle"]')
          .element as HTMLInputElement
      ).value,
    ).toBe('Sambutan Kepala Madrasah')
    expect(
      (
        wrapper.get('textarea[name="about.history"]')
          .element as HTMLTextAreaElement
      ).value,
    ).toBe('Berdiri untuk membina generasi berakhlak.')

    await switchTab(wrapper, 'Visi & Misi')
    expect(
      (
        wrapper.get('textarea[name="about.vision"]')
          .element as HTMLTextAreaElement
      ).value,
    ).toBe('Menjadi madrasah unggul dan bertakwa.')
    expect(
      (
        wrapper.get('input[name="about.missions[0]"]')
          .element as HTMLInputElement
      ).value,
    ).toBe('Membina tahfidz terstruktur.')

    await switchTab(wrapper, 'Akreditasi & Program')
    expect(
      (
        wrapper.get('input[name="about.accreditation.grade"]')
          .element as HTMLInputElement
      ).value,
    ).toBe('A')
    expect(
      (
        wrapper.get('input[name="highlights[0].title"]')
          .element as HTMLInputElement
      ).value,
    ).toBe('Tahfidz Al-Quran')

    await switchTab(wrapper, 'Data Live')
    const liveText = wrapper.text()
    expect(liveText).toContain('121232050045')
    expect(liveText).toContain('2026/2027')
    expect(liveText).toContain('Ustadz Ahmad Fauzi')
    expect(liveText).toContain('188')
    expect(liveText).toContain('admin-web')
    expect(liveText).toContain('academic-web')
    expect(liveText).toContain('hr-web')
  })

  it('saves draft, publishes, and discards draft with status updates', async () => {
    const draftResponse = makeAdminResponse({
      hasUnpublishedChanges: true,
      draft: {
        ...makeAdminResponse().defaults,
        hero: {
          ...makeAdminResponse().defaults.hero,
          headline: 'Draf Judul Baru',
        },
      },
      draftUpdatedAt: '2026-12-04T10:00:00.000Z',
    })
    service.saveDraft.mockResolvedValue({ data: draftResponse })
    service.publish.mockResolvedValue({
      data: makeAdminResponse({
        hasUnpublishedChanges: false,
        published: draftResponse.draft,
        publishedAt: '2026-12-04T10:05:00.000Z',
      }),
    })
    service.discard.mockResolvedValue({ data: makeAdminResponse() })

    const wrapper = mount(SchoolProfileSettingsView, {
      global: { stubs },
    })
    await flushPromises()

    await wrapper.get('input[name="hero.headline"]').setValue('Draf Judul Baru')
    await findButton(wrapper, 'Simpan draf')!.trigger('click')
    await vi.waitFor(() => {
      expect(service.saveDraft).toHaveBeenCalledWith(
        expect.objectContaining({
          hero: expect.objectContaining({ headline: 'Draf Judul Baru' }),
        }),
      )
    })
    await flushPromises()
    expect(wrapper.get('[data-test="profile-status"]').text()).toContain(
      'Ada perubahan belum diterbitkan',
    )

    await findButton(wrapper, 'Terbitkan')!.trigger('click')
    await findButton(wrapper, 'Terbitkan sekarang')!.trigger('click')
    await vi.waitFor(() => {
      expect(service.publish).toHaveBeenCalledTimes(1)
    })
    await flushPromises()
    expect(wrapper.get('[data-test="profile-status"]').text()).toContain(
      'Sudah terbit',
    )

    service.saveDraft.mockResolvedValueOnce({ data: draftResponse })
    await wrapper
      .get('input[name="hero.headline"]')
      .setValue('Draf Akan Dibuang')
    await findButton(wrapper, 'Simpan draf')!.trigger('click')
    await vi.waitFor(() => {
      expect(service.saveDraft).toHaveBeenCalledTimes(2)
    })
    await flushPromises()

    await findButton(wrapper, 'Buang perubahan')!.trigger('click')
    await findButton(wrapper, 'Buang sekarang')!.trigger('click')
    await vi.waitFor(() => {
      expect(service.discard).toHaveBeenCalledTimes(1)
    })
    await flushPromises()
    expect(
      (wrapper.get('input[name="hero.headline"]').element as HTMLInputElement)
        .value,
    ).toBe('Ilmu syariah, akhlak, dan sains dalam satu keseharian madrasah.')
    wrapper.unmount()
  })

  it('uploads photo without requiring files.create or portal-posts.read and previews draft images via blob URL with fallback', async () => {
    const fileId = '33333333-3333-4333-8333-333333333333'
    service.uploadImage.mockResolvedValue({
      data: {
        id: fileId,
        url: 'https://cdn.example.com/uploaded.webp',
        filename: 'foto.webp',
        originalName: 'foto.webp',
        mimeType: 'image/webp',
        sizeBytes: 1024,
        storageKey: 'portal/foto.webp',
        categoryId: null,
        uploadedBy: 'u1',
        createdAt: '2026-12-04T10:00:00.000Z',
      },
    })

    const wrapper = mount(ProfileImageField, {
      props: {
        fileId: null,
        builtInSrc: null,
        label: 'Foto Kepala Madrasah',
        optional: true,
      },
      global: { stubs },
    })
    await flushPromises()

    expect(wrapper.text()).not.toContain('Pilih dari Pustaka Media')

    const input = wrapper.get('input[type="file"]')
    const file = new File(['abc'], 'foto.webp', { type: 'image/webp' })
    Object.defineProperty(input.element, 'files', {
      value: [file],
      configurable: true,
    })
    await input.trigger('change')
    await flushPromises()

    expect(service.uploadImage).toHaveBeenCalledWith(file)
    expect(wrapper.emitted('update:fileId')?.[0]).toEqual([fileId])

    await wrapper.setProps({ fileId })
    await flushPromises()
    expect(wrapper.get('img').attributes('src')).toBe(
      'https://cdn.example.com/uploaded.webp',
    )

    const persistedId = '44444444-4444-4444-8444-444444444444'
    let resolveDeferred!: (value: string | null) => void
    service.fetchMediaObjectUrl.mockImplementationOnce(
      () =>
        new Promise<string | null>((resolve) => {
          resolveDeferred = resolve
        }),
    )
    const persistedWrapper = mount(ProfileImageField, {
      props: {
        fileId: persistedId,
        builtInSrc: null,
        label: 'Foto Kepala Madrasah',
      },
      global: { stubs },
    })
    await flushPromises()

    expect(service.fetchMediaObjectUrl).toHaveBeenCalledWith(persistedId)
    expect(persistedWrapper.find('img').exists()).toBe(false)
    expect(persistedWrapper.text()).toContain('Memuat foto…')

    resolveDeferred('blob:draft-preview')
    await flushPromises()
    expect(persistedWrapper.get('img').attributes('src')).toBe(
      'blob:draft-preview',
    )

    const revokeSpy = vi
      .spyOn(URL, 'revokeObjectURL')
      .mockImplementation(() => undefined)
    persistedWrapper.unmount()
    expect(revokeSpy).toHaveBeenCalledWith('blob:draft-preview')

    service.fetchMediaObjectUrl.mockResolvedValueOnce(null)
    const failedWrapper = mount(ProfileImageField, {
      props: {
        fileId: persistedId,
        builtInSrc: null,
        label: 'Foto Kepala Madrasah',
      },
      global: { stubs },
    })
    await flushPromises()
    expect(failedWrapper.find('img').exists()).toBe(false)
    expect(failedWrapper.text()).toContain('Foto pratinjau gagal dimuat')
    expect(failedWrapper.html()).not.toContain(
      `/portal/school-profile/media/${persistedId}`,
    )

    access.granted = new Set([
      'portal-settings.read',
      'portal-settings.update',
      'portal-posts.read',
    ])
    const withLibrary = mount(ProfileImageField, {
      props: {
        fileId: null,
        builtInSrc: null,
        label: 'Foto Kepala Madrasah',
      },
      global: { stubs },
    })
    await flushPromises()
    expect(withLibrary.text()).toContain('Pilih dari Pustaka Media')
  })

  it('disables edit actions when user has only portal-settings.read', async () => {
    access.granted = new Set(['portal-settings.read'])
    service.fetchProfile.mockResolvedValue({
      data: makeAdminResponse({ hasUnpublishedChanges: true }),
    })

    const wrapper = mount(SchoolProfileSettingsView, {
      global: { stubs },
    })
    await flushPromises()

    expect(
      wrapper.get('input[name="hero.headline"]').attributes('disabled'),
    ).toBeDefined()
    expect(
      findButton(wrapper, 'Simpan draf')?.attributes('disabled'),
    ).toBeDefined()
    expect(
      findButton(wrapper, 'Terbitkan')?.attributes('disabled'),
    ).toBeDefined()
    expect(
      findButton(wrapper, 'Buang perubahan')?.attributes('disabled'),
    ).toBeDefined()
  })

  it('renders SchoolProfilePreviewView with draft banner, authenticated mediaUrls, and actions', async () => {
    const heroFileId = '55555555-5555-4555-8555-555555555555'
    const base = makeAdminResponse({
      hasUnpublishedChanges: true,
      draft: {
        ...makeAdminResponse().defaults,
        hero: {
          ...makeAdminResponse().defaults.hero,
          headline: 'Pratinjau Draf Madrasah',
          slides: [
            {
              fileId: heroFileId,
              builtInSrc: null,
              title: 'Foto Draf',
              caption: 'Kegiatan santri terbaru.',
              alt: 'Foto draf kegiatan',
            },
          ],
        },
      },
    })
    service.fetchProfile.mockResolvedValue({ data: base })
    service.fetchMediaObjectUrl.mockImplementation((id: string) =>
      Promise.resolve(id === heroFileId ? 'blob:hero-draft' : null),
    )
    service.publish.mockResolvedValue({
      data: { ...base, hasUnpublishedChanges: false },
    })

    const wrapper = mount(SchoolProfilePreviewView, {
      global: {
        stubs: {
          RouterLink: { template: '<a><slot /></a>' },
        },
      },
    })
    await flushPromises()

    expect(wrapper.text()).toContain('Pratinjau draf: belum terbit')
    expect(wrapper.text()).not.toContain('—')
    expect(wrapper.text()).toContain('Pratinjau Draf Madrasah')
    expect(wrapper.get('img[alt="Foto draf kegiatan"]').attributes('src')).toBe(
      'blob:hero-draft',
    )

    await findButton(wrapper, 'Terbitkan')!.trigger('click')
    await flushPromises()
    expect(service.publish).toHaveBeenCalledTimes(1)
    expect(wrapper.get('[data-test="preview-banner"]').text()).toContain(
      'Menampilkan profil yang sudah terbit',
    )
    expect(wrapper.get('[data-test="preview-banner"]').text()).not.toContain(
      'Pratinjau draf: belum terbit',
    )
    expect(wrapper.get('[data-test="preview-banner"]').classes()).toContain(
      'border-success/30',
    )

    await findButton(wrapper, 'Kembali ke Pengaturan')!.trigger('click')
    expect(router.push).toHaveBeenCalledWith('/admin/profile')
    wrapper.unmount()

    service.fetchProfile.mockResolvedValueOnce({
      data: makeAdminResponse({
        draft: null,
        published: null,
        publishedAt: null,
        hasUnpublishedChanges: false,
      }),
    })
    const defaultsPreview = mount(SchoolProfilePreviewView, {
      global: {
        stubs: {
          RouterLink: { template: '<a><slot /></a>' },
        },
      },
    })
    await flushPromises()
    expect(
      defaultsPreview.get('[data-test="preview-banner"]').text(),
    ).toContain('Menampilkan isi bawaan')
    expect(
      defaultsPreview.get('[data-test="preview-banner"]').classes(),
    ).toContain('border-border')
    defaultsPreview.unmount()
  })

  it('hides Terbitkan in SchoolProfilePreviewView when user lacks portal-settings.update and retries load error', async () => {
    access.granted = new Set(['portal-settings.read'])
    service.fetchProfile.mockResolvedValueOnce({ error: 'Gagal memuat.' })

    const settingsWrapper = mount(SchoolProfileSettingsView, {
      global: { stubs },
    })
    await flushPromises()

    expect(settingsWrapper.get('[role="alert"]').text()).toContain(
      'Gagal memuat.',
    )
    service.fetchProfile.mockResolvedValueOnce({ data: makeAdminResponse() })
    await findButton(settingsWrapper, 'Coba lagi')!.trigger('click')
    await flushPromises()
    expect(settingsWrapper.text()).not.toContain('Gagal memuat.')
    expect(settingsWrapper.find('input[name="hero.headline"]').exists()).toBe(
      true,
    )
    settingsWrapper.unmount()

    service.fetchProfile.mockResolvedValueOnce({
      data: makeAdminResponse({ hasUnpublishedChanges: true }),
    })
    const previewWrapper = mount(SchoolProfilePreviewView, {
      global: {
        stubs: {
          RouterLink: { template: '<a><slot /></a>' },
        },
      },
    })
    await flushPromises()

    expect(previewWrapper.text()).toContain('Pratinjau draf: belum terbit')
    expect(findButton(previewWrapper, 'Kembali ke Pengaturan')).toBeDefined()
    expect(findButton(previewWrapper, 'Terbitkan')).toBeUndefined()
    previewWrapper.unmount()
  })

  it('waits for media hydration before mounting preview content and avoids unauthenticated media URLs on failure', async () => {
    const heroFileId = '66666666-6666-4666-8666-666666666666'
    const photoFileId = '77777777-7777-4777-8777-777777777777'
    const base = makeAdminResponse({
      hasUnpublishedChanges: true,
      draft: {
        ...makeAdminResponse().defaults,
        hero: {
          ...makeAdminResponse().defaults.hero,
          headline: 'Pratinjau Media Terlindungi',
          slides: [
            {
              fileId: heroFileId,
              builtInSrc: '/hero/tahfidz.webp',
              title: 'Foto Hero',
              caption: 'Keterangan',
              alt: 'Alt hero terlindungi',
            },
          ],
        },
        about: {
          ...makeAdminResponse().defaults.about,
          principalPhotoFileId: photoFileId,
        },
      },
    })
    service.fetchProfile.mockResolvedValueOnce({ data: base })

    let resolveHero!: (val: string | null) => void
    service.fetchMediaObjectUrl.mockImplementation((id: string) => {
      if (id === heroFileId) {
        return new Promise<string | null>((resolve) => {
          resolveHero = resolve
        })
      }
      return Promise.resolve(null)
    })

    const wrapper = mount(SchoolProfilePreviewView, {
      global: {
        stubs: {
          RouterLink: { template: '<a><slot /></a>' },
        },
      },
    })
    await flushPromises()

    expect(wrapper.text()).toContain('Memuat pratinjau profil madrasah…')
    expect(wrapper.find('img').exists()).toBe(false)
    expect(wrapper.html()).not.toContain('/portal/school-profile/media/')

    resolveHero(null)
    await flushPromises()

    expect(wrapper.text()).toContain('Pratinjau Media Terlindungi')
    expect(wrapper.html()).not.toContain('/portal/school-profile/media/')
    expect(
      wrapper.get('img[alt="Alt hero terlindungi"]').attributes('src'),
    ).toBe('/hero/tahfidz.webp')
    expect(wrapper.get('[data-test="preview-banner"]').classes()).toContain(
      'z-50',
    )
    expect(wrapper.find('.preview-canvas').exists()).toBe(true)
    wrapper.unmount()
  })

  it('blocks Terbitkan while dirty, marks form dirty on fillBuiltIn, switches to invalid tab on submit, and enforces onBeforeRouteLeave', async () => {
    const customDraft = makeAdminResponse({
      hasUnpublishedChanges: true,
      draft: {
        ...makeAdminResponse().defaults,
        hero: {
          ...makeAdminResponse().defaults.hero,
          headline: 'Judul Kustom Tersimpan',
        },
      },
    })
    service.fetchProfile.mockResolvedValueOnce({ data: customDraft })

    const confirmSpy = vi.fn().mockReturnValue(false)
    vi.stubGlobal('confirm', confirmSpy)
    const wrapper = mount(SchoolProfileSettingsView, {
      global: { stubs },
    })
    await flushPromises()

    const leaveGuard = router.leaveGuards.at(-1)
    expect(leaveGuard).toBeDefined()
    expect(leaveGuard!()).toBe(true)
    expect(confirmSpy).not.toHaveBeenCalled()

    await wrapper
      .get('input[name="hero.headline"]')
      .setValue('Judul Edit Belum Disimpan')
    await flushPromises()
    expect(
      findButton(wrapper, 'Terbitkan')?.attributes('disabled'),
    ).toBeDefined()
    expect(wrapper.get('[data-test="profile-status"]').text()).toContain(
      'Simpan draf terlebih dahulu sebelum menerbitkan.',
    )

    expect(leaveGuard!()).toBe(false)
    expect(confirmSpy).toHaveBeenCalledTimes(1)

    await wrapper.get('input[name="hero.headline"]').setValue('')
    await switchTab(wrapper, 'Data Live')
    expect(
      wrapper
        .findAll('[role="tab"]')
        .find((candidate) => candidate.text().includes('Data Live'))
        ?.attributes('aria-selected'),
    ).toBe('true')

    await findButton(wrapper, 'Simpan draf')!.trigger('click')
    await vi.waitFor(() => {
      expect(toastSpy.error).toHaveBeenCalledWith(
        'Periksa kembali isian yang belum lengkap.',
      )
    })
    await flushPromises()
    expect(service.saveDraft).not.toHaveBeenCalled()
    expect(wrapper.text()).toContain('Judul utama wajib diisi.')
    expect(
      wrapper
        .findAll('[role="tab"]')
        .find((candidate) => candidate.text().includes('Hero & Foto'))
        ?.attributes('aria-selected'),
    ).toBe('true')

    await findButton(wrapper, 'Isi dengan bawaan')!.trigger('click')
    await vi.waitFor(() => {
      expect(wrapper.text()).not.toContain('Judul utama wajib diisi.')
    })
    expect(
      (wrapper.get('input[name="hero.headline"]').element as HTMLInputElement)
        .value,
    ).toBe('Ilmu syariah, akhlak, dan sains dalam satu keseharian madrasah.')
    expect(
      findButton(wrapper, 'Terbitkan')?.attributes('disabled'),
    ).toBeDefined()
    expect(leaveGuard!()).toBe(false)
    expect(confirmSpy).toHaveBeenCalledTimes(2)

    confirmSpy.mockReturnValue(true)
    expect(leaveGuard!()).toBe(true)
    wrapper.unmount()
  })

  it('updates both fileId and builtInSrc without clobbering across hero slide upload, preset switch, media library select, and clear', async () => {
    access.granted = new Set([
      'portal-settings.read',
      'portal-settings.update',
      'portal-posts.read',
    ])
    const uploadedFileId = '88888888-8888-4888-8888-888888888888'
    const libraryFileId = '99999999-9999-4999-8999-999999999999'

    service.uploadImage.mockResolvedValueOnce({
      data: {
        id: uploadedFileId,
        url: 'https://cdn.example.com/hero-uploaded.webp',
        filename: 'hero-uploaded.webp',
        originalName: 'hero-uploaded.webp',
        mimeType: 'image/webp',
        sizeBytes: 2048,
        storageKey: 'portal/hero-uploaded.webp',
        categoryId: null,
        uploadedBy: 'u1',
        createdAt: '2026-12-04T10:00:00.000Z',
      },
    })
    service.saveDraft.mockImplementation((payload) =>
      Promise.resolve({
        data: makeAdminResponse({
          hasUnpublishedChanges: true,
          draft: payload as AdminSchoolProfileResponse['defaults'],
        }),
      }),
    )

    const wrapper = mount(SchoolProfileSettingsView, {
      global: { stubs },
    })
    await flushPromises()

    const heroTab = wrapper.findComponent(ProfileHeroTab)
    const imageField = heroTab.findComponent(ProfileImageField)
    expect(imageField.props('fileId')).toBeNull()
    expect(imageField.props('builtInSrc')).toBe('/hero/baiat.webp')

    const fileInput = imageField.get('input[type="file"]')
    const uploadedFile = new File(['abc'], 'hero.webp', { type: 'image/webp' })
    Object.defineProperty(fileInput.element, 'files', {
      value: [uploadedFile],
      configurable: true,
    })
    await fileInput.trigger('change')
    await flushPromises()

    expect(imageField.props('fileId')).toBe(uploadedFileId)
    expect(imageField.props('builtInSrc')).toBeNull()

    await findButton(wrapper, 'Simpan draf')!.trigger('click')
    await vi.waitFor(() => expect(service.saveDraft).toHaveBeenCalledTimes(1))
    expect(service.saveDraft.mock.calls[0]?.[0].hero.slides[0]).toMatchObject({
      fileId: uploadedFileId,
      builtInSrc: null,
    })

    imageField
      .findComponent(Select)
      .vm.$emit('update:modelValue', '/hero/tahfidz.webp')
    await flushPromises()

    expect(imageField.props('fileId')).toBeNull()
    expect(imageField.props('builtInSrc')).toBe('/hero/tahfidz.webp')

    await findButton(wrapper, 'Simpan draf')!.trigger('click')
    await vi.waitFor(() => expect(service.saveDraft).toHaveBeenCalledTimes(2))
    expect(service.saveDraft.mock.calls[1]?.[0].hero.slides[0]).toMatchObject({
      fileId: null,
      builtInSrc: '/hero/tahfidz.webp',
    })

    imageField.getComponent(MediaLibraryDialog).vm.$emit('select', {
      fileId: libraryFileId,
      publicUrl: 'https://cdn.example.com/lib.webp',
      previewUrl: 'blob:lib-preview',
    })
    await flushPromises()

    expect(imageField.props('fileId')).toBe(libraryFileId)
    expect(imageField.props('builtInSrc')).toBeNull()

    await findButton(wrapper, 'Simpan draf')!.trigger('click')
    await vi.waitFor(() => expect(service.saveDraft).toHaveBeenCalledTimes(3))
    expect(service.saveDraft.mock.calls[2]?.[0].hero.slides[0]).toMatchObject({
      fileId: libraryFileId,
      builtInSrc: null,
    })

    imageField.vm.$emit('update:fileId', null)
    imageField.vm.$emit('update:builtInSrc', null)
    await flushPromises()

    expect(imageField.props('fileId')).toBeNull()
    expect(imageField.props('builtInSrc')).toBeNull()

    await findButton(wrapper, 'Simpan draf')!.trigger('click')
    await vi.waitFor(() => {
      expect(toastSpy.error).toHaveBeenCalledWith(
        'Periksa kembali isian yang belum lengkap.',
      )
    })
    expect(service.saveDraft).toHaveBeenCalledTimes(3)
    wrapper.unmount()
  })

  it('automatically re-fetches profile on 409 publish conflict in both settings and preview views', async () => {
    const staleDraft = makeAdminResponse({
      hasUnpublishedChanges: true,
      draft: {
        ...makeAdminResponse().defaults,
        hero: {
          ...makeAdminResponse().defaults.hero,
          headline: 'Draf Lama Sebelum Konflik',
        },
      },
    })
    const serverLatest = makeAdminResponse({
      hasUnpublishedChanges: false,
      draft: null,
      published: {
        ...makeAdminResponse().defaults,
        hero: {
          ...makeAdminResponse().defaults.hero,
          headline: 'Profil Terbit Dari Sesi Lain',
        },
      },
      publishedAt: '2026-12-04T11:00:00.000Z',
    })

    service.fetchProfile
      .mockResolvedValueOnce({ data: staleDraft })
      .mockResolvedValueOnce({ data: serverLatest })
    service.publish.mockResolvedValueOnce({
      error:
        'Tidak ada draf yang siap diterbitkan atau draf berubah di sesi lain. Muat ulang halaman.',
      conflict: true,
    })

    const settingsWrapper = mount(SchoolProfileSettingsView, {
      global: { stubs },
    })
    await flushPromises()
    expect(service.fetchProfile).toHaveBeenCalledTimes(1)

    await findButton(settingsWrapper, 'Terbitkan')!.trigger('click')
    await findButton(settingsWrapper, 'Terbitkan sekarang')!.trigger('click')
    await flushPromises()

    expect(service.publish).toHaveBeenCalledTimes(1)
    expect(service.fetchProfile).toHaveBeenCalledTimes(2)
    expect(
      (
        settingsWrapper.get('input[name="hero.headline"]')
          .element as HTMLInputElement
      ).value,
    ).toBe('Profil Terbit Dari Sesi Lain')
    expect(
      settingsWrapper.get('[data-test="profile-status"]').text(),
    ).toContain('Sudah terbit')
    settingsWrapper.unmount()

    vi.clearAllMocks()
    service.fetchProfile
      .mockResolvedValueOnce({ data: staleDraft })
      .mockResolvedValueOnce({ data: serverLatest })
    service.publish.mockResolvedValueOnce({
      error:
        'Tidak ada draf yang siap diterbitkan atau draf berubah di sesi lain. Muat ulang halaman.',
      conflict: true,
    })

    const previewWrapper = mount(SchoolProfilePreviewView, {
      global: {
        stubs: {
          RouterLink: { template: '<a><slot /></a>' },
        },
      },
    })
    await flushPromises()
    expect(service.fetchProfile).toHaveBeenCalledTimes(1)

    await findButton(previewWrapper, 'Terbitkan')!.trigger('click')
    await flushPromises()

    expect(service.publish).toHaveBeenCalledTimes(1)
    expect(service.fetchProfile).toHaveBeenCalledTimes(2)
    expect(previewWrapper.get('[data-test="preview-banner"]').text()).toContain(
      'Menampilkan profil yang sudah terbit',
    )
    expect(previewWrapper.text()).toContain('Profil Terbit Dari Sesi Lain')
    previewWrapper.unmount()
  })
})
