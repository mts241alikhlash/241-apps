// @vitest-environment happy-dom
import { defineComponent } from 'vue'
import { QueryClient, VueQueryPlugin } from '@tanstack/vue-query'
import { flushPromises, mount } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { toast } from 'vue-sonner'
import { ActionCell } from '@mts241alikhlash/ui'
import { templatesService } from '@/features/correspondence/templates/services/templatesService'
import { settingsService } from '@/features/correspondence/settings/services/settingsService'
import { outgoingService } from '../services/outgoingService'
import OutgoingListView from './OutgoingListView.vue'

const held = vi.hoisted(() => ({ codes: [] as string[] }))
const mockRouterPush = vi.hoisted(() => vi.fn())

vi.mock('vue-router', () => ({
  useRouter: () => ({
    push: mockRouterPush,
  }),
  RouterLink: defineComponent({
    props: { to: [String, Object] },
    template: '<a><slot /></a>',
  }),
}))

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
    list: vi.fn(),
    reserve: vi.fn(),
    create: vi.fn(),
    issue: vi.fn(),
    voidLetter: vi.fn(),
    duplicate: vi.fn(),
    remove: vi.fn(),
    uploadArchiveFile: vi.fn(),
    downloadArchiveFile: vi.fn(),
  },
}))

vi.mock(
  '@/features/correspondence/templates/services/templatesService',
  () => ({
    templatesService: {
      listCategories: vi.fn(),
    },
  }),
)

vi.mock('@/features/correspondence/settings/services/settingsService', () => ({
  settingsService: {
    getSetting: vi.fn(),
  },
}))

const passthrough = defineComponent({ template: '<div><slot /></div>' })
const dialogStub = defineComponent({
  props: { open: Boolean },
  emits: ['update:open'],
  template: '<div v-if="open"><slot /></div>',
})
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
  Dialog: dialogStub,
  DialogContent: passthrough,
  DialogHeader: passthrough,
  DialogTitle: passthrough,
  DialogDescription: passthrough,
  DialogBody: passthrough,
  DialogFooter: passthrough,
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

const sampleLetters = [
  {
    id: 'letter-1',
    categoryId: 'cat-1',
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
    subject: 'Draf Undangan Rapat',
    recipientSummary: 'Guru MTs',
    attachmentLabel: '-',
    showRecipientBlock: true,
    recipientHtml: '<p>Kepada Yth.</p>',
    showBasmalah: false,
    showHijriDate: true,
    showClosingMotto: true,
    bodyHtml: '<p>Isi</p>',
    decreeSections: null,
    hasAppendix: false,
    appendixTitle: null,
    appendixHtml: null,
    signerId: null,
    useDigitalSignature: false,
    useDigitalStamp: false,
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
    notes: null,
    createdById: 'user-1',
    updatedById: 'user-1',
    createdAt: '2026-12-07T00:00:00.000Z',
    updatedAt: '2026-12-07T00:00:00.000Z',
  },
]

