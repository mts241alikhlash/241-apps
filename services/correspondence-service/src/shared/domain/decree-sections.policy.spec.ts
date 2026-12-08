import { BadRequestException } from '@nestjs/common'
import {
  decreeSectionsSchema,
  parseDecreeSections,
} from './decree-sections.policy.js'

describe('decree-sections.policy', () => {
  it('accepts valid decree sections with considering, recalling, noticing, decisions, and copies', () => {
    const parsed = decreeSectionsSchema.parse({
      headerTitle: 'SURAT KEPUTUSAN KEPALA MADRASAH',
      aboutTitle: 'PEMBENTUKAN PANITIA',
      considering: ['Bahwa perlu dibentuk panitia.'],
      recalling: ['Undang-Undang Sisdiknas.'],
      noticing: ['Hasil rapat dewan guru.'],
      decisions: [
        { ordinal: 'KESATU', content: 'Menetapkan susunan panitia.' },
      ],
      copies: ['Arsip'],
    })

    expect(parsed.decisions).toHaveLength(1)
    expect(parsed.decisions[0]).toEqual({
      ordinal: 'KESATU',
      content: 'Menetapkan susunan panitia.',
    })
  })

  it('defaults optional lists to empty arrays while requiring headerTitle, aboutTitle, and at least one decision', () => {
    const parsed = decreeSectionsSchema.parse({
      headerTitle: 'SURAT KEPUTUSAN',
      aboutTitle: 'PENETAPAN',
      decisions: [{ ordinal: 'KESATU', content: 'Isi keputusan.' }],
    })

    expect(parsed.considering).toEqual([])
    expect(parsed.recalling).toEqual([])
    expect(parsed.noticing).toEqual([])
    expect(parsed.copies).toEqual([])

    expect(() =>
      parseDecreeSections({
        headerTitle: '',
        aboutTitle: 'PENETAPAN',
        decisions: [],
      }),
    ).toThrow(BadRequestException)
  })
})
