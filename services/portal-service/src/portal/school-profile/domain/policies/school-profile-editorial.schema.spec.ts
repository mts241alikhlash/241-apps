import {
  DEFAULT_SCHOOL_PROFILE_EDITORIAL,
  extractEditorialFileIds,
  mergeEditorialWithDefaults,
  schoolProfileEditorialSchema,
} from './school-profile-editorial.schema.js'

const SLIDE_FILE_1 = '11111111-1111-4111-8111-111111111111'
const SLIDE_FILE_2 = '22222222-2222-4222-8222-222222222222'
const PRINCIPAL_FILE = '33333333-3333-4333-8333-333333333333'

const EXPECTED_HERO_PATHS = [
  '/hero/baiat.webp',
  '/hero/tahfidz.webp',
  '/hero/mabit-rg.webp',
  '/hero/mabit-ug.webp',
  '/hero/rapat-orangtua.webp',
  '/hero/inhouse-training.webp',
  '/hero/rapat-evaluasi.webp',
]

describe('schoolProfileEditorialSchema', () => {
  it('fills the 7 real hero slides and leaves optional editorial fields unfabricated when published is null', () => {
    const merged = mergeEditorialWithDefaults(null)

    expect(merged.hero.slides.map((s) => s.builtInSrc)).toEqual(
      EXPECTED_HERO_PATHS,
    )
    expect(merged.about).toEqual({
      principalGreetingTitle: null,
      principalGreetingBody: null,
      principalPhotoFileId: null,
      history: null,
      vision: null,
      missions: [],
      accreditation: null,
      serviceHours: null,
    })
    expect(merged.highlights).toEqual([])
    expect(merged.gravityPills).toEqual([])
    expect(JSON.stringify(DEFAULT_SCHOOL_PROFILE_EDITORIAL)).not.toContain('—')
  })

  it('returns an isolated clone from mergeEditorialWithDefaults', () => {
    const first = mergeEditorialWithDefaults(null)
    first.about.missions.push('Mutasi')

    const second = mergeEditorialWithDefaults(null)
    expect(second.about.missions).toEqual([])
  })

  it('merges partial stored fields over defaults without fabricating omitted optional fields', () => {
    const merged = mergeEditorialWithDefaults({
      hero: { headline: 'Madrasah Unggul Berakhlak' },
      about: { vision: 'Terwujudnya generasi Qurani.' },
    })

    expect(merged.hero.headline).toBe('Madrasah Unggul Berakhlak')
    expect(merged.hero.slides).toHaveLength(7)
    expect(merged.about.vision).toBe('Terwujudnya generasi Qurani.')
    expect(merged.about.history).toBeNull()
    expect(merged.about.missions).toEqual([])
  })

  it('accepts a valid full editorial payload and normalizes blank nullable strings to null', () => {
    const parsed = schoolProfileEditorialSchema.parse({
      hero: {
        headline: '  Ilmu syariah, akhlak, dan sains.  ',
        description: '  Deskripsi madrasah.  ',
        primaryCtaLabel: 'Daftar Santri Baru',
        primaryCtaUrl: 'https://admission.mts241alikhlash.sch.id',
        slides: [
          {
            fileId: SLIDE_FILE_1,
            builtInSrc: null,
            title: 'Kegiatan Santri',
            caption: 'Pembelajaran terpadu.',
            alt: 'Santri belajar di kelas',
          },
        ],
      },
      about: {
        principalGreetingTitle: '   ',
        principalGreetingBody: 'Assalamu alaikum.',
        principalPhotoFileId: PRINCIPAL_FILE,
        history: '',
        vision: 'Menjadi madrasah unggul.',
        missions: ['Membina akhlak karimah'],
        accreditation: {
          grade: 'A',
          certificateNumber: '   ',
          year: 2024,
        },
        serviceHours: 'Senin - Jumat, 07.00 - 14.00 WIB',
      },
      highlights: [
        {
          title: 'Tahfidz',
          description: 'Program hafalan Al-Quran.',
        },
      ],
      gravityPills: ['Tahfidz', 'Kurikulum Merdeka'],
    })

    expect(parsed.hero.headline).toBe('Ilmu syariah, akhlak, dan sains.')
    expect(parsed.about.principalGreetingTitle).toBeNull()
    expect(parsed.about.history).toBeNull()
    expect(parsed.about.accreditation).toEqual({
      grade: 'A',
      certificateNumber: null,
      year: 2024,
    })
  })

  it.each([
    'https://admission.mts241alikhlash.sch.id',
    'http://localhost:5175/daftar',
    '/news',
    '/',
  ])('accepts safe primaryCtaUrl %s', (primaryCtaUrl) => {
    const payload = {
      ...DEFAULT_SCHOOL_PROFILE_EDITORIAL,
      hero: {
        ...DEFAULT_SCHOOL_PROFILE_EDITORIAL.hero,
        primaryCtaUrl,
      },
    }

    expect(schoolProfileEditorialSchema.safeParse(payload).success).toBe(true)
  })

  it.each([
    'javascript:alert(1)',
    'JAVASCRIPT:alert(1)',
    'data:text/html,<script>alert(1)</script>',
    '//evil.example.com/redirect',
    'ftp://files.example.com',
    'not a url',
  ])('rejects unsafe primaryCtaUrl %s', (primaryCtaUrl) => {
    const payload = {
      ...DEFAULT_SCHOOL_PROFILE_EDITORIAL,
      hero: {
        ...DEFAULT_SCHOOL_PROFILE_EDITORIAL.hero,
        primaryCtaUrl,
      },
    }

    expect(schoolProfileEditorialSchema.safeParse(payload).success).toBe(false)
  })

  it.each([
    '/images/baiat.webp',
    '/hero/../etc/passwd',
    '/hero/sub/baiat.webp',
    'https://example.com/hero/baiat.webp',
    '/etc/passwd',
  ])('rejects builtInSrc outside /hero/ paths: %s', (builtInSrc) => {
    const payload = {
      ...DEFAULT_SCHOOL_PROFILE_EDITORIAL,
      hero: {
        ...DEFAULT_SCHOOL_PROFILE_EDITORIAL.hero,
        slides: [
          {
            fileId: null,
            builtInSrc,
            title: 'Foto',
            caption: 'Keterangan',
            alt: 'Deskripsi foto',
          },
        ],
      },
    }

    expect(schoolProfileEditorialSchema.safeParse(payload).success).toBe(false)
  })

  it('rejects invalid UUIDs in hero slide fileId and about.principalPhotoFileId', () => {
    const badSlidePayload = {
      ...DEFAULT_SCHOOL_PROFILE_EDITORIAL,
      hero: {
        ...DEFAULT_SCHOOL_PROFILE_EDITORIAL.hero,
        slides: [
          {
            fileId: 'not-a-uuid',
            builtInSrc: null,
            title: 'Foto',
            caption: 'Keterangan',
            alt: 'Deskripsi foto',
          },
        ],
      },
    }
    const badPrincipalPayload = {
      ...DEFAULT_SCHOOL_PROFILE_EDITORIAL,
      about: {
        ...DEFAULT_SCHOOL_PROFILE_EDITORIAL.about,
        principalPhotoFileId: 'bad-uuid',
      },
    }

    expect(
      schoolProfileEditorialSchema.safeParse(badSlidePayload).success,
    ).toBe(false)
    expect(
      schoolProfileEditorialSchema.safeParse(badPrincipalPayload).success,
    ).toBe(false)
  })

  it('rejects a hero slide with neither fileId nor builtInSrc', () => {
    const payload = {
      ...DEFAULT_SCHOOL_PROFILE_EDITORIAL,
      hero: {
        ...DEFAULT_SCHOOL_PROFILE_EDITORIAL.hero,
        slides: [
          {
            fileId: null,
            builtInSrc: null,
            title: 'Foto',
            caption: 'Keterangan',
            alt: 'Deskripsi foto',
          },
        ],
      },
    }

    expect(schoolProfileEditorialSchema.safeParse(payload).success).toBe(false)
  })

  it('rejects more than 10 hero slides or more than 8 highlights', () => {
    const tooManySlides = {
      ...DEFAULT_SCHOOL_PROFILE_EDITORIAL,
      hero: {
        ...DEFAULT_SCHOOL_PROFILE_EDITORIAL.hero,
        slides: Array.from({ length: 11 }, () => ({
          ...DEFAULT_SCHOOL_PROFILE_EDITORIAL.hero.slides[0],
        })),
      },
    }
    const tooManyHighlights = {
      ...DEFAULT_SCHOOL_PROFILE_EDITORIAL,
      highlights: Array.from({ length: 9 }, (_, i) => ({
        title: `Program ${i}`,
        description: 'Deskripsi program.',
      })),
    }

    expect(schoolProfileEditorialSchema.safeParse(tooManySlides).success).toBe(
      false,
    )
    expect(
      schoolProfileEditorialSchema.safeParse(tooManyHighlights).success,
    ).toBe(false)
  })
})

