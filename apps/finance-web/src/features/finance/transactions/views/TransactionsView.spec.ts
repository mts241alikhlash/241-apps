// @vitest-environment happy-dom
import { flushPromises, mount } from '@vue/test-utils'
import { QueryClient, VueQueryPlugin } from '@tanstack/vue-query'
import { defineComponent } from 'vue'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { ActionCell } from '@mts241alikhlash/ui'
import { toast } from 'vue-sonner'
import { accountsApi } from '../../settings/api/accountsApi'
import { fundsApi } from '../../settings/api/fundsApi'
import { transactionsApi } from '../api/transactionsApi'
import TransactionsView from './TransactionsView.vue'

const held = vi.hoisted(() => ({ codes: [] as string[] }))

vi.mock('@mts241alikhlash/platform/auth', () => ({
  useAuthSession: () => ({
    hasPermission: (code: string) => held.codes.includes(code),
  }),
}))

vi.mock('../api/transactionsApi', () => ({
  transactionsApi: {
    list: vi.fn(),
    getById: vi.fn(),
    create: vi.fn(),
    update: vi.fn(),
    submit: vi.fn(),
    approve: vi.fn(),
    reject: vi.fn(),
    void: vi.fn(),
    uploadProof: vi.fn(),
    downloadProof: vi.fn(),
  },
}))

vi.mock('../../settings/api/accountsApi', () => ({
  accountsApi: {
    listCashAccounts: vi.fn(),
  },
}))

vi.mock('../../settings/api/fundsApi', () => ({
  fundsApi: {
    listFunds: vi.fn(),
    listCategories: vi.fn(),
  },
}))

