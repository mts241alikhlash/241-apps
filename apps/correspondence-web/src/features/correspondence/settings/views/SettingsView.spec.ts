// @vitest-environment happy-dom
import { defineComponent } from 'vue'
import { QueryClient, VueQueryPlugin } from '@tanstack/vue-query'
import { flushPromises, mount } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { ActionCell } from '@mts241alikhlash/ui'
import { settingsService } from '../services/settingsService'
import SettingsView from './SettingsView.vue'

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
    warning: vi.fn(),
    error: vi.fn(),
  },
}))

vi.mock('../services/settingsService', () => ({
  settingsService: {
    getSetting: vi.fn(),
    updateSetting: vi.fn(),
    uploadAsset: vi.fn(),
    downloadAssetOrNull: vi.fn(),
    listSigners: vi.fn(),
    createSigner: vi.fn(),
    updateSigner: vi.fn(),
    deleteSigner: vi.fn(),
    uploadSignerSignature: vi.fn(),
    downloadSignatureOrNull: vi.fn(),
  },
}))

const passthrough = defineComponent({ template: '<div><slot /></div>' })
const dialogStub = defineComponent({
  props: { open: Boolean },
  emits: ['update:open'],
  template: '<div v-if="open"><slot /></div>',
})

const stubs = {
  Dialog: dialogStub,
  DialogContent: passthrough,
  DialogHeader: passthrough,
  DialogTitle: passthrough,
  DialogDescription: passthrough,
  DialogBody: passthrough,
  DialogFooter: passthrough,
  Tooltip: passthrough,
  TooltipTrigger: passthrough,
  TooltipContent: passthrough,
  TooltipProvider: passthrough,
}

const sampleSetting = {
  id: '00000000-0000-4000-8000-000000000001',
  key: 'default',
  institutionCode: 'PPI-MTs',
  defaultCity: 'Bandung',
  arabicInstitutionName: 'المدرسة الثانوية برساتوان إسلام ٢٤١ الإخلاص',
  institutionTitle: 'MADRASAH TSANAWIYAH PERSIS 241 AL-IKHLASH',
  addressLines: 'Bandung, Jawa Barat',
  phone: '022-5550101',
  email: 'surat@mts241.sch.id',
  accreditationBar: 'NSM 121232040001 · Terakreditasi A',
  logoStorageKey: 'correspondence/assets/logo.png',
  stampStorageKey: null,
  basmalahStorageKey: null,
  closingMottoArabic: 'اللَّهُ يَأْخُذُ بِأَيْدِيْنَا',
  defaultNumberPattern: '{seq}/{inst}/{code}/{romanMonth}/{year}',
  updatedById: null,
  createdAt: '2026-01-01T00:00:00.000Z',
  updatedAt: '2026-01-01T00:00:00.000Z',
}

const sampleSigners = [
  {
    id: '22222222-2222-4222-8222-222222222222',
    employeeId: null,
    userId: null,
    name: 'H. Ahmad Fauzi, S.Pd.I.',
    title: 'Kepala Madrasah',
    nip: '197801012005011001',
    signatureStorageKey: null,
    isDefault: true,
    isActive: true,
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
  },
]

