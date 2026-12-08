import { randomUUID } from 'node:crypto'

export interface CorrespondenceSettingSeedItem {
  key: string
  institutionCode: string
  defaultCity: string
  arabicInstitutionName: string
  institutionTitle: string
  addressLines: string
  phone: string | null
  email: string | null
  accreditationBar: string | null
  closingMottoArabic: string
  defaultNumberPattern: string
}

export interface LetterCategorySeedItem {
  name: string
  code: string
  defaultLayout: 'FORMAL_LETTER' | 'DECREE'
  sequencePadding: number
  description: string
  sortOrder: number
}

export interface DecreeDecisionSeedItem {
  ordinal: string
  content: string
}

export interface DecreeSectionsSeedData {
  headerTitle: string
  aboutTitle: string
  considering: string[]
  recalling: string[]
  noticing: string[]
  decisions: DecreeDecisionSeedItem[]
  copies: string[]
}

export interface LetterTemplateSeedItem {
  categoryCode: string
  name: string
  layoutType: 'FORMAL_LETTER' | 'DECREE'
  entitySource: 'NONE' | 'STUDENT' | 'EMPLOYEE' | 'EMPLOYEES_MULTI'
  defaultSubject: string
  defaultAttachmentLabel: string
  showRecipientBlock: boolean
  defaultRecipientHtml: string | null
  showBasmalah: boolean
  showHijriDate: boolean
  showClosingMotto: boolean
  bodyHtml: string
  decreeSections: DecreeSectionsSeedData | null
  hasAppendix: boolean
  appendixTitle: string | null
  appendixHtml: string | null
}

export interface CorrespondenceSeedStore {
  upsertSetting(item: CorrespondenceSettingSeedItem): Promise<void>
  findActiveCategoryByCode(code: string): Promise<{ id: string } | null>
  createCategory(
    item: LetterCategorySeedItem & { id: string },
  ): Promise<{ id: string }>
  findActiveTemplateByCategoryAndName(
    categoryId: string,
    name: string,
  ): Promise<{ id: string } | null>
  createTemplate(
    item: Omit<LetterTemplateSeedItem, 'categoryCode'> & {
      id: string
      categoryId: string
    },
  ): Promise<{ id: string }>
}

export const DEFAULT_CORRESPONDENCE_SETTING: CorrespondenceSettingSeedItem = {
  key: 'default',
  institutionCode: 'PPI-MTs',
  defaultCity: 'Bandung',
  arabicInstitutionName: 'المدرسة الثانوية برساتوان إسلام ٢٤١ الإخلاص',
  institutionTitle: 'MADRASAH TSANAWIYAH PERSIS 241 AL-IKHLASH',
  addressLines: 'Bandung, Jawa Barat',
  phone: null,
  email: null,
  accreditationBar: null,
  closingMottoArabic:
    'اللَّهُ يَأْخُذُ بِأَيْدِيْنَا إِلَى مَا فِيْهِ خَيْرٌ لِلْإِسْلاَمِ وَ الْمُسْلِمِيْن',
  defaultNumberPattern: '{seq}/{inst}/{code}/{romanMonth}/{year}',
}

