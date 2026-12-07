// @vitest-environment jsdom
import { defineComponent } from 'vue'
import { QueryClient, VueQueryPlugin } from '@tanstack/vue-query'
import { flushPromises, mount } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { settingsService } from '@/features/correspondence/settings/services/settingsService'
import { templatesService } from '@/features/correspondence/templates/services/templatesService'
import { outgoingService } from '../services/outgoingService'
import OutgoingEditorView from './OutgoingEditorView.vue'

const held = vi.hoisted(() => ({ codes: [] as string[] }))
const routeHolder = vi.hoisted(() => ({
  route: null as { params: Record<string, string> } | null,
}))
const mockRouterPush = vi.hoisted(() => vi.fn())

vi.mock('vue-router', async () => {
  const { reactive } = await import('vue')
  const route = reactive<{
    params: Record<string, string>
    meta: { breadcrumbs: never[] }
  }>({
    params: {},
    meta: { breadcrumbs: [] },
  })
  routeHolder.route = route
  return {
    useRoute: () => route,
    useRouter: () => ({
      push: mockRouterPush,
    }),
    RouterLink: defineComponent({
      props: { to: [String, Object] },
      template: '<a><slot /></a>',
    }),
  }
})

vi.mock('@mts241alikhlash/platform/auth', () => ({
  useAuthSession: () => ({
    hasPermission: (code: string) => held.codes.includes(code),
    hasAnyPermission: (...codes: string[]) =>
      codes.some((code) => held.codes.includes(code)),
  }),
}))

vi.mock('vue-sonner', () => ({
  toast: {
    success: vi.fn(),
    error: vi.fn(),
  },
}))

vi.mock('../services/outgoingService', () => ({
  outgoingService: {
    getById: vi.fn(),
    create: vi.fn(),
    update: vi.fn(),
    issue: vi.fn(),
    duplicate: vi.fn(),
    uploadArchiveFile: vi.fn(),
    downloadArchiveFile: vi.fn(),
    downloadSnapshotAssetOrNull: vi.fn(),
    getContext: vi.fn(),
    searchStudents: vi.fn(),
    searchEmployees: vi.fn(),
  },
}))

vi.mock(
  '@/features/correspondence/templates/services/templatesService',
  () => ({
    templatesService: {
      listCategories: vi.fn(),
      listTemplates: vi.fn(),
    },
  }),
)

vi.mock('@/features/correspondence/settings/services/settingsService', () => ({
  settingsService: {
    getSetting: vi.fn(),
    listSigners: vi.fn(),
    downloadAssetOrNull: vi.fn(),
    downloadSignatureOrNull: vi.fn(),
  },
}))

const passthrough = defineComponent({ template: '<div><slot /></div>' })
const selectStub = defineComponent({
  name: 'SelectStub',
  props: { modelValue: String, disabled: Boolean },
  emits: ['update:modelValue'],
  template: '<div :data-disabled="disabled"><slot /></div>',
})
const selectItemStub = defineComponent({
  props: { value: String },
  template: '<option :value="value"><slot /></option>',
})

const stubs = {
  Select: selectStub,
  SelectTrigger: passthrough,
  SelectValue: passthrough,
  SelectContent: passthrough,
  SelectItem: selectItemStub,
  Tooltip: passthrough,
  TooltipTrigger: passthrough,
  TooltipContent: passthrough,
  TooltipProvider: passthrough,
}

const sampleCategory = {
  id: '11111111-1111-4111-8111-111111111111',
  code: 'SKep',
  name: 'Keputusan',
  defaultLayout: 'DECREE' as const,
  numberPattern: null,
  sequencePadding: 3,
  description: null,
  isActive: true,
  sortOrder: 1,
  sequenceYear: 2026,
  lastNumber: 0,
  createdAt: '2026-01-01T00:00:00.000Z',
  updatedAt: '2026-01-01T00:00:00.000Z',
}

const sampleDecreeTemplate = {
  id: '22222222-2222-4222-8222-222222222222',
  categoryId: sampleCategory.id,
  name: 'SK Panitia',
  layoutType: 'DECREE' as const,
  entitySource: 'EMPLOYEES_MULTI' as const,
  defaultSubject: 'Pembentukan Panitia',
  defaultAttachmentLabel: '1 berkas',
  showRecipientBlock: false,
  defaultRecipientHtml: null,
  showBasmalah: true,
  showHijriDate: true,
  showClosingMotto: false,
  bodyHtml: '<p></p>',
  decreeSections: {
    headerTitle: 'SURAT KEPUTUSAN KEPALA MADRASAH',
    aboutTitle: 'PANITIA {{tahun_ajaran}}',
    considering: ['Pertimbangan {{nama_sekolah}}.'],
    recalling: ['UU Sisdiknas.'],
    noticing: [],
    decisions: [{ ordinal: 'KESATU', content: 'Membentuk panitia.' }],
    copies: ['Arsip'],
  },
  hasAppendix: true,
  appendixTitle: 'SUSUNAN PANITIA',
  appendixHtml: '<p>{{tabel_pegawai}}</p>',
  isActive: true,
  createdById: null,
  updatedById: null,
  createdAt: '2026-01-01T00:00:00.000Z',
  updatedAt: '2026-01-01T00:00:00.000Z',
}

