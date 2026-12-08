// @vitest-environment happy-dom
import { defineComponent } from 'vue'
import { QueryClient, VueQueryPlugin } from '@tanstack/vue-query'
import { flushPromises, mount } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { ActionCell } from '@mts241alikhlash/ui'
import { ServiceRequestError } from '@mts241alikhlash/web-shared/utils/service-client'
import { templatesService } from '../services/templatesService'
import TemplatesView from './TemplatesView.vue'

const held = vi.hoisted(() => ({ codes: [] as string[] }))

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

vi.mock('../services/templatesService', () => ({
  templatesService: {
    listCategories: vi.fn(),
    createCategory: vi.fn(),
    updateCategory: vi.fn(),
    deleteCategory: vi.fn(),
    setCategorySequence: vi.fn(),
    listTemplates: vi.fn(),
    createTemplate: vi.fn(),
    updateTemplate: vi.fn(),
    deleteTemplate: vi.fn(),
    duplicateTemplate: vi.fn(),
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

const sampleCategories = [
  {
    id: '11111111-1111-4111-8111-111111111111',
    code: 'STug',
    name: 'Tugas',
    defaultLayout: 'FORMAL_LETTER' as const,
    numberPattern: null,
    sequencePadding: 3,
    description: 'Surat perintah tugas',
    isActive: true,
    sortOrder: 1,
    sequenceYear: 2026,
    lastNumber: 22,
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
  },
]

const sampleTemplates = [
  {
    id: '33333333-3333-4333-8333-333333333333',
    categoryId: '11111111-1111-4111-8111-111111111111',
    name: 'Surat Perintah Tugas',
    layoutType: 'FORMAL_LETTER' as const,
    entitySource: 'EMPLOYEE' as const,
    defaultSubject: 'Surat Perintah Tugas',
    defaultAttachmentLabel: '-',
    showRecipientBlock: false,
    defaultRecipientHtml: null,
    showBasmalah: false,
    showHijriDate: true,
    showClosingMotto: true,
    bodyHtml: '<p>{{nama_pegawai}}</p>',
    decreeSections: null,
    hasAppendix: false,
    appendixTitle: null,
    appendixHtml: null,
    isActive: true,
    createdById: null,
    updatedById: null,
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
  },
]

function mountTemplatesView() {
  return mount(TemplatesView, {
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

describe('TemplatesView', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    vi.mocked(templatesService.listCategories).mockResolvedValue(
      sampleCategories,
    )
    vi.mocked(templatesService.listTemplates).mockResolvedValue(sampleTemplates)
  })

  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('hides category and template mutation controls when lacking correspondence-categories.manage', async () => {
    held.codes = ['correspondence-categories.read']
    const wrapper = mountTemplatesView()
    await flushPromises()

    expect(wrapper.text()).toContain('STug')
    expect(wrapper.find('[data-testid="add-category-button"]').exists()).toBe(
      false,
    )
    expect(wrapper.findAllComponents(ActionCell)).toHaveLength(0)

    const templatesTab = wrapper
      .findAll('[role="tab"]')
      .find((tab) => tab.text().includes('Template Surat'))
    expect(templatesTab).toBeDefined()
    await templatesTab!.trigger('mousedown')
    await flushPromises()

    expect(wrapper.text()).toContain('Surat Perintah Tugas')
    expect(wrapper.find('[data-testid="add-template-button"]').exists()).toBe(
      false,
    )
    expect(wrapper.findAllComponents(ActionCell)).toHaveLength(0)
    wrapper.unmount()
  })

  it('surfaces Indonesian 409 conflict message inside SequenceOffsetDialog when sequence update fails with 409', async () => {
    held.codes = [
      'correspondence-categories.read',
      'correspondence-categories.manage',
    ]
    vi.mocked(templatesService.setCategorySequence).mockRejectedValueOnce(
      new ServiceRequestError(409, {
        statusCode: 409,
        message: 'Conflict',
      }),
    )

    const wrapper = mountTemplatesView()
    await flushPromises()

    const actionCell = wrapper
      .findAllComponents(ActionCell)
      .find((cell) => cell.attributes('data-category-code') === 'STug')
    expect(actionCell).toBeDefined()

    const sequenceAction = actionCell!.props('items')?.[0]
    expect(sequenceAction).toBeDefined()
    sequenceAction!.onClick()
    await flushPromises()

    await wrapper
      .get('[data-testid="sequence-last-number-input"]')
      .setValue('5')
    await wrapper.get('[data-testid="sequence-offset-form"]').trigger('submit')
    await new Promise((resolve) => setTimeout(resolve, 30))
    await flushPromises()

    const dialog = wrapper.get('[data-testid="sequence-offset-dialog"]')
    const alert = dialog.get('[role="alert"]')
    expect(alert.text()).toMatch(/nomor urut|terbit|konflik/i)
    wrapper.unmount()
  })

  it('switches template editor between RichTextEditor and DecreeSectionsEditor when layout changes', async () => {
    held.codes = [
      'correspondence-categories.read',
      'correspondence-categories.manage',
    ]
    const wrapper = mountTemplatesView()
    await flushPromises()

    const templatesTab = wrapper
      .findAll('[role="tab"]')
      .find((tab) => tab.text().includes('Template Surat'))
    await templatesTab!.trigger('mousedown')
    await flushPromises()

    await wrapper.get('[data-testid="add-template-button"]').trigger('click')
    await flushPromises()

    const dialog = wrapper.get('[data-testid="template-editor-dialog"]')
    expect(dialog.find('[aria-label="Isi Template Surat"]').exists()).toBe(true)
    expect(dialog.find('[data-testid="decree-add-decision"]').exists()).toBe(
      false,
    )

    const selects = dialog.findAllComponents(selectStub)
    expect(selects.length).toBeGreaterThanOrEqual(2)
    selects[1]!.vm.$emit('update:modelValue', 'DECREE')
    await flushPromises()

    expect(dialog.find('[data-testid="decree-add-decision"]').exists()).toBe(
      true,
    )
    expect(dialog.find('[aria-label="Isi Template Surat"]').exists()).toBe(
      false,
    )
    wrapper.unmount()
  })
})
