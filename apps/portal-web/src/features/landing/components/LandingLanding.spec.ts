// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { flushPromises, mount, RouterLinkStub } from '@vue/test-utils'
import { createPinia, setActivePinia } from 'pinia'
import { createMemoryHistory, createRouter } from 'vue-router'
import type { PublicSchoolProfile } from '../types'
import { landingApi } from '../api/landingApi'
import LandingGravityStage from './LandingGravityStage.vue'
import LandingProfileSection from './LandingProfileSection.vue'
import LandingMetricsBand from './LandingMetricsBand.vue'
import LandingCurriculumSection from './LandingCurriculumSection.vue'
import LandingSearchModal from './LandingSearchModal.vue'
import LandingContactSection from './LandingContactSection.vue'
import LandingHeader from './LandingHeader.vue'
import LandingHeroSection from './LandingHeroSection.vue'
import LandingMenuModal from './LandingMenuModal.vue'
import LandingPortalFeedSection from './LandingPortalFeedSection.vue'
import HomeView from '@/features/homepage/views/HomeView.vue'
import { homepageService } from '@/features/homepage/services/homepageService'
import { useSchoolProfileStore } from '../stores/schoolProfileStore'
import { navigationService } from '@/features/page'
import PublicLayout from '@/layouts/PublicLayout.vue'

function makeProfile(
  overrides: Partial<PublicSchoolProfile> = {},
): PublicSchoolProfile {
  return {
    editorial: {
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
          {
            fileId: '11111111-1111-4111-8111-111111111111',
            builtInSrc: null,
            title: "Tahfidz Al-Qur'an",
            caption: 'Hafalan rutin setiap pagi.',
            alt: 'Santri menghafal Al-Quran',
          },
        ],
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
      gravityPills: ["Tahfidz Al-Qur'an", 'Kurikulum Merdeka', 'Bahasa Arab'],
    },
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
      address: 'Jl. Raya Al-Ikhlash No. 241, Garut, Jawa Barat',
      addressParts: {
        street: 'Jl. Raya Al-Ikhlash No. 241',
        rt: '01',
        rw: '02',
        village: 'Sukarame',
        district: 'Bayongbong',
        city: 'Kabupaten Garut',
        province: 'Jawa Barat',
        postalCode: '44162',
      },
      latitude: -7.2564,
      longitude: 107.8241,
      socialMedias: [
        {
          name: 'Instagram',
          baseUrl: 'https://instagram.com/',
          username: 'mts241alikhlash',
        },
      ],
    },
    academic: {
      academicYear: { name: '2026/2027' },
      curricula: ['Kurikulum Merdeka', 'Kurikulum Kepesantrenan Persis'],
      primaryCurriculumName: 'Kurikulum Merdeka',
      classroomCount: 6,
      classrooms: ['7A', '7B', '8A', '8B', '9A', '9B'],
      subjectCount: 14,
      grades: [
        {
          id: 'g7',
          name: 'Kelas 7',
          level: 7,
          curriculumName: 'Kurikulum Merdeka',
          subjectGroups: [
            {
              label: 'Umum & Utama',
              subjects: [
                { code: 'MTK', name: 'Matematika' },
                { code: 'IPA', name: 'Ilmu Pengetahuan Alam' },
              ],
            },
            {
              label: 'Diniyah & Persis',
              subjects: [{ code: 'THF', name: "Tahfidz Al-Qur'an" }],
            },
          ],
        },
        {
          id: 'g8',
          name: 'Kelas 8',
          level: 8,
          curriculumName: 'Kurikulum Merdeka',
          subjectGroups: [
            {
              label: 'Umum & Utama',
              subjects: [{ code: 'ARB', name: 'Bahasa Arab' }],
            },
          ],
        },
        {
          id: 'g9',
          name: 'Kelas 9',
          level: 9,
          curriculumName: 'Kurikulum Merdeka',
          subjectGroups: [
            {
              label: 'Umum & Utama',
              subjects: [{ code: 'FQH', name: 'Fikih Ibadah' }],
            },
          ],
        },
      ],
      extracurriculars: [
        {
          id: 'ex1',
          name: 'Pramuka Persis',
          description: 'Pembinaan kemandirian dan kepanduan santri.',
        },
        {
          id: 'ex2',
          name: 'Hadroh & Marawis',
          description: 'Seni musik islami santri.',
        },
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
    ...overrides,
  }
}

