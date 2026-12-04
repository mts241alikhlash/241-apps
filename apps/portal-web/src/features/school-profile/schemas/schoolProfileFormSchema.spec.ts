import { describe, expect, it } from 'vitest'
import {
  schoolProfileFormSchema,
  toDraftPayload,
  toFormValues,
} from './schoolProfileFormSchema'
import type { SchoolProfileEditorial } from '../types'

function makeEditorial(
  overrides: Partial<SchoolProfileEditorial> = {},
): SchoolProfileEditorial {
  return {
    hero: {
      headline: 'Judul Madrasah',
      description: 'Deskripsi singkat madrasah.',
      primaryCtaLabel: 'Daftar Sekarang',
      primaryCtaUrl: 'https://admission.mts241alikhlash.sch.id',
      slides: [
        {
          fileId: null,
          builtInSrc: '/hero/baiat.webp',
          title: 'Slide Satu',
          caption: 'Keterangan slide.',
          alt: 'Alt slide',
        },
      ],
    },
    about: {
      principalGreetingTitle: 'Sambutan',
      principalGreetingBody: 'Assalamualaikum.',
      principalPhotoFileId: null,
      history: 'Sejarah berdiri.',
      vision: 'Visi madrasah.',
      missions: ['Misi pertama'],
      accreditation: {
        grade: 'A',
        certificateNumber: 'SK-01',
        year: 2025,
      },
      serviceHours: 'Senin - Jumat',
    },
    highlights: [
      {
        title: 'Tahfidz',
        description: 'Program hafalan.',
      },
    ],
    gravityPills: ['Tahfidz'],
    ...overrides,
  }
}

describe('schoolProfileFormSchema', () => {
  it('accepts safe relative or http/https CTA URLs and rejects unsafe URLs', () => {
    const validRelative = toFormValues(makeEditorial())
    validRelative.hero.primaryCtaUrl = '/ppdb'
    expect(schoolProfileFormSchema.safeParse(validRelative).success).toBe(true)

    const validHttps = toFormValues(makeEditorial())
    validHttps.hero.primaryCtaUrl = 'https://admission.mts241alikhlash.sch.id'
    expect(schoolProfileFormSchema.safeParse(validHttps).success).toBe(true)

    for (const badUrl of [
      'javascript:alert(1)',
      '//evil.example.com/phish',
      'https://ok.example.com\nheader:bad',
      'not a url',
    ]) {
      const invalid = toFormValues(makeEditorial())
      invalid.hero.primaryCtaUrl = badUrl
      const parsed = schoolProfileFormSchema.safeParse(invalid)
      expect(parsed.success).toBe(false)
    }
  })

  it('validates partial accreditation and serializes completely blank accreditation as null', () => {
    const partial = toFormValues(makeEditorial())
    partial.about.accreditation = {
      grade: '',
      certificateNumber: 'SK-123',
      year: '',
    }
    const partialResult = schoolProfileFormSchema.safeParse(partial)
    expect(partialResult.success).toBe(false)
    if (!partialResult.success) {
      expect(partialResult.error.issues[0]?.message).toBe(
        'Peringkat akreditasi wajib diisi.',
      )
    }

    const badYear = toFormValues(makeEditorial())
    badYear.about.accreditation = {
      grade: 'A',
      certificateNumber: '',
      year: '1899',
    }
    const yearResult = schoolProfileFormSchema.safeParse(badYear)
    expect(yearResult.success).toBe(false)

    const emptyAcc = toFormValues(makeEditorial())
    emptyAcc.about.accreditation = {
      grade: '   ',
      certificateNumber: '  ',
      year: '',
    }
    expect(schoolProfileFormSchema.safeParse(emptyAcc).success).toBe(true)
    expect(toDraftPayload(emptyAcc).about.accreditation).toBeNull()
  })

  it('trims fields, turns blank optional strings into null, and drops empty missions and pills', () => {
    const form = toFormValues(makeEditorial())
    form.hero.headline = '  Judul Baru  '
    if (form.hero.slides[0]) {
      form.hero.slides[0].caption = '   '
    }
    form.about.principalGreetingTitle = '   '
    form.about.principalGreetingBody = ''
    form.about.history = '  Sejarah  '
    form.about.vision = '   '
    form.about.missions = ['  Misi A  ', '   ']
    form.about.serviceHours = '   '
    form.gravityPills = ['  Kapsul 1  ', '  ']

    const payload = toDraftPayload(form)
    expect(payload.hero.headline).toBe('Judul Baru')
    expect(payload.hero.slides[0]?.caption).toBe('')
    expect(payload.about.principalGreetingTitle).toBeNull()
    expect(payload.about.principalGreetingBody).toBeNull()
    expect(payload.about.history).toBe('Sejarah')
    expect(payload.about.vision).toBeNull()
    expect(payload.about.missions).toEqual(['Misi A'])
    expect(payload.about.serviceHours).toBeNull()
    expect(payload.gravityPills).toEqual(['Kapsul 1'])
  })
})
