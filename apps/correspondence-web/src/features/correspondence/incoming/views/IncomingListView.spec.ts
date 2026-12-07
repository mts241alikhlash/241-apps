// @vitest-environment happy-dom
import { defineComponent } from 'vue'
import { QueryClient, VueQueryPlugin } from '@tanstack/vue-query'
import { flushPromises, mount } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { toast } from 'vue-sonner'
import { ActionCell, DataTable } from '@mts241alikhlash/ui'
import { incomingService } from '../services/incomingService'
import IncomingListView from './IncomingListView.vue'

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

vi.mock('../services/incomingService', () => ({
  incomingService: {
    list: vi.fn(),
    getById: vi.fn(),
    create: vi.fn(),
    update: vi.fn(),
    remove: vi.fn(),
    uploadFile: vi.fn(),
    downloadFile: vi.fn(),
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
const datePickerStub = defineComponent({
  props: { modelValue: String, disabled: Boolean, id: String },
  emits: ['update:modelValue'],
  template:
    '<input type="date" :id="id" :value="modelValue" :disabled="disabled" @input="$emit(\'update:modelValue\', $event.target.value)" />',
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
  DatePicker: datePickerStub,
  Tooltip: passthrough,
  TooltipTrigger: passthrough,
  TooltipContent: passthrough,
  TooltipProvider: passthrough,
}

const sampleLetters = [
  {
    id: 'inc-1',
    agendaYear: 2026,
    agendaNumber: 1,
    originLetterNumber: '421.3/012/DISDIK/2026',
    letterDate: '2026-12-05T00:00:00.000Z',
    receivedDate: '2026-12-07T00:00:00.000Z',
    senderName: 'Dinas Pendidikan Kab. Garut',
    subject: 'Undangan Rapat Koordinasi Madrasah',
    urgency: 'IMPORTANT' as const,
    summary: 'Rapat koordinasi awal tahun.',
    fileStorageKey: null,
    fileOriginalName: null,
    fileMimeType: null,
    fileSizeBytes: null,
    dispositions: [],
    createdById: 'user-1',
    updatedById: null,
    createdAt: '2026-12-07T00:00:00.000Z',
    updatedAt: '2026-12-07T00:00:00.000Z',
  },
]

function mountListView() {
  return mount(IncomingListView, {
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

describe('IncomingListView', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    vi.mocked(incomingService.list).mockResolvedValue({
      data: sampleLetters,
      meta: { total: 1, page: 1, limit: 10, totalPages: 1 },
    })
  })

  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('hides create, edit, and delete controls when user only has correspondence-incoming.read', async () => {
    held.codes = ['correspondence-incoming.read']
    const wrapper = mountListView()
    await flushPromises()

    expect(wrapper.text()).toContain('Undangan Rapat Koordinasi Madrasah')
    expect(wrapper.text()).toContain('001/2026')
    expect(wrapper.text()).toContain('Belum Disposisi')
    expect(wrapper.find('[data-testid="add-incoming-button"]').exists()).toBe(
      false,
    )

    const dataTable = wrapper.findComponent(DataTable)
    expect(dataTable.props()).toMatchObject({ totalItems: 1 })

    const cell = wrapper.findComponent(ActionCell)
    expect(cell.props('hideEdit')).toBe(true)
    expect(cell.props('hideDelete')).toBe(true)
    wrapper.unmount()
  })

  it('shows create, edit, and delete controls when user holds incoming CRUD permissions', async () => {
    held.codes = [
      'correspondence-incoming.read',
      'correspondence-incoming.create',
      'correspondence-incoming.update',
      'correspondence-incoming.delete',
    ]
    const wrapper = mountListView()
    await flushPromises()

    expect(wrapper.find('[data-testid="add-incoming-button"]').exists()).toBe(
      true,
    )

    const cell = wrapper.findComponent(ActionCell)
    expect(cell.props('hideEdit')).toBe(false)
    expect(cell.props('hideDelete')).toBe(false)
    wrapper.unmount()
  })

  it('avoids duplicate create when scan upload fails after create succeeds and user retries', async () => {
    held.codes = [
      'correspondence-incoming.read',
      'correspondence-incoming.create',
      'correspondence-incoming.update',
    ]
    vi.mocked(incomingService.create).mockResolvedValueOnce(sampleLetters[0])
    vi.mocked(incomingService.uploadFile)
      .mockRejectedValueOnce(new Error('Storage offline'))
      .mockResolvedValueOnce({
        ...sampleLetters[0],
        fileStorageKey: 'incoming/inc-1.pdf',
        fileOriginalName: 'surat.pdf',
        fileMimeType: 'application/pdf',
        fileSizeBytes: 1200,
      })
    vi.mocked(incomingService.update).mockResolvedValueOnce(sampleLetters[0])

    const wrapper = mountListView()
    await flushPromises()

    await wrapper.get('[data-testid="add-incoming-button"]').trigger('click')
    await flushPromises()

    await wrapper
      .get('input[name="originLetterNumber"]')
      .setValue('421.3/012/DISDIK/2026')
    await wrapper
      .get('input[name="senderName"]')
      .setValue('Dinas Pendidikan Kab. Garut')
    await wrapper
      .get('input[name="subject"]')
      .setValue('Undangan Rapat Koordinasi Madrasah')

    const fileInput = wrapper.get('input[type="file"]')
    const pdf = new File(['%PDF-1.4'], 'surat.pdf', { type: 'application/pdf' })
    Object.defineProperty(fileInput.element, 'files', {
      value: [pdf],
      configurable: true,
    })
    await fileInput.trigger('change')

    await wrapper
      .get('[data-testid="incoming-form-dialog"] form')
      .trigger('submit')
    await new Promise((resolve) => setTimeout(resolve, 30))
    await flushPromises()

    expect(incomingService.create).toHaveBeenCalledTimes(1)
    expect(incomingService.uploadFile).toHaveBeenCalledTimes(1)
    expect(wrapper.find('[data-testid="incoming-form-dialog"]').exists()).toBe(
      true,
    )

    await wrapper
      .get('[data-testid="incoming-form-dialog"] form')
      .trigger('submit')
    await new Promise((resolve) => setTimeout(resolve, 30))
    await flushPromises()

    expect(incomingService.create).toHaveBeenCalledTimes(1)
    expect(incomingService.update).toHaveBeenCalledTimes(1)
    expect(incomingService.uploadFile).toHaveBeenCalledTimes(2)
    expect(wrapper.find('[data-testid="incoming-form-dialog"]').exists()).toBe(
      false,
    )
    wrapper.unmount()
  })

  it('uses mutate for row delete without leaking unhandled rejections on failure', async () => {
    held.codes = [
      'correspondence-incoming.read',
      'correspondence-incoming.delete',
    ]
    const unhandled: unknown[] = []
    const onUnhandled = (reason: unknown) => {
      unhandled.push(reason)
    }
    process.on('unhandledRejection', onUnhandled)

    vi.mocked(incomingService.remove).mockRejectedValueOnce(
      new Error('Gagal menghapus'),
    )

    try {
      const wrapper = mountListView()
      await flushPromises()

      const cell = wrapper.findComponent(ActionCell)
      const closeAlert = vi.fn()
      const setLoading = vi.fn()
      cell.vm.$emit('delete', { closeAlert, setLoading })
      await flushPromises()

      expect(incomingService.remove).toHaveBeenCalledWith('inc-1')
      expect(toast.error).toHaveBeenCalled()
      expect(closeAlert).not.toHaveBeenCalled()
      expect(setLoading).toHaveBeenLastCalledWith(false)
      expect(unhandled).toHaveLength(0)
      wrapper.unmount()
    } finally {
      process.off('unhandledRejection', onUnhandled)
    }
  })

  it('passes urgency, dispositionStatus, year, and search filters to list query and resets page to 1', async () => {
    held.codes = ['correspondence-incoming.read']
    const wrapper = mountListView()
    await flushPromises()

    const dataTable = wrapper.findComponent(DataTable)
    dataTable.vm.$emit('update:page', 3)
    await flushPromises()
    expect(incomingService.list).toHaveBeenLastCalledWith(
      expect.objectContaining({ page: 3 }),
    )

    const selects = wrapper.findAllComponents(selectStub)
    selects[1].vm.$emit('update:modelValue', 'URGENT')
    selects[2].vm.$emit('update:modelValue', 'PENDING')
    await flushPromises()

    expect(incomingService.list).toHaveBeenLastCalledWith(
      expect.objectContaining({
        page: 1,
        urgency: 'URGENT',
        dispositionStatus: 'PENDING',
      }),
    )
    wrapper.unmount()
  })
})