describe('extractEditorialFileIds', () => {
  it('collects unique non-null UUIDs across hero.slides[].fileId and about.principalPhotoFileId', () => {
    const ids = extractEditorialFileIds({
      ...DEFAULT_SCHOOL_PROFILE_EDITORIAL,
      hero: {
        ...DEFAULT_SCHOOL_PROFILE_EDITORIAL.hero,
        slides: [
          {
            fileId: SLIDE_FILE_1,
            builtInSrc: null,
            title: 'Slide 1',
            caption: 'Keterangan 1',
            alt: 'Alt 1',
          },
          {
            fileId: null,
            builtInSrc: '/hero/baiat.webp',
            title: 'Slide Bawaan',
            caption: 'Keterangan 2',
            alt: 'Alt 2',
          },
          {
            fileId: SLIDE_FILE_2,
            builtInSrc: null,
            title: 'Slide 3',
            caption: 'Keterangan 3',
            alt: 'Alt 3',
          },
          {
            fileId: SLIDE_FILE_1,
            builtInSrc: null,
            title: 'Slide Duplikat',
            caption: 'Keterangan 4',
            alt: 'Alt 4',
          },
        ],
      },
      about: {
        ...DEFAULT_SCHOOL_PROFILE_EDITORIAL.about,
        principalPhotoFileId: SLIDE_FILE_1,
      },
    })

    expect(ids).toEqual([SLIDE_FILE_1, SLIDE_FILE_2])

    const withDistinctPrincipal = extractEditorialFileIds({
      ...DEFAULT_SCHOOL_PROFILE_EDITORIAL,
      hero: {
        ...DEFAULT_SCHOOL_PROFILE_EDITORIAL.hero,
        slides: [
          {
            fileId: SLIDE_FILE_1,
            builtInSrc: null,
            title: 'Slide 1',
            caption: 'Keterangan 1',
            alt: 'Alt 1',
          },
        ],
      },
      about: {
        ...DEFAULT_SCHOOL_PROFILE_EDITORIAL.about,
        principalPhotoFileId: PRINCIPAL_FILE,
      },
    })

    expect(withDistinctPrincipal).toEqual([SLIDE_FILE_1, PRINCIPAL_FILE])
  })

  it('returns an empty array when editorial is null or has only built-in photos', () => {
    expect(extractEditorialFileIds(null)).toEqual([])
    expect(extractEditorialFileIds(DEFAULT_SCHOOL_PROFILE_EDITORIAL)).toEqual(
      [],
    )
  })
})