export const DEFAULT_LETTER_CATEGORIES: readonly LetterCategorySeedItem[] = [
  {
    code: 'SKep',
    name: 'Keputusan',
    defaultLayout: 'DECREE',
    sequencePadding: 3,
    description: 'Surat Keputusan Kepala Madrasah dan pembentukan panitia',
    sortOrder: 1,
  },
  {
    code: 'SKet',
    name: 'Keterangan',
    defaultLayout: 'FORMAL_LETTER',
    sequencePadding: 3,
    description: 'Surat keterangan aktif belajar, kelakuan baik, dan lainnya',
    sortOrder: 2,
  },
  {
    code: 'SLeg',
    name: 'Legalisir',
    defaultLayout: 'FORMAL_LETTER',
    sequencePadding: 3,
    description: 'Surat pengantar dan catatan legalisir dokumen',
    sortOrder: 3,
  },
  {
    code: 'SPOr',
    name: 'Panggilan Orangtua',
    defaultLayout: 'FORMAL_LETTER',
    sequencePadding: 3,
    description: 'Surat pemanggilan orangtua atau wali santri',
    sortOrder: 4,
  },
  {
    code: 'SPem',
    name: 'Pemberitahuan',
    defaultLayout: 'FORMAL_LETTER',
    sequencePadding: 3,
    description: 'Surat pemberitahuan resmi kegiatan atau agenda madrasah',
    sortOrder: 5,
  },
  {
    code: 'SPer',
    name: 'Peringatan',
    defaultLayout: 'FORMAL_LETTER',
    sequencePadding: 3,
    description: 'Surat peringatan kedisiplinan atau administrasi',
    sortOrder: 6,
  },
  {
    code: 'BOS',
    name: 'BOS',
    defaultLayout: 'FORMAL_LETTER',
    sequencePadding: 3,
    description: 'Surat menyurat administrasi Bantuan Operasional Sekolah',
    sortOrder: 7,
  },
  {
    code: 'SPny',
    name: 'Pernyataan',
    defaultLayout: 'FORMAL_LETTER',
    sequencePadding: 3,
    description: 'Surat pernyataan lembaga atau pegawai',
    sortOrder: 8,
  },
  {
    code: 'SPnS',
    name: 'Pernyataan Santri',
    defaultLayout: 'FORMAL_LETTER',
    sequencePadding: 3,
    description: 'Surat pernyataan terkait santri',
    sortOrder: 9,
  },
  {
    code: 'SPrm',
    name: 'Permohonan',
    defaultLayout: 'FORMAL_LETTER',
    sequencePadding: 3,
    description: 'Surat permohonan izin, bantuan, atau rekomendasi',
    sortOrder: 10,
  },
  {
    code: 'STug',
    name: 'Tugas',
    defaultLayout: 'FORMAL_LETTER',
    sequencePadding: 3,
    description: 'Surat perintah tugas pegawai atau pendidik',
    sortOrder: 11,
  },
  {
    code: 'SUnd',
    name: 'Undangan',
    defaultLayout: 'FORMAL_LETTER',
    sequencePadding: 3,
    description: 'Surat undangan rapat atau acara resmi',
    sortOrder: 12,
  },
]