function mountSettingsView() {
  return mount(SettingsView, {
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

describe('SettingsView', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    vi.mocked(settingsService.getSetting).mockResolvedValue(sampleSetting)
    vi.mocked(settingsService.listSigners).mockResolvedValue(sampleSigners)
    vi.mocked(settingsService.downloadAssetOrNull).mockResolvedValue(null)
    vi.mocked(settingsService.downloadSignatureOrNull).mockResolvedValue(null)
    vi.mocked(settingsService.updateSetting).mockResolvedValue(sampleSetting)
  })

  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('hides save buttons, file dropzones, and signer mutation controls when lacking correspondence-settings.manage', async () => {
    held.codes = ['correspondence-settings.read']
    const wrapper = mountSettingsView()
    await flushPromises()

    expect(wrapper.find('[data-testid="save-settings-button"]').exists()).toBe(
      false,
    )
    expect(wrapper.findAll('[data-slot="file-dropzone"]')).toHaveLength(0)

    const signersTab = wrapper
      .findAll('[role="tab"]')
      .find((tab) => tab.text().includes('Penandatangan'))
    expect(signersTab).toBeDefined()
    await signersTab!.trigger('mousedown')
    await flushPromises()

    expect(wrapper.text()).toContain('H. Ahmad Fauzi, S.Pd.I.')
    expect(wrapper.find('[data-testid="add-signer-button"]').exists()).toBe(
      false,
    )
    expect(wrapper.findAllComponents(ActionCell)).toHaveLength(0)
    wrapper.unmount()
  })

  it('shows save button, file dropzones, and signer mutation controls when user has correspondence-settings.manage', async () => {
    held.codes = [
      'correspondence-settings.read',
      'correspondence-settings.manage',
    ]
    const wrapper = mountSettingsView()
    await flushPromises()

    expect(wrapper.find('[data-testid="save-settings-button"]').exists()).toBe(
      true,
    )
    expect(
      wrapper.findAll('[data-slot="file-dropzone"]').length,
    ).toBeGreaterThanOrEqual(2)

    const signersTab = wrapper
      .findAll('[role="tab"]')
      .find((tab) => tab.text().includes('Penandatangan'))
    expect(signersTab).toBeDefined()
    await signersTab!.trigger('mousedown')
    await flushPromises()

    expect(wrapper.find('[data-testid="add-signer-button"]').exists()).toBe(
      true,
    )
    expect(wrapper.findAllComponents(ActionCell).length).toBeGreaterThanOrEqual(
      1,
    )
    wrapper.unmount()
  })

  it('saves updated letterhead settings and creates a new signer when permitted', async () => {
    held.codes = [
      'correspondence-settings.read',
      'correspondence-settings.manage',
    ]
    vi.mocked(settingsService.createSigner).mockResolvedValue({
      ...sampleSigners[0],
      id: '33333333-3333-4333-8333-333333333333',
      name: 'Wakil Kepala',
      title: 'Wakamad Kurikulum',
    })

    const wrapper = mountSettingsView()
    await flushPromises()

    await wrapper.get('input[name="defaultCity"]').setValue('Kab. Bandung')
    await wrapper.get('form').trigger('submit')
    await new Promise((resolve) => setTimeout(resolve, 30))
    await flushPromises()

    expect(settingsService.updateSetting).toHaveBeenCalledWith(
      expect.objectContaining({
        defaultCity: 'Kab. Bandung',
      }),
    )

    const signersTab = wrapper
      .findAll('[role="tab"]')
      .find((tab) => tab.text().includes('Penandatangan'))
    await signersTab!.trigger('mousedown')
    await flushPromises()

    await wrapper.get('[data-testid="add-signer-button"]').trigger('click')
    await flushPromises()

    const dialog = wrapper.get('[data-testid="signer-form-dialog"]')
    await dialog.get('input[name="name"]').setValue('Wakil Kepala')
    await dialog.get('input[name="title"]').setValue('Wakamad Kurikulum')
    await dialog.get('form').trigger('submit')
    await new Promise((resolve) => setTimeout(resolve, 30))
    await flushPromises()

    expect(settingsService.createSigner).toHaveBeenCalledWith(
      expect.objectContaining({
        name: 'Wakil Kepala',
        title: 'Wakamad Kurikulum',
      }),
    )
    wrapper.unmount()
  })

  it('switches to edit mode on signature upload failure after signer creation so retry updates instead of creating a duplicate', async () => {
    held.codes = [
      'correspondence-settings.read',
      'correspondence-settings.manage',
    ]
    const createdSigner = {
      ...sampleSigners[0],
      id: '44444444-4444-4444-8444-444444444444',
      name: 'Pejabat Baru',
      title: 'Wakamad Kesiswaan',
      nip: null,
      isDefault: false,
      isActive: true,
      signatureStorageKey: null,
    }
    vi.mocked(settingsService.createSigner).mockResolvedValue(createdSigner)
    vi.mocked(settingsService.updateSigner).mockResolvedValue(createdSigner)
    vi.mocked(settingsService.uploadSignerSignature)
      .mockRejectedValueOnce(new Error('Upload tanda tangan gagal'))
      .mockResolvedValueOnce({
        ...createdSigner,
        signatureStorageKey: 'correspondence/signatures/new.png',
      })

    const wrapper = mountSettingsView()
    await flushPromises()

    const signersTab = wrapper
      .findAll('[role="tab"]')
      .find((tab) => tab.text().includes('Penandatangan'))
    await signersTab!.trigger('mousedown')
    await flushPromises()

    await wrapper.get('[data-testid="add-signer-button"]').trigger('click')
    await flushPromises()

    const dialog = wrapper.get('[data-testid="signer-form-dialog"]')
    await dialog.get('input[name="name"]').setValue('Pejabat Baru')
    await dialog.get('input[name="title"]').setValue('Wakamad Kesiswaan')

    const fileInput = dialog.get('input[type="file"]')
    const pngFile = new File(['png-bytes'], 'ttd.png', { type: 'image/png' })
    Object.defineProperty(fileInput.element, 'files', {
      value: [pngFile],
      configurable: true,
    })
    await fileInput.trigger('change')
    await flushPromises()

    await dialog.get('form').trigger('submit')
    await new Promise((resolve) => setTimeout(resolve, 30))
    await flushPromises()

    expect(settingsService.createSigner).toHaveBeenCalledTimes(1)
    expect(settingsService.uploadSignerSignature).toHaveBeenCalledTimes(1)
    expect(wrapper.find('[data-testid="signer-form-dialog"]').exists()).toBe(
      true,
    )

    await wrapper
      .get('[data-testid="signer-form-dialog"] form')
      .trigger('submit')
    await new Promise((resolve) => setTimeout(resolve, 30))
    await flushPromises()

    expect(settingsService.createSigner).toHaveBeenCalledTimes(1)
    expect(settingsService.updateSigner).toHaveBeenCalledTimes(1)
    expect(settingsService.updateSigner).toHaveBeenCalledWith(
      createdSigner.id,
      expect.objectContaining({
        name: 'Pejabat Baru',
        title: 'Wakamad Kesiswaan',
      }),
    )
    expect(settingsService.uploadSignerSignature).toHaveBeenCalledTimes(2)
    expect(settingsService.uploadSignerSignature).toHaveBeenLastCalledWith(
      createdSigner.id,
      pngFile,
    )
    expect(wrapper.find('[data-testid="signer-form-dialog"]').exists()).toBe(
      false,
    )
    wrapper.unmount()
  })
})
