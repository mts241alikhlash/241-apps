import { z } from 'zod'

const HERO_SLIDE_BUILTIN_PATTERN =
  /^\/hero\/[a-z0-9_-]+\.(?:webp|png|jpe?g|avif)$/i

function isSafeCtaUrl(value: string): boolean {
  if (/[\r\n\t\\]/.test(value)) {
    return false
  }
  if (value.startsWith('/')) {
    if (value.startsWith('//')) {
      return false
    }
    try {
      const parsed = new URL(value, 'https://example.invalid')
      return parsed.origin === 'https://example.invalid'
    } catch {
      return false
    }
  }
  try {
    const parsed = new URL(value)
    return parsed.protocol === 'http:' || parsed.protocol === 'https:'
  } catch {
    return false
  }
}

const nullableText = (max: number) =>
  z
    .string()
    .trim()
    .max(max)
    .nullable()
    .transform((value) => (value && value.length > 0 ? value : null))

const heroSlideSchema = z
  .object({
    fileId: z.uuid().nullable(),
    builtInSrc: z
      .string()
      .trim()
      .regex(
        HERO_SLIDE_BUILTIN_PATTERN,
        'Path foto bawaan harus berada di bawah /hero/',
      )
      .nullable(),
    title: z.string().trim().min(1).max(100),
    caption: z.string().trim().max(240),
    alt: z.string().trim().min(1).max(200),
  })
  .strict()
  .refine(
    (slide) => slide.fileId !== null || slide.builtInSrc !== null,
    'Setiap slide harus memiliki foto unggahan atau foto bawaan',
  )

const accreditationSchema = z
  .object({
    grade: z.string().trim().min(1).max(20),
    certificateNumber: nullableText(100),
    year: z.number().int().min(1950).max(2100).nullable(),
  })
  .strict()

const highlightSchema = z
  .object({
    title: z.string().trim().min(1).max(100),
    description: z.string().trim().min(1).max(400),
  })
  .strict()

export const schoolProfileEditorialSchema = z
  .object({
    hero: z
      .object({
        headline: z.string().trim().min(1).max(160),
        description: z.string().trim().min(1).max(400),
        primaryCtaLabel: z.string().trim().min(1).max(60),
        primaryCtaUrl: z
          .string()
          .trim()
          .min(1)
          .max(300)
          .refine(
            isSafeCtaUrl,
            'URL tombol utama harus berupa path / atau URL http/https yang valid',
          ),
        slides: z.array(heroSlideSchema).max(10),
      })
      .strict(),
    about: z
      .object({
        principalGreetingTitle: nullableText(120).default(null),
        principalGreetingBody: nullableText(4000).default(null),
        principalPhotoFileId: z.uuid().nullable().default(null),
        history: nullableText(5000).default(null),
        vision: nullableText(1000).default(null),
        missions: z
          .array(z.string().trim().min(1).max(400))
          .max(20)
          .default([]),
        accreditation: accreditationSchema.nullable().default(null),
        serviceHours: nullableText(300).default(null),
      })
      .strict(),
    highlights: z.array(highlightSchema).max(8).default([]),
    gravityPills: z.array(z.string().trim().min(1).max(50)).max(16).default([]),
  })
  .strict()

export type SchoolProfileEditorialInput = z.input<
  typeof schoolProfileEditorialSchema
>
export type SchoolProfileHeroSlide = z.infer<typeof heroSlideSchema>
export type SchoolProfileAccreditation = z.infer<typeof accreditationSchema>
export type SchoolProfileHighlight = z.infer<typeof highlightSchema>
export type SchoolProfileEditorial = z.infer<
  typeof schoolProfileEditorialSchema
>