function mockMatchMedia(reduced: boolean) {
  Object.defineProperty(window, 'matchMedia', {
    writable: true,
    value: vi.fn().mockImplementation((query: string) => ({
      matches: reduced && query.includes('prefers-reduced-motion'),
      media: query,
      onchange: null,
      addListener: vi.fn(),
      removeListener: vi.fn(),
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      dispatchEvent: vi.fn(),
    })),
  })
}

describe('Portal Landing Components', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    mockMatchMedia(false)
  })

  afterEach(() => {
    vi.restoreAllMocks()
    vi.useRealTimers()
  })

  describe('LandingGravityStage', () => {
    it('renders static pill layout with zero RAF calls when prefers-reduced-motion is reduce', () => {
      mockMatchMedia(true)
      const rafSpy = vi
        .spyOn(window, 'requestAnimationFrame')
        .mockImplementation(() => 1)

      const wrapper = mount(LandingGravityStage, {
        props: {
          pills: ["Tahfidz Al-Qur'an", 'Kurikulum Merdeka', '188 Santri Aktif'],
        },
      })

      expect(rafSpy).not.toHaveBeenCalled()
      expect(wrapper.find('[data-reduced-motion="true"]').exists()).toBe(true)
      expect(wrapper.text()).toContain("Tahfidz Al-Qur'an")
      expect(wrapper.text()).toContain('Kurikulum Merdeka')
      expect(
        wrapper.find('.gravity-stage').attributes('style') ?? '',
      ).not.toContain('touch-action: none')
    })

    it('keeps touch-action: none only on .gravity-pill and supports Jatuhkan ulang', async () => {
      const rafSpy = vi
        .spyOn(window, 'requestAnimationFrame')
        .mockImplementation(() => 1)

      const wrapper = mount(LandingGravityStage, {
        props: {
          pills: ['Tahfidz', 'Kurikulum Merdeka'],
        },
      })

      const stage = wrapper.get('.gravity-stage')
      expect(stage.attributes('style') ?? '').not.toContain(
        'touch-action: none',
      )

      const pill = wrapper.get('.gravity-pill')
      expect(pill.classes()).toContain('gravity-pill')

      const callsBefore = rafSpy.mock.calls.length
      const resetButton = wrapper
        .findAll('button')
        .find((button) => button.text().includes('Jatuhkan ulang'))
      expect(resetButton).toBeDefined()
      await resetButton!.trigger('click')
      expect(rafSpy.mock.calls.length).toBeGreaterThan(callsBefore)
    })

    it('clamps pill width inside narrow stage bounds for very long pill text', async () => {
      vi.spyOn(window, 'requestAnimationFrame').mockImplementation(() => 1)
      const longLabel =
        'Program Tahfidz Al-Quran dan Pembinaan Bahasa Arab Intensif Madrasah'
      const wrapper = mount(LandingGravityStage, {
        props: {
          pills: [longLabel],
        },
      })

      const stage = wrapper.get('.gravity-stage').element
      Object.defineProperty(stage, 'clientWidth', {
        configurable: true,
        value: 260,
      })

      const resetButton = wrapper
        .findAll('button')
        .find((button) => button.text().includes('Jatuhkan ulang'))
      await resetButton!.trigger('click')

      const pill = wrapper.get('.gravity-pill')
      const style = pill.attributes('style') ?? ''
      const widthMatch = /width:\s*([\d.]+)px/.exec(style)
      expect(widthMatch).not.toBeNull()
      expect(Number(widthMatch![1])).toBeLessThanOrEqual(244)
    })
  })

  describe('LandingProfileSection', () => {
    it('hides optional editorial blocks completely when editorial fields are null or empty', () => {
      const profile = makeProfile()
      const wrapper = mount(LandingProfileSection, {
        props: {
          editorial: profile.editorial,
          identity: profile.identity,
          academic: profile.academic,
          hr: profile.hr,
        },
      })

      expect(wrapper.text()).not.toContain('Sambutan Kepala Madrasah')
      expect(wrapper.text()).not.toContain('Visi & Misi')
      expect(wrapper.text()).not.toContain('Sejarah Madrasah')
      expect(wrapper.text()).not.toContain('Akreditasi')
      expect(wrapper.text()).not.toContain('Program Unggulan')
      expect(wrapper.text()).not.toContain('Jam Layanan')
      expect(wrapper.text()).toContain('121232050045')
      expect(wrapper.text()).toContain('Ustadz Ahmad Fauzi')
    })

    it('renders editorial blocks and principal photo when populated', () => {
      const profile = makeProfile()
      profile.editorial.about = {
        principalGreetingTitle: 'Sambutan Kepala Madrasah',
        principalGreetingBody: 'Selamat datang di MTs Persis 241 Al-Ikhlash.',
        principalPhotoFileId: '22222222-2222-4222-8222-222222222222',
        history: 'Berdiri untuk membina generasi tafaqquh fiddin.',
        vision: 'Menjadi madrasah unggul berakhlak karimah.',
        missions: [
          'Menyelenggarakan tahfidz terstruktur.',
          'Menguatkan sains.',
        ],
        accreditation: {
          grade: 'A',
          certificateNumber: 'SK-123/BAN-SM/2025',
          year: 2025,
        },
        serviceHours: 'Senin - Jumat, 07.30 - 15.00 WIB',
      }
      profile.editorial.highlights = [
        {
          title: 'Tahfidz Terjadwal',
          description: 'Setoran hafalan harian dengan pembimbing.',
        },
      ]

      const wrapper = mount(LandingProfileSection, {
        props: {
          editorial: profile.editorial,
          identity: profile.identity,
          academic: profile.academic,
          hr: profile.hr,
          mediaUrlBase: '/portal/school-profile/media',
        },
      })

      expect(wrapper.text()).toContain('Sambutan Kepala Madrasah')
      expect(wrapper.text()).toContain(
        'Menjadi madrasah unggul berakhlak karimah.',
      )
      expect(wrapper.text()).toContain(
        'Berdiri untuk membina generasi tafaqquh fiddin.',
      )
      expect(wrapper.text()).toContain('SK-123/BAN-SM/2025')
      expect(wrapper.text()).toContain('Tahfidz Terjadwal')
      expect(wrapper.text()).toContain('Senin - Jumat, 07.30 - 15.00 WIB')
      const photo = wrapper.find('img[alt*="Kepala Madrasah"]')
      expect(photo.exists()).toBe(true)
      expect(photo.attributes('src')).toBe(
        '/portal/school-profile/media/22222222-2222-4222-8222-222222222222',
      )
    })
  })

  describe('LandingMetricsBand', () => {
    it('omits any metric slice whose upstream data is null without displaying fake zeros', () => {
      const profile = makeProfile({
        student: null,
        hr: null,
      })

      const wrapper = mount(LandingMetricsBand, {
        props: {
          student: profile.student,
          hr: profile.hr,
          academic: profile.academic,
        },
      })

      expect(wrapper.text()).not.toContain('Santri aktif')
      expect(wrapper.text()).not.toContain('Guru pendidik')
      expect(wrapper.text()).toContain('Rombel aktif')
      expect(wrapper.text()).toContain('Mata pelajaran')
      expect(wrapper.text()).toContain('Ekstrakurikuler')
    })

    it('renders nothing when all upstream metric slices are null', () => {
      const wrapper = mount(LandingMetricsBand, {
        props: {
          student: null,
          hr: null,
          academic: null,
        },
      })

      expect(wrapper.findAll('button')).toHaveLength(0)
    })
  })

  describe('LandingCurriculumSection', () => {
    it('switches between Kelas 7, Kelas 8, Kelas 9, and Ekstrakurikuler and filters by keyword', async () => {
      const profile = makeProfile()
      const wrapper = mount(LandingCurriculumSection, {
        props: {
          academic: profile.academic,
          loading: false,
          error: false,
        },
      })

      expect(wrapper.text()).toContain('Matematika')
      expect(wrapper.text()).not.toContain('Bahasa Arab')

      const grade8Tab = wrapper
        .findAll('button[role="tab"]')
        .find((button) => button.text().includes('Kelas 8'))
      expect(grade8Tab).toBeDefined()
      await grade8Tab!.trigger('click')
      expect(wrapper.text()).toContain('Bahasa Arab')

      const grade9Tab = wrapper
        .findAll('button[role="tab"]')
        .find((button) => button.text().includes('Kelas 9'))
      await grade9Tab!.trigger('click')
      expect(wrapper.text()).toContain('Fikih Ibadah')

      const ekstraTab = wrapper
        .findAll('button[role="tab"]')
        .find((button) => button.text().includes('Ekstrakurikuler'))
      await ekstraTab!.trigger('click')
      expect(wrapper.text()).toContain('Pramuka Persis')
      expect(wrapper.text()).toContain('Hadroh & Marawis')

      await wrapper.get('input[type="search"]').setValue('Hadroh')
      expect(wrapper.text()).toContain('Hadroh & Marawis')
      expect(wrapper.text()).not.toContain('Pramuka Persis')
    })

    it('renders honest empty and error states with retry button', async () => {
      const emptyWrapper = mount(LandingCurriculumSection, {
        props: {
          academic: null,
          loading: false,
          error: false,
        },
      })
      expect(emptyWrapper.text()).toContain('Data kurikulum belum tersedia')

      const errorWrapper = mount(LandingCurriculumSection, {
        props: {
          academic: null,
          loading: false,
          error: true,
        },
      })
      const retryButton = errorWrapper
        .findAll('button')
        .find((button) => button.text().includes('Muat ulang'))
      expect(retryButton).toBeDefined()
      await retryButton!.trigger('click')
      expect(errorWrapper.emitted('retry')).toBeTruthy()
    })
  })

  describe('LandingSearchModal', () => {
    it('filters live snapshot locally, calls debounced search API, and closes on Escape', async () => {
      vi.useFakeTimers()
      const searchSpy = vi.spyOn(landingApi, 'search').mockResolvedValue({
        posts: [
          {
            id: 'p1',
            type: 'BERITA',
            title: 'Santri Juara Olimpiade Sains',
            slug: 'santri-juara-olimpiade',
            summary: 'Prestasi tingkat kabupaten.',
            coverImageUrl: null,
            coverAltText: null,
            category: null,
            authorName: 'Admin',
            publishedAt: '2026-12-01T00:00:00.000Z',
            isPinned: false,
            tags: [],
          },
        ],
        pages: [],
        agendas: [],
        albums: [],
      })

      const wrapper = mount(LandingSearchModal, {
        props: {
          open: true,
          profile: makeProfile(),
        },
        global: {
          stubs: { RouterLink: RouterLinkStub },
        },
      })

      await wrapper.get('input[type="search"]').setValue('Matematika')
      expect(wrapper.text()).toContain('Matematika')

      await wrapper.get('input[type="search"]').setValue('Olimpiade')
      vi.advanceTimersByTime(300)
      await flushPromises()

      expect(searchSpy).toHaveBeenCalledWith('Olimpiade')
      expect(wrapper.text()).toContain('Santri Juara Olimpiade Sains')

      await wrapper.get('[role="dialog"]').trigger('keydown', { key: 'Escape' })
      expect(wrapper.emitted('close')).toBeTruthy()
    })

    it('traps Tab and Shift+Tab inside LandingSearchModal', async () => {
      const router = createRouter({
        history: createMemoryHistory(),
        routes: [
          { path: '/', component: { template: '<div />' } },
          { path: '/news', component: { template: '<div />' } },
          { path: '/announcements', component: { template: '<div />' } },
          { path: '/agenda', component: { template: '<div />' } },
          { path: '/gallery', component: { template: '<div />' } },
        ],
      })
      await router.push('/')
      await router.isReady()

      const wrapper = mount(LandingSearchModal, {
        attachTo: document.body,
        props: {
          open: true,
          profile: makeProfile(),
        },
        global: {
          plugins: [router],
        },
      })
      await flushPromises()

      const links = wrapper.findAll('a[href]')
      const lastFocusable = links[links.length - 1]
      const firstFocusable = wrapper.get('button[aria-label="Tutup pencarian"]')
      expect(lastFocusable).toBeDefined()

      ;(lastFocusable.element as HTMLElement).focus()
      window.dispatchEvent(
        new KeyboardEvent('keydown', { key: 'Tab', cancelable: true }),
      )
      expect(document.activeElement).toBe(firstFocusable.element)
      ;(firstFocusable.element as HTMLElement).focus()
      window.dispatchEvent(
        new KeyboardEvent('keydown', {
          key: 'Tab',
          shiftKey: true,
          cancelable: true,
        }),
      )
      expect(document.activeElement).toBe(lastFocusable.element)
      wrapper.unmount()
    })

    it('traps Tab and Shift+Tab inside LandingMenuModal', async () => {
      const router = createRouter({
        history: createMemoryHistory(),
        routes: [
          { path: '/', component: { template: '<div />' } },
          { path: '/news', component: { template: '<div />' } },
          { path: '/articles', component: { template: '<div />' } },
          { path: '/announcements', component: { template: '<div />' } },
          { path: '/agenda', component: { template: '<div />' } },
          { path: '/gallery', component: { template: '<div />' } },
        ],
      })
      await router.push('/')
      await router.isReady()

      const wrapper = mount(LandingMenuModal, {
        attachTo: document.body,
        props: {
          open: true,
          navItems: [],
          identity: makeProfile().identity,
        },
        global: {
          plugins: [router],
        },
      })
      await flushPromises()

      const links = wrapper.findAll('a[href]')
      const lastFocusable = links[links.length - 1]
      const firstFocusable = wrapper.get(
        'button[aria-label="Tutup menu navigasi"]',
      )
      expect(lastFocusable).toBeDefined()

      ;(lastFocusable.element as HTMLElement).focus()
      window.dispatchEvent(
        new KeyboardEvent('keydown', { key: 'Tab', cancelable: true }),
      )
      expect(document.activeElement).toBe(firstFocusable.element)
      ;(firstFocusable.element as HTMLElement).focus()
      window.dispatchEvent(
        new KeyboardEvent('keydown', {
          key: 'Tab',
          shiftKey: true,
          cancelable: true,
        }),
      )
      expect(document.activeElement).toBe(lastFocusable.element)
      wrapper.unmount()
    })
  })

  describe('LandingContactSection', () => {
    it('copies address with aria-live confirmation and loads OpenStreetMap iframe only on click', async () => {
      const writeText = vi.fn().mockResolvedValue(undefined)
      Object.defineProperty(navigator, 'clipboard', {
        configurable: true,
        value: { writeText },
      })

      const profile = makeProfile()
      const wrapper = mount(LandingContactSection, {
        props: {
          identity: profile.identity,
          serviceHours: 'Senin - Jumat, 07.30 - 15.00 WIB',
        },
      })

      expect(wrapper.find('iframe').exists()).toBe(false)

      const copyButton = wrapper
        .findAll('button')
        .find((button) => button.text().includes('Salin alamat'))
      expect(copyButton).toBeDefined()
      await copyButton!.trigger('click')
      await flushPromises()

      expect(writeText).toHaveBeenCalledWith(
        'Jl. Raya Al-Ikhlash No. 241, Garut, Jawa Barat',
      )
      expect(wrapper.get('[aria-live="polite"]').text()).toContain('disalin')

      const mapButton = wrapper
        .findAll('button')
        .find((button) => button.text().includes('Muat peta interaktif'))
      expect(mapButton).toBeDefined()
      await mapButton!.trigger('click')

      const iframe = wrapper.find('iframe')
      expect(iframe.exists()).toBe(true)
      expect(iframe.attributes('src')).toContain('openstreetmap.org')
    })

    it('renders website as plain text instead of PPDB fallback when scheme is missing or invalid', () => {
      const profile = makeProfile()
      profile.identity!.website = 'mts241alikhlash.sch.id'

      const plainWrapper = mount(LandingContactSection, {
        props: {
          identity: profile.identity,
          serviceHours: null,
        },
      })

      const siteRow = plainWrapper
        .findAll('.contact-detail-row')
        .find((row) => row.find('dt').text() === 'Situs')
      expect(siteRow).toBeDefined()
      expect(siteRow!.find('dd').text()).toBe('mts241alikhlash.sch.id')
      expect(siteRow!.find('a').exists()).toBe(false)
      expect(
        plainWrapper
          .find('a[href*="admission.mts241alikhlash.sch.id"]')
          .exists(),
      ).toBe(false)

      profile.identity!.website = 'https://mts241alikhlash.sch.id'
      const linkWrapper = mount(LandingContactSection, {
        props: {
          identity: profile.identity,
          serviceHours: null,
        },
      })
      expect(
        linkWrapper.find('a[href="https://mts241alikhlash.sch.id/"]').exists(),
      ).toBe(true)
    })
  })

  describe('HomeView & LandingHeader brand integrity', () => {
    it('renders HomeView with draftOverride and custom mediaUrlBase without em dashes', async () => {
      vi.spyOn(homepageService, 'fetchPublic').mockResolvedValue()
      const draft = makeProfile()
      const wrapper = mount(HomeView, {
        props: {
          draftOverride: draft,
          mediaUrlBase: '/portal/school-profile/media',
        },
        global: {
          stubs: { RouterLink: RouterLinkStub },
        },
      })
      await flushPromises()

      const heroImages = wrapper.findAll('img')
      expect(heroImages[0]?.attributes('src')).toBe('/hero/baiat.webp')
      expect(heroImages[0]?.attributes('fetchpriority')).toBe('high')
      expect(heroImages[0]?.attributes('loading')).toBeUndefined()
      expect(wrapper.text()).not.toContain('—')
      expect(wrapper.text()).toContain('Daftar Santri Baru')
      expect(wrapper.text()).toContain(
        'Bergabung bersama keluarga besar MTs Persis 241 Al-Ikhlash',
      )
    })

    it('renders LandingHeader without technical Portal 241 label and with labeled Menu control', () => {
      const wrapper = mount(LandingHeader, {
        props: {
          navItems: [
            { id: '1', label: 'Berita', href: '/news', isExternal: false },
          ],
          profile: makeProfile(),
        },
        global: {
          stubs: { RouterLink: RouterLinkStub },
        },
      })

      expect(wrapper.text()).toContain('MTs Persis 241 Al-Ikhlash')
      expect(wrapper.text()).not.toContain('Portal 241')
      expect(wrapper.text()).toContain('Menu')
    })

    it('switches hero slides with Next/Previous controls and resolves fileId via mediaUrlBase', async () => {
      const profile = makeProfile()
      const wrapper = mount(LandingHeroSection, {
        props: {
          editorial: profile.editorial,
          identity: profile.identity,
          academic: profile.academic,
          mediaUrlBase: '/portal/school-profile/media',
        },
      })

      expect(wrapper.get('img').attributes('src')).toBe('/hero/baiat.webp')
      await wrapper.get('button[aria-label="Foto berikutnya"]').trigger('click')
      expect(wrapper.get('img').attributes('src')).toBe(
        '/portal/school-profile/media/11111111-1111-4111-8111-111111111111',
      )
      await wrapper.get('button[aria-label="Foto sebelumnya"]').trigger('click')
      expect(wrapper.get('img').attributes('src')).toBe('/hero/baiat.webp')
    })

    it('renders LandingPortalFeedSection links and empty/error states', async () => {
      const wrapper = mount(LandingPortalFeedSection, {
        props: {
          loading: false,
          unavailable: false,
          sections: [
            {
              key: 'berita',
              displayOrder: 1,
              kind: 'post',
              items: [
                {
                  id: 'b1',
                  type: 'BERITA',
                  title: 'Berita Utama',
                  slug: 'berita-utama',
                  summary: 'Ringkasan berita utama.',
                  coverImageUrl: null,
                  coverAltText: null,
                  category: null,
                  authorName: 'Admin',
                  publishedAt: '2026-12-01T00:00:00.000Z',
                  isPinned: false,
                  tags: [],
                },
              ],
            },
          ],
        },
        global: {
          stubs: { RouterLink: RouterLinkStub },
        },
      })

      expect(wrapper.text()).toContain('Berita Utama')
      expect(
        wrapper
          .findAllComponents(RouterLinkStub)
          .some((link) => link.props('to') === '/news/berita-utama'),
      ).toBe(true)

      const errorWrapper = mount(LandingPortalFeedSection, {
        props: {
          loading: false,
          unavailable: true,
          sections: [],
        },
        global: {
          stubs: { RouterLink: RouterLinkStub },
        },
      })
      await errorWrapper.get('button').trigger('click')
      expect(errorWrapper.emitted('retry')).toBeTruthy()
    })

    it('renders PublicLayout skip link and omits LandingCtaSection on non-home subpages', async () => {
      vi.spyOn(navigationService, 'fetchPublic').mockResolvedValue()
      vi.spyOn(landingApi, 'getSchoolProfile').mockResolvedValue(makeProfile())

      const router = createRouter({
        history: createMemoryHistory(),
        routes: [
          {
            path: '/',
            component: PublicLayout,
            children: [
              {
                path: '',
                name: 'portal-home',
                component: { template: '<div>Home</div>' },
                meta: { fullBleed: true },
              },
              {
                path: 'news',
                name: 'public-news',
                component: {
                  template: '<div data-test="subpage">Subpage</div>',
                },
              },
              {
                path: 'articles',
                name: 'public-articles',
                component: { template: '<div>Articles</div>' },
              },
              {
                path: 'announcements',
                name: 'public-announcements',
                component: { template: '<div>Announcements</div>' },
              },
              {
                path: 'agenda',
                name: 'public-agenda',
                component: { template: '<div>Agenda</div>' },
              },
              {
                path: 'gallery',
                name: 'public-gallery',
                component: { template: '<div>Gallery</div>' },
              },
            ],
          },
        ],
      })
      await router.push('/news')
      await router.isReady()

      const wrapper = mount(PublicLayout, {
        global: {
          plugins: [router],
        },
      })
      await flushPromises()

      expect(wrapper.find('a[href="#main-content"]').text()).toBe(
        'Langsung ke isi halaman',
      )
      expect(wrapper.get('main#main-content').classes()).toContain('max-w-5xl')
      expect(wrapper.text()).not.toContain(
        'Bergabung bersama keluarga besar MTs Persis 241 Al-Ikhlash',
      )

      await router.push('/')
      await flushPromises()
      expect(wrapper.get('main#main-content').classes()).not.toContain(
        'max-w-5xl',
      )
    })

    it('does not load public school profile or show public loading/error in draft mode when draftOverride is null', async () => {
      vi.spyOn(homepageService, 'fetchPublic').mockResolvedValue()
      const store = useSchoolProfileStore()
      const loadSpy = vi.spyOn(store, 'load').mockResolvedValue(null)
      store.error = true

      const wrapper = mount(HomeView, {
        props: {
          mode: 'draft',
          draftOverride: null,
        },
        global: {
          stubs: { RouterLink: RouterLinkStub },
        },
      })
      await flushPromises()

      expect(loadSpy).not.toHaveBeenCalled()
      expect(wrapper.text()).not.toContain(
        'Profil madrasah sedang tidak dapat dimuat.',
      )
    })
  })
})