function mountListView() {
  return mount(OutgoingListView, {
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

describe('OutgoingListView', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    vi.mocked(templatesService.listCategories).mockResolvedValue([
      {
        id: 'cat-1',
        code: 'SUnd',
        name: 'Undangan',
        defaultLayout: 'FORMAL_LETTER',
        numberPattern: null,
        sequencePadding: 3,
        description: null,
        isActive: true,
        sortOrder: 1,
        sequenceYear: 2026,
        lastNumber: 0,
        createdAt: '2026-01-01T00:00:00.000Z',
        updatedAt: '2026-01-01T00:00:00.000Z',
      },
    ])
    vi.mocked(settingsService.getSetting).mockResolvedValue({
      id: 'set-1',
      key: 'default',
      institutionCode: 'PPI-MTs',
      defaultCity: 'Bandung',
      arabicInstitutionName: 'Arab',
      institutionTitle: 'MTs',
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
    })
    vi.mocked(outgoingService.list).mockResolvedValue({
      data: sampleLetters,
      meta: { total: 1, page: 1, limit: 10, totalPages: 1 },
    })
  })

  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('hides create, reserve, upload, and delete controls when user only has correspondence-letters.read', async () => {
    held.codes = ['correspondence-letters.read']
    const wrapper = mountListView()
    await flushPromises()

    expect(wrapper.text()).toContain('Draf Undangan Rapat')
    expect(wrapper.find('[data-testid="add-outgoing-button"]').exists()).toBe(
      false,
    )
    expect(wrapper.find('[data-testid="reserve-number-button"]').exists()).toBe(
      false,
    )
    expect(
      wrapper.find('[data-testid="external-upload-button"]').exists(),
    ).toBe(false)

    const cell = wrapper.findComponent(ActionCell)
    expect(cell.props('hideEdit')).toBe(true)
    expect(cell.props('hideDelete')).toBe(true)
    wrapper.unmount()
  })

  it('shows create and reserve controls when user has correspondence-letters.create', async () => {
    held.codes = [
      'correspondence-letters.read',
      'correspondence-letters.create',
      'correspondence-letters.update',
      'correspondence-letters.delete',
    ]
    const wrapper = mountListView()
    await flushPromises()

    expect(wrapper.find('[data-testid="add-outgoing-button"]').exists()).toBe(
      true,
    )
    expect(wrapper.find('[data-testid="reserve-number-button"]').exists()).toBe(
      true,
    )
    expect(
      wrapper.find('[data-testid="external-upload-button"]').exists(),
    ).toBe(true)

    const cell = wrapper.findComponent(ActionCell)
    expect(cell.props('hideEdit')).toBe(false)
    expect(cell.props('hideDelete')).toBe(false)
    wrapper.unmount()
  })

  it('uses fire-and-forget mutate for row-level issue so failed requests do not leak unhandled rejections', async () => {
    held.codes = [
      'correspondence-letters.read',
      'correspondence-letters.create',
      'correspondence-letters.update',
    ]
    const unhandled: unknown[] = []
    const onUnhandled = (reason: unknown) => {
      unhandled.push(reason)
    }
    process.on('unhandledRejection', onUnhandled)

    vi.mocked(outgoingService.issue).mockRejectedValueOnce(
      new Error('Penandatangan wajib dipilih'),
    )

    try {
      const wrapper = mountListView()
      await flushPromises()

      const cell = wrapper.findComponent(ActionCell)
      const items = cell.props('items') as
        { label: string; onClick: () => void }[] | undefined
      const issueAction = items?.find((item) => item.label === 'Terbitkan')
      expect(issueAction).toBeDefined()

      issueAction!.onClick()
      await new Promise((resolve) => setTimeout(resolve, 25))
      await flushPromises()

      expect(outgoingService.issue).toHaveBeenCalledWith('letter-1')
      expect(toast.error).toHaveBeenCalled()
      expect(unhandled).toHaveLength(0)
      wrapper.unmount()
    } finally {
      process.off('unhandledRejection', onUnhandled)
    }
  })

  it('hides Terbitkan and Pratinjau actions on RESERVED_ONLY rows while keeping edit enabled', async () => {
    held.codes = [
      'correspondence-letters.read',
      'correspondence-letters.create',
      'correspondence-letters.update',
    ]
    vi.mocked(outgoingService.list).mockResolvedValueOnce({
      data: [
        {
          ...sampleLetters[0],
          id: 'letter-reserved-only',
          mode: 'RESERVED_ONLY',
          status: 'RESERVED',
          sequenceNumber: 1,
          letterNumber: '001/PPI-MTs/SUnd/XII/2026',
          subject: '',
        },
        {
          ...sampleLetters[0],
          id: 'letter-reserved-composed',
          mode: 'COMPOSED',
          status: 'RESERVED',
          sequenceNumber: 2,
          letterNumber: '002/PPI-MTs/SUnd/XII/2026',
          subject: 'Undangan Siap Terbit',
        },
      ],
      meta: { total: 2, page: 1, limit: 10, totalPages: 1 },
    })

    const wrapper = mountListView()
    await flushPromises()

    const cells = wrapper.findAllComponents(ActionCell)
    const reservedOnlyCell = cells.find(
      (cell) => cell.attributes('data-letter-id') === 'letter-reserved-only',
    )
    const reservedComposedCell = cells.find(
      (cell) =>
        cell.attributes('data-letter-id') === 'letter-reserved-composed',
    )
    expect(reservedOnlyCell).toBeDefined()
    expect(reservedComposedCell).toBeDefined()

    const reservedOnlyItems = reservedOnlyCell!.props('items') as
      { label: string }[] | undefined
    expect(reservedOnlyItems?.some((item) => item.label === 'Terbitkan')).toBe(
      false,
    )
    expect(
      reservedOnlyItems?.some((item) => item.label === 'Pratinjau / Cetak A4'),
    ).toBe(false)
    expect(reservedOnlyCell!.props('hideEdit')).toBe(false)

    const reservedComposedItems = reservedComposedCell!.props('items') as
      { label: string }[] | undefined
    expect(
      reservedComposedItems?.some((item) => item.label === 'Terbitkan'),
    ).toBe(true)
    wrapper.unmount()
  })
})