vi.mock('vue-sonner', () => ({
  toast: { success: vi.fn(), error: vi.fn() },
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
const comboboxStub = defineComponent({
  name: 'AppComboboxStub',
  props: {
    modelValue: String,
    options: Array,
    disabled: Boolean,
    placeholder: String,
    id: String,
  },
  emits: ['update:modelValue'],
  template:
    '<select :id="id" :value="modelValue ?? \'\'" :disabled="disabled" @change="$emit(\'update:modelValue\', $event.target.value)"><option value="">{{ placeholder }}</option><option v-for="opt in options" :key="opt.value" :value="opt.value">{{ opt.label }}</option></select>',
})
const dateInputStub = defineComponent({
  props: { modelValue: String, disabled: Boolean },
  emits: ['update:modelValue'],
  template:
    '<input type="date" :disabled="disabled" :value="modelValue" @input="$emit(\'update:modelValue\', $event.target.value)" />',
})
const dateRangeStub = defineComponent({
  props: { modelValue: Object, disabled: Boolean },
  emits: ['update:modelValue'],
  template: '<div data-testid="date-range-stub" />',
})
const numberInputStub = defineComponent({
  props: {
    modelValue: [Number, String],
    disabled: Boolean,
    prefix: String,
    thousands: Boolean,
    numeric: Boolean,
  },
  emits: ['update:modelValue'],
  template:
    '<input type="number" :disabled="disabled" :value="modelValue ?? 0" @input="$emit(\'update:modelValue\', Number($event.target.value))" />',
})
const checkboxStub = defineComponent({
  props: { modelValue: Boolean, disabled: Boolean, id: String },
  emits: ['update:modelValue'],
  template:
    '<input type="checkbox" :id="id" :checked="modelValue" :disabled="disabled" @change="$emit(\'update:modelValue\', $event.target.checked)" />',
})

const stubs = {
  Dialog: dialogStub,
  DialogContent: passthrough,
  DialogHeader: passthrough,
  DialogTitle: passthrough,
  DialogDescription: passthrough,
  DialogBody: passthrough,
  DialogFooter: passthrough,
  AlertDialog: dialogStub,
  AlertDialogContent: passthrough,
  AlertDialogHeader: passthrough,
  AlertDialogTitle: passthrough,
  AlertDialogDescription: passthrough,
  AlertDialogFooter: passthrough,
  Select: selectStub,
  SelectTrigger: passthrough,
  SelectValue: passthrough,
  SelectContent: passthrough,
  SelectItem: selectItemStub,
  AppCombobox: comboboxStub,
  DatePicker: dateInputStub,
  DateRangePicker: dateRangeStub,
  FormattedNumberInput: numberInputStub,
  Checkbox: checkboxStub,
  Tooltip: passthrough,
  TooltipTrigger: passthrough,
  TooltipContent: passthrough,
  TooltipProvider: passthrough,
}

const sampleCashAccounts = [
  {
    id: 'ca-1',
    code: 'KAS_TUNAI',
    name: 'Kas Tunai Bendahara',
    type: 'CASH' as const,
    bankName: null,
    accountNumber: null,
    accountHolder: null,
    coaAccountId: 'coa-1101',
    isDefault: true,
    isActive: true,
    balance: 2000000,
    createdAt: '2026-12-01T00:00:00.000Z',
    updatedAt: '2026-12-01T00:00:00.000Z',
  },
]

const sampleFunds = [
  {
    id: 'fund-spp',
    code: 'SPP',
    name: 'Dana SPP',
    restriction: 'UNRESTRICTED' as const,
    kind: 'OPERATIONAL' as const,
    description: null,
    isSystem: false,
    isActive: true,
    sortOrder: 1,
    createdAt: '2026-12-01T00:00:00.000Z',
    updatedAt: '2026-12-01T00:00:00.000Z',
    cashBalance: 1500000,
  },
  {
    id: 'fund-tab',
    code: 'TABUNGAN',
    name: 'Tabungan Santri',
    restriction: 'RESTRICTED' as const,
    kind: 'SAVINGS' as const,
    description: null,
    isSystem: true,
    isActive: true,
    sortOrder: 2,
    createdAt: '2026-12-01T00:00:00.000Z',
    updatedAt: '2026-12-01T00:00:00.000Z',
    cashBalance: 500000,
  },
]

const sampleCategories = [
  {
    id: 'cat-in',
    fundId: 'fund-spp',
    code: 'INFAQ',
    name: 'Infaq Operasional',
    direction: 'INFLOW' as const,
    scope: 'GENERAL' as const,
    coaAccountId: 'coa-4102',
    isActive: true,
    createdAt: '2026-12-01T00:00:00.000Z',
    updatedAt: '2026-12-01T00:00:00.000Z',
  },
  {
    id: 'cat-out',
    fundId: 'fund-spp',
    code: 'ATK',
    name: 'Pembelian ATK',
    direction: 'OUTFLOW' as const,
    scope: 'GENERAL' as const,
    coaAccountId: 'coa-5101',
    isActive: true,
    createdAt: '2026-12-01T00:00:00.000Z',
    updatedAt: '2026-12-01T00:00:00.000Z',
  },
]

const sampleTransactions = [
  {
    id: 'tx-draft',
    documentNumber: 'KK-202612-0001',
    direction: 'OUTFLOW' as const,
    transactionDate: '2026-12-04T00:00:00.000Z',
    cashAccountId: 'ca-1',
    fundId: 'fund-spp',
    categoryId: 'cat-out',
    amount: 150000,
    description: 'Beli spidol dan kertas',
    counterparty: 'Toko Jaya',
    proofFileId: null,
    proofFile: null,
    status: 'DRAFT' as const,
    budgetWarningConfirmed: false,
    createdBy: 'u-1',
    submittedAt: null,
    approvedBy: null,
    approvedAt: null,
    rejectionReason: null,
    voidReason: null,
    journalEntryId: null,
    createdAt: '2026-12-04T00:00:00.000Z',
    updatedAt: '2026-12-04T00:00:00.000Z',
  },
  {
    id: 'tx-approved',
    documentNumber: 'KM-202612-0001',
    direction: 'INFLOW' as const,
    transactionDate: '2026-12-03T00:00:00.000Z',
    cashAccountId: 'ca-1',
    fundId: 'fund-spp',
    categoryId: 'cat-in',
    amount: 500000,
    description: 'Donasi kegiatan',
    counterparty: 'Wali Santri',
    proofFileId: 'pf-1',
    proofFile: {
      id: 'pf-1',
      originalName: 'kwitansi.pdf',
      mimeType: 'application/pdf',
      sizeBytes: 1200,
      storageKey: 'finance/proofs/tx-approved',
      uploadedBy: 'u-1',
      createdAt: '2026-12-03T00:00:00.000Z',
    },
    status: 'APPROVED' as const,
    budgetWarningConfirmed: false,
    createdBy: 'u-1',
    submittedAt: null,
    approvedBy: 'u-1',
    approvedAt: '2026-12-03T00:00:00.000Z',
    rejectionReason: null,
    voidReason: null,
    journalEntryId: 'je-1',
    createdAt: '2026-12-03T00:00:00.000Z',
    updatedAt: '2026-12-03T00:00:00.000Z',
  },
]

function mountView() {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  })
  const invalidateSpy = vi.spyOn(queryClient, 'invalidateQueries')
  const wrapper = mount(TransactionsView, {
    global: {
      plugins: [[VueQueryPlugin, { queryClient }]],
      stubs,
    },
  })
  return { wrapper, invalidateSpy }
}

describe('TransactionsView', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    held.codes = [
      'finance-transactions.read',
      'finance-transactions.create',
      'finance-transactions.submit',
    ]
    vi.mocked(transactionsApi.list).mockResolvedValue({
      data: sampleTransactions,
      meta: { total: 2, page: 1, limit: 10, totalPages: 1 },
    })
    vi.mocked(accountsApi.listCashAccounts).mockResolvedValue(
      sampleCashAccounts,
    )
    vi.mocked(fundsApi.listFunds).mockResolvedValue(sampleFunds)
    vi.mocked(fundsApi.listCategories).mockResolvedValue(sampleCategories)
  })

  it('validates amount > 0 with FormattedNumberInput, excludes SAVINGS funds, shows FileDropzone (PDF/JPG/PNG max 5 MB), and hides approveImmediately without finance-transactions.approve', async () => {
    const { wrapper } = mountView()
    await flushPromises()

    expect(
      wrapper.find('[data-testid="transactions-mobile-filter"]').exists(),
    ).toBe(true)
    expect(wrapper.text()).not.toContain('Tabungan Santri')

    await wrapper.get('[data-testid="add-transaction-button"]').trigger('click')
    await flushPromises()

    const dialog = wrapper.get('[data-testid="transaction-form-dialog"]')
    expect(
      dialog.find('[data-testid="approve-immediately-checkbox"]').exists(),
    ).toBe(false)
    expect(dialog.find('[data-slot="file-dropzone"]').exists()).toBe(true)

    const fundSelect = dialog.get('[data-testid="tx-fund-select"]')
    expect(fundSelect.text()).toContain('Dana SPP')
    expect(fundSelect.text()).not.toContain('Tabungan Santri')

    await fundSelect.setValue('fund-spp')
    await flushPromises()

    const categorySelect = dialog.get('[data-testid="tx-category-select"]')
    expect(categorySelect.text()).toContain('Pembelian ATK')
    expect(categorySelect.text()).not.toContain('Infaq Operasional')

    const largeFile = new File([new Uint8Array(6 * 1024 * 1024)], 'big.pdf', {
      type: 'application/pdf',
    })
    const fileInput = dialog.get('input[type="file"]')
    Object.defineProperty(fileInput.element, 'files', {
      value: [largeFile],
      configurable: true,
    })
    await fileInput.trigger('change')
    await flushPromises()
    expect(dialog.text()).toContain('5 MB')

    const wrongTypeFile = new File(['hello'], 'notes.txt', {
      type: 'text/plain',
    })
    Object.defineProperty(fileInput.element, 'files', {
      value: [wrongTypeFile],
      configurable: true,
    })
    await fileInput.trigger('change')
    await flushPromises()
    expect(dialog.text()).toContain('PDF, JPG, atau PNG')

    await dialog.get('[data-testid="tx-amount-input"]').setValue('0')
    await dialog.get('textarea[name="description"]').setValue('Beli kertas')
    await categorySelect.setValue('cat-out')
    await dialog.get('form').trigger('submit')
    await new Promise((resolve) => setTimeout(resolve, 30))
    await flushPromises()

    expect(transactionsApi.create).not.toHaveBeenCalled()
    expect(dialog.text()).toContain('Nominal harus lebih dari 0')
    wrapper.unmount()
  })

  it('shows approveImmediately when finance-transactions.approve is held, uploads valid proof on create, and invalidates related queries', async () => {
    held.codes = [
      'finance-transactions.read',
      'finance-transactions.create',
      'finance-transactions.submit',
      'finance-transactions.approve',
      'finance-transactions.void',
    ]
    const createdTx = {
      ...sampleTransactions[0],
      id: 'tx-created',
      status: 'APPROVED' as const,
      journalEntryId: 'je-2',
    }
    vi.mocked(transactionsApi.create).mockResolvedValue(createdTx)
    vi.mocked(transactionsApi.uploadProof).mockResolvedValue({
      ...createdTx,
      proofFileId: 'pf-new',
    })

    const { wrapper, invalidateSpy } = mountView()
    await flushPromises()

    await wrapper.get('[data-testid="add-transaction-button"]').trigger('click')
    await flushPromises()

    const dialog = wrapper.get('[data-testid="transaction-form-dialog"]')
    const approveCheck = dialog.get(
      '[data-testid="approve-immediately-checkbox"]',
    )
    await approveCheck.setValue(true)

    await dialog.get('[data-testid="tx-fund-select"]').setValue('fund-spp')
    await flushPromises()
    await dialog.get('[data-testid="tx-category-select"]').setValue('cat-out')
    await dialog.get('[data-testid="tx-amount-input"]').setValue('250000')
    await dialog
      .get('textarea[name="description"]')
      .setValue('Pembelian perlengkapan')

    const validFile = new File(['%PDF-1.4'], 'nota.pdf', {
      type: 'application/pdf',
    })
    const fileInput = dialog.get('input[type="file"]')
    Object.defineProperty(fileInput.element, 'files', {
      value: [validFile],
      configurable: true,
    })
    await fileInput.trigger('change')
    await flushPromises()

    await dialog.get('form').trigger('submit')
    await new Promise((resolve) => setTimeout(resolve, 30))
    await flushPromises()

    expect(transactionsApi.create).toHaveBeenCalledWith(
      expect.objectContaining({
        direction: 'OUTFLOW',
        fundId: 'fund-spp',
        categoryId: 'cat-out',
        amount: 250000,
        approveImmediately: true,
      }),
    )
    expect(transactionsApi.uploadProof).toHaveBeenCalledWith(
      'tx-created',
      validFile,
    )

    for (const key of [
      ['finance', 'transactions'],
      ['finance', 'dashboard'],
      ['finance', 'accounts'],
      ['finance', 'cash-accounts'],
      ['finance', 'funds'],
      ['finance', 'journals'],
    ]) {
      expect(invalidateSpy).toHaveBeenCalledWith({ queryKey: key })
    }
    wrapper.unmount()
  })

  it('supports submit on DRAFT outflow and void with required voidReason on APPROVED transaction', async () => {
    held.codes = [
      'finance-transactions.read',
      'finance-transactions.create',
      'finance-transactions.submit',
      'finance-transactions.void',
    ]
    vi.mocked(transactionsApi.submit).mockResolvedValue({
      ...sampleTransactions[0],
      status: 'PENDING_APPROVAL',
    })
    vi.mocked(transactionsApi.void).mockResolvedValue({
      ...sampleTransactions[1],
      status: 'VOIDED',
      voidReason: 'Salah nominal',
    })

    const { wrapper, invalidateSpy } = mountView()
    await flushPromises()

    const cells = wrapper.findAllComponents(ActionCell)
    const draftCell = cells.find(
      (cell) => cell.attributes('data-tx-id') === 'tx-draft',
    )
    const approvedCell = cells.find(
      (cell) => cell.attributes('data-tx-id') === 'tx-approved',
    )
    expect(draftCell).toBeDefined()
    expect(approvedCell).toBeDefined()

    const submitItem = (
      draftCell!.props('items') as { label: string; onClick: () => void }[]
    ).find((item) => item.label.includes('Ajukan'))
    expect(submitItem).toBeDefined()
    submitItem!.onClick()
    await flushPromises()
    expect(transactionsApi.submit).toHaveBeenCalledWith('tx-draft')

    const voidItem = (
      approvedCell!.props('items') as { label: string; onClick: () => void }[]
    ).find((item) => item.label.includes('Batalkan'))
    expect(voidItem).toBeDefined()
    voidItem!.onClick()
    await flushPromises()

    const voidDialog = wrapper.get('[data-testid="void-reason-dialog"]')
    await voidDialog.get('form').trigger('submit')
    await new Promise((resolve) => setTimeout(resolve, 30))
    await flushPromises()
    expect(transactionsApi.void).not.toHaveBeenCalled()
    expect(voidDialog.text()).toContain('wajib diisi')

    await voidDialog
      .get('textarea[name="voidReason"]')
      .setValue('Salah nominal')
    await voidDialog.get('form').trigger('submit')
    await new Promise((resolve) => setTimeout(resolve, 30))
    await flushPromises()

    expect(transactionsApi.void).toHaveBeenCalledWith('tx-approved', {
      voidReason: 'Salah nominal',
    })
    expect(invalidateSpy).toHaveBeenCalledWith({
      queryKey: ['finance', 'journals'],
    })

    vi.mocked(transactionsApi.update).mockResolvedValue({
      ...sampleTransactions[0],
      amount: 175000,
    })
    vi.mocked(transactionsApi.downloadProof).mockResolvedValue(
      new Blob(['%PDF-1.4'], { type: 'application/pdf' }),
    )
    URL.createObjectURL = vi.fn(() => 'blob:proof-dl')
    URL.revokeObjectURL = vi.fn()

    const downloadItem = (
      approvedCell!.props('items') as { label: string; onClick: () => void }[]
    ).find((item) => item.label.includes('Unduh Bukti'))
    expect(downloadItem).toBeDefined()
    downloadItem!.onClick()
    await flushPromises()
    expect(transactionsApi.downloadProof).toHaveBeenCalledWith('tx-approved')

    draftCell!.vm.$emit('edit')
    await flushPromises()
    const editDialog = wrapper.get('[data-testid="transaction-form-dialog"]')
    await editDialog.get('[data-testid="tx-amount-input"]').setValue('175000')
    await editDialog.get('form').trigger('submit')
    await new Promise((resolve) => setTimeout(resolve, 30))
    await flushPromises()
    expect(transactionsApi.update).toHaveBeenCalledWith(
      'tx-draft',
      expect.objectContaining({ amount: 175000 }),
    )
    wrapper.unmount()
  })

  it('clears categoryId synchronously when switching direction while categories are empty or loading', async () => {
    const { wrapper } = mountView()
    await flushPromises()

    await wrapper.get('[data-testid="add-transaction-button"]').trigger('click')
    await flushPromises()

    const dialog = wrapper.get('[data-testid="transaction-form-dialog"]')
    await dialog.get('[data-testid="tx-fund-select"]').setValue('fund-spp')
    await flushPromises()

    const categorySelect = dialog.get('[data-testid="tx-category-select"]')
    await categorySelect.setValue('cat-out')
    expect((categorySelect.element as HTMLSelectElement).value).toBe('cat-out')

    vi.mocked(fundsApi.listCategories).mockResolvedValue([])
    const directionSelect = dialog.findComponent({ name: 'SelectStub' })
    directionSelect.vm.$emit('update:modelValue', 'INFLOW')
    await flushPromises()

    expect((categorySelect.element as HTMLSelectElement).value).toBe('')
    await dialog.get('[data-testid="tx-amount-input"]').setValue('100000')
    await dialog.get('textarea[name="description"]').setValue('Tes ganti arah')
    await dialog.get('form').trigger('submit')
    await new Promise((resolve) => setTimeout(resolve, 30))
    await flushPromises()
    expect(transactionsApi.create).not.toHaveBeenCalled()
    wrapper.unmount()
  })

  it('invalidates cache if update proof fails, catches detail submit/upload errors, suppresses over-budget toast, and gates list without read permission', async () => {
    held.codes = [
      'finance-transactions.read',
      'finance-transactions.create',
      'finance-transactions.submit',
      'finance-transactions.approve',
    ]
    vi.mocked(transactionsApi.update).mockResolvedValue({
      ...sampleTransactions[0],
      amount: 190000,
    })
    vi.mocked(transactionsApi.uploadProof).mockRejectedValue(
      new Error('Upload gagal'),
    )
    vi.mocked(transactionsApi.submit).mockRejectedValue(
      new Error('Submit gagal'),
    )

    const { wrapper, invalidateSpy } = mountView()
    await flushPromises()

    const draftCell = wrapper
      .findAllComponents(ActionCell)
      .find((cell) => cell.attributes('data-tx-id') === 'tx-draft')
    draftCell!.vm.$emit('edit')
    await flushPromises()

    const editDialog = wrapper.get('[data-testid="transaction-form-dialog"]')
    await editDialog.get('[data-testid="tx-amount-input"]').setValue('190000')
    const validFile = new File(['%PDF-1.4'], 'nota.pdf', {
      type: 'application/pdf',
    })
    const editFileInput = editDialog.get('input[type="file"]')
    Object.defineProperty(editFileInput.element, 'files', {
      value: [validFile],
      configurable: true,
    })
    await editFileInput.trigger('change')
    await editDialog.get('form').trigger('submit')
    await new Promise((resolve) => setTimeout(resolve, 30))
    await flushPromises()

    expect(transactionsApi.update).toHaveBeenCalled()
    expect(invalidateSpy).toHaveBeenCalledWith({
      queryKey: ['finance', 'transactions'],
    })
    expect(toast.error).toHaveBeenCalledTimes(1)
    expect(toast.success).not.toHaveBeenCalled()

    vi.clearAllMocks()
    vi.mocked(transactionsApi.submit).mockRejectedValue(
      new Error('Submit gagal'),
    )
    vi.mocked(transactionsApi.uploadProof).mockRejectedValue(
      new Error('Detail upload gagal'),
    )

    draftCell!.vm.$emit('view')
    await flushPromises()
    const detailDialog = wrapper.get(
      '[data-testid="transaction-detail-dialog"]',
    )
    const submitDetailBtn = detailDialog
      .findAll('button')
      .find((btn) => btn.text().includes('Ajukan Persetujuan'))
    await submitDetailBtn!.trigger('click')
    await flushPromises()
    expect(
      wrapper.find('[data-testid="transaction-detail-dialog"]').exists(),
    ).toBe(true)
    expect(toast.error).toHaveBeenCalledTimes(1)

    const detailFileInput = detailDialog.get('input[type="file"]')
    Object.defineProperty(detailFileInput.element, 'files', {
      value: [validFile],
      configurable: true,
    })
    await detailFileInput.trigger('change')
    await flushPromises()
    expect(transactionsApi.uploadProof).toHaveBeenCalledWith(
      'tx-draft',
      validFile,
    )
    expect(toast.error).toHaveBeenCalledTimes(2)

    await detailDialog
      .findAll('button')
      .find((btn) => btn.text().trim() === 'Tutup')!
      .trigger('click')
    await flushPromises()

    vi.clearAllMocks()
    vi.mocked(transactionsApi.create)
      .mockRejectedValueOnce({
        response: {
          data: {
            code: 'OVER_BUDGET_CONFIRMATION_REQUIRED',
            message:
              'Outflow exceeds RAPBM budget line limit (planned: 800000, realized: 300000, projected: 1299000, overage: 499000). Confirm with confirmOverBudget: true to proceed.',
          },
        },
      })
      .mockResolvedValueOnce({
        ...sampleTransactions[0],
        id: 'tx-over-ok',
        status: 'APPROVED',
        budgetWarningConfirmed: true,
        amount: 999000,
      })

    await wrapper.get('[data-testid="add-transaction-button"]').trigger('click')
    await flushPromises()
    const createDialog = wrapper.get('[data-testid="transaction-form-dialog"]')
    await createDialog
      .get('[data-testid="approve-immediately-checkbox"]')
      .setValue(true)
    await createDialog
      .get('[data-testid="tx-fund-select"]')
      .setValue('fund-spp')
    await flushPromises()
    await createDialog
      .get('[data-testid="tx-category-select"]')
      .setValue('cat-out')
    await createDialog.get('[data-testid="tx-amount-input"]').setValue('999000')
    await createDialog
      .get('textarea[name="description"]')
      .setValue('Belanja besar')
    await createDialog.get('form').trigger('submit')
    await new Promise((resolve) => setTimeout(resolve, 30))
    await flushPromises()

    expect(toast.error).not.toHaveBeenCalled()
    expect(createDialog.text()).toContain(
      'Konfirmasi lanjutkan transaksi meskipun melebihi anggaran',
    )
    const overBudgetDialog = wrapper.get(
      '[data-testid="over-budget-confirm-dialog"]',
    )
    expect(overBudgetDialog.text()).toContain('Dana SPP')
    expect(overBudgetDialog.text()).toContain('Pembelian ATK')
    expect(overBudgetDialog.text()).toContain('800.000')
    expect(overBudgetDialog.text()).toContain('300.000')
    expect(overBudgetDialog.text()).toContain('999.000')
    expect(overBudgetDialog.text()).toContain('499.000')

    await overBudgetDialog
      .get('[data-testid="confirm-over-budget-button"]')
      .trigger('click')
    await flushPromises()

    expect(transactionsApi.create).toHaveBeenLastCalledWith(
      expect.objectContaining({
        amount: 999000,
        approveImmediately: true,
        confirmOverBudget: true,
      }),
    )
    expect(
      wrapper.find('[data-testid="over-budget-confirm-dialog"]').exists(),
    ).toBe(false)
    wrapper.unmount()

    vi.clearAllMocks()
    held.codes = ['finance-transactions.create']
    const noRead = mountView()
    await flushPromises()
    expect(transactionsApi.list).not.toHaveBeenCalled()
    expect(
      noRead.wrapper
        .find('[data-testid="transactions-no-read-alert"]')
        .exists(),
    ).toBe(true)
    noRead.wrapper.unmount()
  })
})