export const DEFAULT_SCHOOL_PROFILE_EDITORIAL: SchoolProfileEditorial = {
  hero: {
    headline: 'Ilmu syariah, akhlak, dan sains dalam satu keseharian madrasah.',
    description:
      'Madrasah Tsanawiyah Persis 241 Al-Ikhlash memadukan Kurikulum Merdeka dan pendidikan kepesantrenan Persis.',
    primaryCtaLabel: 'Daftar Santri Baru',
    primaryCtaUrl: 'https://admission.mts241alikhlash.sch.id',
    slides: [
      {
        fileId: null,
        builtInSrc: '/hero/baiat.webp',
        title: "Bai'at Santri",
        caption:
          'Upacara rutin tempat santri berikrar dan menumbuhkan kedisiplinan.',
        alt: "Santri berbaris khidmat dalam upacara bai'at di MTs Persis 241 Al-Ikhlash",
      },
      {
        fileId: null,
        builtInSrc: '/hero/tahfidz.webp',
        title: "Tahfidz Al-Qur'an",
        caption:
          "Program unggulan madrasah untuk mencetak generasi penghafal Al-Qur'an.",
        alt: "Santri menghafal Al-Qur'an bersama pembimbing",
      },
      {
        fileId: null,
        builtInSrc: '/hero/mabit-rg.webp',
        title: 'Mabit Rijaalul Ghad',
        caption:
          'Program pembentukan iman, takwa, dan karakter santri melalui bina malam.',
        alt: 'Santri mengikuti mabit Rijaalul Ghad',
      },
      {
        fileId: null,
        builtInSrc: '/hero/mabit-ug.webp',
        title: 'Mabit Ummahatul Ghad',
        caption:
          'Program pembentukan iman, takwa, dan karakter santri melalui bina malam.',
        alt: 'Santri mengikuti mabit Ummahatul Ghad',
      },
      {
        fileId: null,
        builtInSrc: '/hero/rapat-orangtua.webp',
        title: 'Rapat Orang Tua',
        caption: 'Madrasah dan orang tua berjalan bersama.',
        alt: 'Orang tua santri menghadiri pertemuan di madrasah',
      },
      {
        fileId: null,
        builtInSrc: '/hero/inhouse-training.webp',
        title: 'In-House Training Guru',
        caption: 'Guru terus belajar demi mutu pendidikan yang lebih baik.',
        alt: 'Guru mengikuti in-house training',
      },
      {
        fileId: null,
        builtInSrc: '/hero/rapat-evaluasi.webp',
        title: 'Rapat Evaluasi',
        caption: 'Evaluasi bersama agar pembelajaran terus membaik.',
        alt: 'Guru dan staf dalam rapat evaluasi',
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
  gravityPills: [],
}

function cloneDefaultEditorial(): SchoolProfileEditorial {
  return {
    hero: {
      ...DEFAULT_SCHOOL_PROFILE_EDITORIAL.hero,
      slides: DEFAULT_SCHOOL_PROFILE_EDITORIAL.hero.slides.map((slide) => ({
        ...slide,
      })),
    },
    about: {
      ...DEFAULT_SCHOOL_PROFILE_EDITORIAL.about,
      missions: [...DEFAULT_SCHOOL_PROFILE_EDITORIAL.about.missions],
      accreditation: DEFAULT_SCHOOL_PROFILE_EDITORIAL.about.accreditation
        ? { ...DEFAULT_SCHOOL_PROFILE_EDITORIAL.about.accreditation }
        : null,
    },
    highlights: DEFAULT_SCHOOL_PROFILE_EDITORIAL.highlights.map((item) => ({
      ...item,
    })),
    gravityPills: [...DEFAULT_SCHOOL_PROFILE_EDITORIAL.gravityPills],
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

export function mergeEditorialWithDefaults(
  stored: unknown,
): SchoolProfileEditorial {
  const defaults = cloneDefaultEditorial()
  if (!isRecord(stored)) {
    return defaults
  }

  const storedHero = isRecord(stored.hero) ? stored.hero : {}
  const storedAbout = isRecord(stored.about) ? stored.about : {}

  const candidate = {
    hero: {
      ...defaults.hero,
      ...storedHero,
      slides: Array.isArray(storedHero.slides)
        ? storedHero.slides
        : defaults.hero.slides,
    },
    about: {
      ...defaults.about,
      ...storedAbout,
    },
    highlights: Array.isArray(stored.highlights)
      ? stored.highlights
      : defaults.highlights,
    gravityPills: Array.isArray(stored.gravityPills)
      ? stored.gravityPills
      : defaults.gravityPills,
  }

  const parsed = schoolProfileEditorialSchema.safeParse(candidate)
  return parsed.success ? parsed.data : defaults
}

export function extractEditorialFileIds(editorial: unknown): string[] {
  if (!isRecord(editorial)) {
    return []
  }

  const ids = new Set<string>()
  const hero = isRecord(editorial.hero) ? editorial.hero : null
  const slides = hero && Array.isArray(hero.slides) ? hero.slides : []
  for (const slide of slides) {
    if (!isRecord(slide)) continue
    const parsedFileId = z.uuid().safeParse(slide.fileId)
    if (parsedFileId.success) {
      ids.add(parsedFileId.data.toLowerCase())
    }
  }

  const about = isRecord(editorial.about) ? editorial.about : null
  if (about) {
    const parsedPrincipalPhoto = z.uuid().safeParse(about.principalPhotoFileId)
    if (parsedPrincipalPhoto.success) {
      ids.add(parsedPrincipalPhoto.data.toLowerCase())
    }
  }

  return [...ids]
}