const sampleSetting = {
  id: '00000000-0000-4000-8000-000000000001',
  key: 'default',
  institutionCode: 'PPI-MTs',
  defaultCity: 'Bandung',
  arabicInstitutionName: 'المدرسة',
  institutionTitle: 'MTs Persis 241 Al-Ikhlash',
  addressLines: 'Bandung',
  phone: null,
  email: null,
  accreditationBar: null,
  logoStorageKey: null,
  stampStorageKey: null,
  basmalahStorageKey: null,
  closingMottoArabic: 'Motto',
  defaultNumberPattern: '{seq}/{inst}/{code}/{romanMonth}/{year}',
  updatedById: null,
  createdAt: '2026-01-01T00:00:00.000Z',
  updatedAt: '2026-01-01T00:00:00.000Z',
}

const sampleSigners = [
  {
    id: '33333333-3333-4333-8333-333333333333',
    employeeId: null,
    userId: null,
    name: 'H. Ahmad Fauzi',
    title: 'Kepala Madrasah',
    nip: '19780101',
    signatureStorageKey: null,
    isDefault: true,
    isActive: true,
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
  },
]

function mountEditor() {
  return mount(OutgoingEditorView, {
    global: {
      stubs,
      plugins: [
        [
          VueQueryPlugin,
          {
            queryClient: new QueryClient({
              defaultOptions: { queries: { retry: false } },
            }),
          },
        ],
      ],
    },
  })
}