export const DEFAULT_LETTER_TEMPLATES: readonly LetterTemplateSeedItem[] = [
  {
    categoryCode: 'SPem',
    name: 'Pemberitahuan Umum',
    layoutType: 'FORMAL_LETTER',
    entitySource: 'NONE',
    defaultSubject: 'Pemberitahuan Kegiatan Madrasah',
    defaultAttachmentLabel: '-',
    showRecipientBlock: true,
    defaultRecipientHtml:
      '<p>Kepada Yth.<br>Bapak/Ibu Orang Tua/Wali Santri<br>di Tempat</p>',
    showBasmalah: false,
    showHijriDate: true,
    showClosingMotto: true,
    bodyHtml:
      "<p><em>Assalamu'alaikum warahmatullahi wabarakatuh.</em></p><p>Dengan hormat, sehubungan dengan agenda kegiatan {{nama_sekolah}} pada Tahun Pelajaran {{tahun_ajaran}}, bersama ini kami sampaikan pemberitahuan sebagai berikut:</p><p>Demikian surat pemberitahuan ini kami sampaikan. Atas perhatian dan kerja sama Bapak/Ibu kami ucapkan terima kasih.</p><p><em>Wassalamu'alaikum warahmatullahi wabarakatuh.</em></p>",
    decreeSections: null,
    hasAppendix: false,
    appendixTitle: null,
    appendixHtml: null,
  },
  {
    categoryCode: 'SKet',
    name: 'Surat Keterangan Aktif Belajar',
    layoutType: 'FORMAL_LETTER',
    entitySource: 'STUDENT',
    defaultSubject: 'Surat Keterangan Aktif Belajar',
    defaultAttachmentLabel: '-',
    showRecipientBlock: false,
    defaultRecipientHtml: null,
    showBasmalah: true,
    showHijriDate: true,
    showClosingMotto: true,
    bodyHtml:
      '<p>Yang bertanda tangan di bawah ini, {{jabatan_penandatangan}} {{nama_sekolah}} ({{alamat_sekolah}}), menerangkan bahwa:</p><table><tbody><tr><td>Nama Lengkap</td><td>: {{nama_siswa}}</td></tr><tr><td>NIS / NISN</td><td>: {{nis}} / {{nisn}}</td></tr><tr><td>Tempat, Tanggal Lahir</td><td>: {{ttl_siswa}}</td></tr><tr><td>Kelas</td><td>: {{kelas_siswa}}</td></tr><tr><td>Jenis Kelamin</td><td>: {{jenis_kelamin_siswa}}</td></tr></tbody></table><p>Adalah benar santri aktif pada {{nama_sekolah}} Tahun Pelajaran {{tahun_ajaran}}. Demikian surat keterangan ini dibuat untuk dipergunakan sebagaimana mestinya.</p>',
    decreeSections: null,
    hasAppendix: false,
    appendixTitle: null,
    appendixHtml: null,
  },
  {
    categoryCode: 'STug',
    name: 'Surat Perintah Tugas',
    layoutType: 'FORMAL_LETTER',
    entitySource: 'EMPLOYEE',
    defaultSubject: 'Surat Perintah Tugas',
    defaultAttachmentLabel: '-',
    showRecipientBlock: false,
    defaultRecipientHtml: null,
    showBasmalah: false,
    showHijriDate: true,
    showClosingMotto: true,
    bodyHtml:
      '<p>Yang bertanda tangan di bawah ini, {{jabatan_penandatangan}} {{nama_sekolah}}, memberikan tugas kepada:</p><table><tbody><tr><td>Nama</td><td>: {{nama_pegawai}}</td></tr><tr><td>Jabatan</td><td>: {{jabatan_pegawai}}</td></tr><tr><td>NIP</td><td>: {{nip_pegawai}}</td></tr></tbody></table><p>Untuk melaksanakan tugas kedinasan dengan penuh tanggung jawab dan melaporkan hasilnya setelah selesai.</p>',
    decreeSections: null,
    hasAppendix: false,
    appendixTitle: null,
    appendixHtml: null,
  },
  {
    categoryCode: 'SKep',
    name: 'SK Pembentukan Panitia / Tim Kerja',
    layoutType: 'DECREE',
    entitySource: 'EMPLOYEES_MULTI',
    defaultSubject: 'Pembentukan Panitia Kegiatan Madrasah',
    defaultAttachmentLabel: '1 (satu) berkas',
    showRecipientBlock: false,
    defaultRecipientHtml: null,
    showBasmalah: true,
    showHijriDate: true,
    showClosingMotto: false,
    bodyHtml: '<p></p>',
    decreeSections: {
      headerTitle: 'SURAT KEPUTUSAN KEPALA MADRASAH',
      aboutTitle:
        'PEMBENTUKAN PANITIA KEGIATAN MADRASAH TAHUN PELAJARAN {{tahun_ajaran}}',
      considering: [
        'Bahwa dalam rangka kelancaran pelaksanaan kegiatan di {{nama_sekolah}}, dipandang perlu membentuk panitia pelaksana.',
        'Bahwa nama-nama yang tercantum dalam lampiran keputusan ini dipandang cakap dan memenuhi syarat untuk melaksanakan tugas dimaksud.',
      ],
      recalling: [
        'Undang-Undang Nomor 20 Tahun 2003 tentang Sistem Pendidikan Nasional.',
        'Program Kerja {{nama_sekolah}} Tahun Pelajaran {{tahun_ajaran}}.',
      ],
      noticing: ['Hasil rapat pimpinan dan dewan guru {{nama_sekolah}}.'],
      decisions: [
        {
          ordinal: 'KESATU',
          content:
            'Membentuk Panitia Kegiatan sebagaimana tercantum dalam lampiran Surat Keputusan ini.',
        },
        {
          ordinal: 'KEDUA',
          content:
            'Panitia bertugas merencanakan, melaksanakan, dan melaporkan hasil kegiatan kepada Kepala Madrasah.',
        },
        {
          ordinal: 'KETIGA',
          content:
            'Keputusan ini berlaku sejak tanggal ditetapkan dan apabila terdapat kekeliruan akan diperbaiki sebagaimana mestinya.',
        },
      ],
      copies: [
        'Arsip Tata Usaha {{nama_sekolah}}',
        'Yang bersangkutan untuk dilaksanakan',
      ],
    },
    hasAppendix: true,
    appendixTitle: 'SUSUNAN PANITIA KEGIATAN',
    appendixHtml: '<p>{{tabel_pegawai}}</p>',
  },
]

export async function seedCorrespondence(
  store: CorrespondenceSeedStore,
): Promise<void> {
  await store.upsertSetting(DEFAULT_CORRESPONDENCE_SETTING)

  const categoryIdsByCode = new Map<string, string>()

  for (const category of DEFAULT_LETTER_CATEGORIES) {
    const existing = await store.findActiveCategoryByCode(category.code)
    if (existing) {
      categoryIdsByCode.set(category.code, existing.id)
      continue
    }
    const created = await store.createCategory({
      id: randomUUID(),
      ...category,
    })
    categoryIdsByCode.set(category.code, created.id)
  }

  for (const template of DEFAULT_LETTER_TEMPLATES) {
    const categoryId = categoryIdsByCode.get(template.categoryCode)
    if (!categoryId) {
      throw new Error(
        `Missing categoryId for template category code ${template.categoryCode}`,
      )
    }
    const existing = await store.findActiveTemplateByCategoryAndName(
      categoryId,
      template.name,
    )
    if (existing) {
      continue
    }
    const { categoryCode: _, ...rest } = template
    await store.createTemplate({
      id: randomUUID(),
      categoryId,
      ...rest,
    })
  }
}
