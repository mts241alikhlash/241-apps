import { z } from 'zod'
import { toTypedSchema } from '@mts241alikhlash/ui/form'
import type { DecreeSections } from '../services/templatesService'

export const categoryFormSchema = toTypedSchema(
  z.object({
    name: z
      .string()
      .trim()
      .min(1, 'Nama kategori wajib diisi')
      .max(100, 'Maksimal 100 karakter'),
    code: z
      .string()
      .trim()
      .min(1, 'Kode kategori wajib diisi')
      .max(30, 'Maksimal 30 karakter'),
    defaultLayout: z.enum(['FORMAL_LETTER', 'DECREE']),
    numberPattern: z
      .string()
      .trim()
      .max(120, 'Maksimal 120 karakter')
      .default(''),
    sequencePadding: z.coerce
      .number()
      .int('Harus bilangan bulat')
      .min(1, 'Minimal 1 digit')
      .max(8, 'Maksimal 8 digit'),
    description: z
      .string()
      .trim()
      .max(300, 'Maksimal 300 karakter')
      .default(''),
    sortOrder: z.coerce
      .number()
      .int('Harus bilangan bulat')
      .min(0, 'Minimal 0')
      .max(9999, 'Maksimal 9999'),
    isActive: z.boolean().default(true),
  }),
)

export const sequenceOffsetSchema = toTypedSchema(
  z.object({
    year: z.coerce
      .number()
      .int('Tahun harus bilangan bulat')
      .min(2000, 'Tahun minimal 2000')
      .max(2100, 'Tahun maksimal 2100'),
    lastNumber: z.coerce
      .number()
      .int('Nomor urut harus bilangan bulat')
      .min(0, 'Nomor urut minimal 0')
      .max(999999, 'Nomor urut maksimal 999999'),
  }),
)

export const decreeDecisionObjectSchema = z.object({
  ordinal: z
    .string()
    .trim()
    .min(1, 'Label diktum wajib diisi')
    .max(60, 'Maksimal 60 karakter'),
  content: z
    .string()
    .trim()
    .min(1, 'Isi diktum wajib diisi')
    .max(4000, 'Maksimal 4000 karakter'),
})

export const decreeSectionsObjectSchema = z.object({
  headerTitle: z
    .string()
    .trim()
    .min(1, 'Judul SK wajib diisi')
    .max(255, 'Maksimal 255 karakter'),
  aboutTitle: z
    .string()
    .trim()
    .min(1, 'Tentang SK wajib diisi')
    .max(500, 'Maksimal 500 karakter'),
  considering: z.array(z.string().trim().min(1).max(2000)).default([]),
  recalling: z.array(z.string().trim().min(1).max(2000)).default([]),
  noticing: z.array(z.string().trim().min(1).max(2000)).default([]),
  decisions: z
    .array(decreeDecisionObjectSchema)
    .min(1, 'Minimal 1 diktum keputusan wajib diisi'),
  copies: z.array(z.string().trim().min(1).max(300)).default([]),
})

export const templateFormSchema = toTypedSchema(
  z.object({
    categoryId: z.string().uuid('Pilih kategori surat'),
    name: z
      .string()
      .trim()
      .min(1, 'Nama template wajib diisi')
      .max(150, 'Maksimal 150 karakter'),
    layoutType: z.enum(['FORMAL_LETTER', 'DECREE']),
    entitySource: z.enum(['NONE', 'STUDENT', 'EMPLOYEE', 'EMPLOYEES_MULTI']),
    defaultSubject: z
      .string()
      .trim()
      .min(1, 'Perihal default wajib diisi')
      .max(255, 'Maksimal 255 karakter'),
    defaultAttachmentLabel: z
      .string()
      .trim()
      .min(1, 'Label lampiran wajib diisi')
      .max(100, 'Maksimal 100 karakter'),
    showRecipientBlock: z.boolean().default(true),
    showBasmalah: z.boolean().default(false),
    showHijriDate: z.boolean().default(true),
    showClosingMotto: z.boolean().default(true),
    hasAppendix: z.boolean().default(false),
    appendixTitle: z
      .string()
      .trim()
      .max(255, 'Maksimal 255 karakter')
      .default(''),
    isActive: z.boolean().default(true),
  }),
)

export function createEmptyDecreeSections(): DecreeSections {
  return {
    headerTitle: 'SURAT KEPUTUSAN KEPALA MADRASAH',
    aboutTitle: '',
    considering: [''],
    recalling: [''],
    noticing: [],
    decisions: [{ ordinal: 'KESATU', content: '' }],
    copies: [],
  }
}

export function sanitizeDecreeSections(
  sections: DecreeSections,
): DecreeSections {
  return {
    headerTitle: sections.headerTitle.trim(),
    aboutTitle: sections.aboutTitle.trim(),
    considering: sections.considering
      .map((item) => item.trim())
      .filter((item) => item.length > 0),
    recalling: sections.recalling
      .map((item) => item.trim())
      .filter((item) => item.length > 0),
    noticing: sections.noticing
      .map((item) => item.trim())
      .filter((item) => item.length > 0),
    decisions: sections.decisions.map((decision) => ({
      ordinal: decision.ordinal.trim(),
      content: decision.content.trim(),
    })),
    copies: sections.copies
      .map((item) => item.trim())
      .filter((item) => item.length > 0),
  }
}