describe('OutgoingEditorView', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    if (routeHolder.route) {
      routeHolder.route.params = {}
    }
    vi.mocked(templatesService.listCategories).mockResolvedValue([
      sampleCategory,
    ])
    vi.mocked(templatesService.listTemplates).mockResolvedValue([
      sampleDecreeTemplate,
    ])
    vi.mocked(settingsService.getSetting).mockResolvedValue(sampleSetting)
    vi.mocked(settingsService.listSigners).mockResolvedValue(sampleSigners)
    vi.mocked(settingsService.downloadAssetOrNull).mockResolvedValue(null)
    vi.mocked(settingsService.downloadSignatureOrNull).mockResolvedValue(null)
    vi.mocked(outgoingService.getContext).mockResolvedValue({
      activeAcademicYearName: '2026/2027',
      schoolProfile: null,
      degraded: false,
    })
    vi.mocked(outgoingService.searchStudents).mockResolvedValue({
      items: [],
      degraded: false,
    })
    vi.mocked(outgoingService.searchEmployees).mockResolvedValue({
      items: [
        {
          id: 'emp-1',
          userId: 'user-1',
          name: 'Ustadz Ahmad',
          nip: '1980',
          positions: ['Guru'],
        },
      ],
      degraded: false,
    })
  })

  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('hides digital signature and stamp toggles when caller lacks correspondence-letters.sign-digital', async () => {
    held.codes = [
      'correspondence-letters.read',
      'correspondence-letters.create',
    ]
    const wrapper = mountEditor()
    await flushPromises()

    expect(
      wrapper.find('[data-testid="toggle-digital-signature"]').exists(),
    ).toBe(false)
    expect(wrapper.find('[data-testid="toggle-digital-stamp"]').exists()).toBe(
      false,
    )
    wrapper.unmount()
  })

  it('shows digital signature and stamp toggles when caller has correspondence-letters.sign-digital', async () => {
    held.codes = [
      'correspondence-letters.read',
      'correspondence-letters.create',
      'correspondence-letters.sign-digital',
    ]
    const wrapper = mountEditor()
    await flushPromises()

    expect(
      wrapper.find('[data-testid="toggle-digital-signature"]').exists(),
    ).toBe(true)
    expect(wrapper.find('[data-testid="toggle-digital-stamp"]').exists()).toBe(
      true,
    )
    wrapper.unmount()
  })

  it('shows non-blocking degraded warning banner while keeping manual fields editable when lookup returns degraded: true', async () => {
    held.codes = [
      'correspondence-letters.read',
      'correspondence-letters.create',
    ]
    vi.mocked(outgoingService.getContext).mockResolvedValue({
      activeAcademicYearName: null,
      schoolProfile: null,
      degraded: true,
    })
    vi.mocked(outgoingService.searchEmployees).mockResolvedValue({
      items: [],
      degraded: true,
    })

    const wrapper = mountEditor()
    await flushPromises()

    expect(wrapper.get('[data-testid="lookup-degraded-alert"]').text()).toMatch(
      /terbatas|manual|terganggu/i,
    )

    const subjectInput = wrapper.get('[data-testid="outgoing-subject-input"]')
    expect((subjectInput.element as HTMLInputElement).disabled).toBe(false)
    await subjectInput.setValue('Surat Manual Saat Degraded')
    expect((subjectInput.element as HTMLInputElement).value).toBe(
      'Surat Manual Saat Degraded',
    )
    wrapper.unmount()
  })

  it('injects {{tabel_pegawai}} as valid HTML table rather than escaped entities into appendix and preview', async () => {
    held.codes = [
      'correspondence-letters.read',
      'correspondence-letters.create',
    ]
    const wrapper = mountEditor()
    await flushPromises()

    const templateSelect = wrapper
      .findAllComponents(selectStub)
      .find(
        (comp) => comp.attributes('data-testid') === 'outgoing-template-select',
      )
    expect(templateSelect).toBeDefined()
    templateSelect!.vm.$emit('update:modelValue', sampleDecreeTemplate.id)
    await flushPromises()

    await wrapper
      .get('[data-testid="siakad-employee-toggle-emp-1"]')
      .trigger('click')
    await wrapper
      .get('[data-testid="siakad-apply-employees-button"]')
      .trigger('click')
    await flushPromises()

    const appendixPreview = wrapper.get('[data-testid="letter-appendix"]')
    expect(appendixPreview.find('table').exists()).toBe(true)
    expect(appendixPreview.text()).toContain('Ustadz Ahmad')
    expect(appendixPreview.html()).not.toContain('&lt;table&gt;')
    wrapper.unmount()
  })

  it('omits useDigitalSignature and useDigitalStamp on draft update when caller lacks sign-digital permission', async () => {
    held.codes = [
      'correspondence-letters.read',
      'correspondence-letters.update',
    ]
    const existingDraft = {
      id: 'draft-signed-1',
      categoryId: sampleCategory.id,
      templateId: null,
      mode: 'COMPOSED' as const,
      status: 'DRAFT' as const,
      layoutType: 'FORMAL_LETTER' as const,
      letterYear: 2026,
      sequenceNumber: null,
      letterNumber: null,
      letterDate: '2026-12-07T00:00:00.000Z',
      hijriDateText: '27 Jumadil Akhir 1448 H',
      city: 'Bandung',
      subject: 'Draf Bertanda Tangan Digital',
      recipientSummary: 'Wali Santri',
      attachmentLabel: '-',
      showRecipientBlock: true,
      recipientHtml: '<p>Kepada Yth.</p>',
      showBasmalah: false,
      showHijriDate: true,
      showClosingMotto: true,
      bodyHtml: '<p>Isi awal</p>',
      decreeSections: null,
      hasAppendix: false,
      appendixTitle: null,
      appendixHtml: null,
      signerId: sampleSigners[0].id,
      useDigitalSignature: true,
      useDigitalStamp: true,
      subjectEntityType: null,
      subjectEntityId: null,
      letterheadSnapshot: null,
      signerSnapshot: null,
      archiveFileStorageKey: null,
      archiveFileOriginalName: null,
      archiveFileMimeType: null,
      archiveFileSizeBytes: null,
      issuedAt: null,
      issuedById: null,
      voidedAt: null,
      voidedById: null,
      voidReason: null,
      notes: 'Catatan lama',
      createdById: 'user-1',
      updatedById: 'user-1',
      createdAt: '2026-12-07T00:00:00.000Z',
      updatedAt: '2026-12-07T00:00:00.000Z',
    }
    vi.mocked(outgoingService.getById).mockResolvedValue(existingDraft)
    vi.mocked(outgoingService.update).mockResolvedValueOnce({
      ...existingDraft,
      subject: 'Draf Diubah Tanpa Sign-Digital',
      updatedAt: '2026-12-07T01:00:00.000Z',
    })
    routeHolder.route!.params = { id: existingDraft.id }

    const wrapper = mountEditor()
    await flushPromises()

    await wrapper
      .get('[data-testid="outgoing-subject-input"]')
      .setValue('Draf Diubah Tanpa Sign-Digital')
    await wrapper.get('[data-testid="save-draft-button"]').trigger('click')
    await flushPromises()

    expect(outgoingService.update).toHaveBeenCalledTimes(1)
    const updateArgs = vi.mocked(outgoingService.update).mock.calls[0]
    expect(updateArgs?.[0]).toBe(existingDraft.id)
    expect(updateArgs?.[1]).not.toHaveProperty('useDigitalSignature')
    expect(updateArgs?.[1]).not.toHaveProperty('useDigitalStamp')
    wrapper.unmount()
  })

  it('resets all editor fields when navigating from an existing letter to /outgoing/new', async () => {
    held.codes = [
      'correspondence-letters.read',
      'correspondence-letters.create',
      'correspondence-letters.update',
      'correspondence-letters.sign-digital',
    ]
    const existingDraft = {
      id: 'draft-stale-1',
      categoryId: sampleCategory.id,
      templateId: null,
      mode: 'COMPOSED' as const,
      status: 'DRAFT' as const,
      layoutType: 'FORMAL_LETTER' as const,
      letterYear: 2026,
      sequenceNumber: null,
      letterNumber: null,
      letterDate: '2026-12-07T00:00:00.000Z',
      hijriDateText: '27 Jumadil Akhir 1448 H',
      city: 'Garut',
      subject: 'Perihal Lama Yang Harus Hilang',
      recipientSummary: 'Tujuan Lama',
      attachmentLabel: '2 berkas',
      showRecipientBlock: true,
      recipientHtml: '<p>Kepada Yth. Lama</p>',
      showBasmalah: true,
      showHijriDate: true,
      showClosingMotto: false,
      bodyHtml: '<p>Isi lama</p>',
      decreeSections: null,
      hasAppendix: true,
      appendixTitle: 'Lampiran Lama',
      appendixHtml: '<p>Lampiran</p>',
      signerId: sampleSigners[0].id,
      useDigitalSignature: true,
      useDigitalStamp: true,
      subjectEntityType: 'STUDENT',
      subjectEntityId: 'student-1',
      letterheadSnapshot: null,
      signerSnapshot: null,
      archiveFileStorageKey: null,
      archiveFileOriginalName: null,
      archiveFileMimeType: null,
      archiveFileSizeBytes: null,
      issuedAt: null,
      issuedById: null,
      voidedAt: null,
      voidedById: null,
      voidReason: null,
      notes: 'Catatan lama',
      createdById: 'user-1',
      updatedById: 'user-1',
      createdAt: '2026-12-07T00:00:00.000Z',
      updatedAt: '2026-12-07T00:00:00.000Z',
    }
    vi.mocked(outgoingService.getById).mockResolvedValue(existingDraft)
    routeHolder.route!.params = { id: existingDraft.id }

    const wrapper = mountEditor()
    await flushPromises()

    expect(
      (
        wrapper.get('[data-testid="outgoing-subject-input"]')
          .element as HTMLInputElement
      ).value,
    ).toBe('Perihal Lama Yang Harus Hilang')
    expect(wrapper.find('[data-testid="letter-appendix"]').exists()).toBe(true)

    routeHolder.route!.params = {}
    await flushPromises()

    expect(
      (
        wrapper.get('[data-testid="outgoing-subject-input"]')
          .element as HTMLInputElement
      ).value,
    ).toBe('')
    expect(wrapper.find('[data-testid="letter-appendix"]').exists()).toBe(false)
    expect(wrapper.text()).not.toContain('Isi lama')
    expect(wrapper.text()).not.toContain('Lampiran Lama')
    wrapper.unmount()
  })

  it('auto-enables appendix and inserts employee table into appendixHtml when layoutType is DECREE without {{tabel_pegawai}}', async () => {
    held.codes = [
      'correspondence-letters.read',
      'correspondence-letters.create',
    ]
    const wrapper = mountEditor()
    await flushPromises()

    const layoutSelect = wrapper
      .findAllComponents(selectStub)
      .find(
        (comp) => comp.attributes('data-testid') === 'outgoing-layout-select',
      )
    expect(layoutSelect).toBeDefined()
    layoutSelect!.vm.$emit('update:modelValue', 'DECREE')
    await flushPromises()

    expect(wrapper.find('[data-testid="letter-appendix"]').exists()).toBe(false)

    await wrapper
      .get('[data-testid="siakad-mode-EMPLOYEES_MULTI"]')
      .trigger('click')
    await flushPromises()
    await wrapper
      .get('[data-testid="siakad-employee-toggle-emp-1"]')
      .trigger('click')
    await wrapper
      .get('[data-testid="siakad-apply-employees-button"]')
      .trigger('click')
    await flushPromises()

    const appendixPreview = wrapper.get('[data-testid="letter-appendix"]')
    expect(appendixPreview.find('table').exists()).toBe(true)
    expect(appendixPreview.text()).toContain('Ustadz Ahmad')
    wrapper.unmount()
  })
})
