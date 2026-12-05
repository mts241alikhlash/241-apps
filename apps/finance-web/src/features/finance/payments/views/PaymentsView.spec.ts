// @vitest-environment happy-dom
import { flushPromises, mount } from '@vue/test-utils'
import { QueryClient, VueQueryPlugin } from '@tanstack/vue-query'
import { defineComponent } from 'vue'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { toast } from 'vue-sonner'
import { billsApi } from '../../bills/api/billsApi'
import { accountsApi } from '../../settings/api/accountsApi'
import { referencesApi } from '../../shared/api/referencesApi'
import { paymentsApi } from '../api/paymentsApi'
import PaymentsView from './PaymentsView.vue'

const held = vi.hoisted(() => ({ codes: [] as string[] }))

vi.mock('@mts241alikhlash/platform/auth', () => ({
  useAuthSession: () => ({
    hasPermission: (code: string) => held.codes.includes(code),
  }),
}))

vi.mock('../api/paymentsApi', () => ({
  paymentsApi: {
    list: vi.fn(),
    getById: vi.fn(),
    getReceipt: vi.fn(),
    create: vi.fn(),
    void: vi.fn(),
    uploadProof: vi.fn(),
    downloadProof: vi.fn(),
  },
}))

vi.mock('../../bills/api/billsApi', () => ({
  billsApi: {
    list: vi.fn(),
  },
}))

vi.mock('../../settings/api/accountsApi', () => ({
  accountsApi: {
    listCashAccounts: vi.fn(),
  },
}))

vi.mock('../../shared/api/referencesApi', () => ({
  referencesApi: {
    searchStudents: vi.fn(),
    searchApplicants: vi.fn(),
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
  template:
    '<select :value="modelValue ?? \'\'" :disabled="disabled" @change="$emit(\'update:modelValue\', $event.target.value)"><slot /></select>',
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
const dropzoneStub = defineComponent({
  name: 'FileDropzoneStub',
  props: {
    fileName: String,
    clearable: Boolean,
    disabled: Boolean,
    invalid: Boolean,
    accept: String,
    hint: String,
  },
  emits: ['change', 'clear'],
  template:
    '<div><input type="file" :disabled="disabled" @change="$emit(\'change\', $event)" /><button v-if="clearable" type="button" data-testid="clear-dropzone" @click="$emit(\'clear\')">Hapus</button><span v-if="fileName">{{ fileName }}</span></div>',
})
const actionCellStub = defineComponent({
  name: 'ActionCellStub',
  props: {
    items: Array,
    viewLabel: String,
    hideEdit: Boolean,
    hideDelete: Boolean,
  },
  template:
    '<div><button v-for="item in items" :key="item.label" type="button" @click="item.onClick()">{{ item.label }}</button></div>',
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
  AppCombobox: comboboxStub,
  DatePicker: dateInputStub,
  FormattedNumberInput: numberInputStub,
  FileDropzone: dropzoneStub,
  ActionCell: actionCellStub,
  Tooltip: passthrough,
  TooltipTrigger: passthrough,
  TooltipContent: passthrough,
  TooltipProvider: passthrough,
}

const samplePayments = [
  {
    id: 'pay-1',
    receiptNumber: 'KWT-202612-0001',
    paymentDate: '2026-12-04T00:00:00.000Z',
    payerUserId: 'user-stu-1',
    cashAccountId: 'ca-1',
    paymentMethod: 'CASH' as const,
    totalAmount: 200000,
    proofFileId: null,
    proofFile: null,
    note: 'Cicilan Desember',
    status: 'POSTED' as const,
    voidReason: null,
    receivedBy: 'u-admin',
    journalEntryId: 'je-1',
    createdAt: '2026-12-04T00:00:00.000Z',
    updatedAt: '2026-12-04T00:00:00.000Z',
    allocations: [
      {
        id: 'alloc-1',
        paymentId: 'pay-1',
        billId: 'bill-1',
        billItemId: 'item-1',
        amount: 200000,
        createdAt: '2026-12-04T00:00:00.000Z',
      },
    ],
  },
]

const samplePayableBills = [
  {
    id: 'bill-1',
    billNumber: 'INV-202612-0001',
    payerUserId: 'user-stu-1',
    payerKind: 'STUDENT' as const,
    payerNameSnapshot: 'Ahmad Zaki',
    payerCodeSnapshot: '241001',
    admissionApplicationId: null,
    studentId: 'stu-1',
    academicYearId: 'ay-1',
    semesterId: 'sem-1',
    periodYear: 2026,
    periodMonth: 12,
    issueDate: '2026-12-01T00:00:00.000Z',
    dueDate: '2026-12-10T00:00:00.000Z',
    isOpeningBalance: false,
    feePackageId: null,
    totalAmount: 150000,
    waivedAmount: 0,
    writtenOffAmount: 0,
    paidAmount: 0,
    remainingAmount: 150000,
    status: 'OPEN' as const,
    maxInstallmentSemesters: null,
    note: null,
    voidReason: null,
    issueJournalEntryId: 'je-b1',
    createdBy: 'u-1',
    createdAt: '2026-12-01T00:00:00.000Z',
    updatedAt: '2026-12-01T00:00:00.000Z',
    items: [
      {
        id: 'item-1',
        billId: 'bill-1',
        payerUserId: 'user-stu-1',
        feeTypeId: 'ft-spp',
        fundId: 'fund-spp',
        categoryId: 'cat-in',
        receivableCoaId: 'coa-1121',
        revenueCoaId: 'coa-4101',
        description: 'SPP Desember 2026',
        periodYear: 2026,
        periodMonth: 12,
        amount: 150000,
        waivedAmount: 0,
        writtenOffAmount: 0,
        paidAmount: 0,
        remainingAmount: 150000,
        isVoided: false,
        createdAt: '2026-12-01T00:00:00.000Z',
        updatedAt: '2026-12-01T00:00:00.000Z',
      },
    ],
    adjustments: [],
  },
  {
    id: 'bill-2',
    billNumber: 'INV-202612-0002',
    payerUserId: 'user-stu-1',
    payerKind: 'STUDENT' as const,
    payerNameSnapshot: 'Ahmad Zaki',
    payerCodeSnapshot: '241001',
    admissionApplicationId: null,
    studentId: 'stu-1',
    academicYearId: 'ay-1',
    semesterId: 'sem-1',
    periodYear: null,
    periodMonth: null,
    issueDate: '2026-12-01T00:00:00.000Z',
    dueDate: null,
    isOpeningBalance: false,
    feePackageId: 'pkg-1',
    totalAmount: 500000,
    waivedAmount: 0,
    writtenOffAmount: 0,
    paidAmount: 200000,
    remainingAmount: 300000,
    status: 'PARTIAL' as const,
    maxInstallmentSemesters: 4,
    note: null,
    voidReason: null,
    issueJournalEntryId: 'je-b2',
    createdBy: 'u-1',
    createdAt: '2026-12-01T00:00:00.000Z',
    updatedAt: '2026-12-01T00:00:00.000Z',
    items: [
      {
        id: 'item-2',
        billId: 'bill-2',
        payerUserId: 'user-stu-1',
        feeTypeId: 'ft-gedung',
        fundId: 'fund-ppdb',
        categoryId: 'cat-in',
        receivableCoaId: 'coa-1121',
        revenueCoaId: 'coa-4102',
        description: 'Uang Gedung PPDB',
        periodYear: null,
        periodMonth: null,
        amount: 500000,
        waivedAmount: 0,
        writtenOffAmount: 0,
        paidAmount: 200000,
        remainingAmount: 300000,
        isVoided: false,
        createdAt: '2026-12-01T00:00:00.000Z',
        updatedAt: '2026-12-01T00:00:00.000Z',
      },
    ],
    adjustments: [],
  },
]

const sampleReceipt = {
  school: {
    name: 'MTs Persis 241 Al-Ikhlash',
    address: 'Jl. Raya Garut No. 241',
    nsm: '121232050001',
    npsn: '20277777',
    phone: '0262-123456',
    email: 'info@mts241.sch.id',
  },
  paymentId: 'pay-1',
  receiptNumber: 'KWT-202612-0001',
  paymentDate: '2026-12-04T00:00:00.000Z',
  payerUserId: 'user-stu-1',
  payerKind: 'STUDENT' as const,
  payerName: 'Ahmad Zaki',
  payerCode: '241001',
  cashAccountId: 'ca-1',
  cashAccountName: 'Kas Tunai Bendahara',
  paymentMethod: 'CASH' as const,
  totalAmount: 200000,
  remainingAmount: 250000,
  status: 'POSTED' as const,
  note: 'Cicilan Desember',
  voidReason: null,
  receivedBy: 'u-admin',
  journalEntryId: 'je-1',
  createdAt: '2026-12-04T00:00:00.000Z',
  items: [
    {
      allocationId: 'alloc-1',
      billId: 'bill-1',
      billNumber: 'INV-202612-0001',
      billItemId: 'item-1',
      description: 'SPP Desember 2026',
      amount: 100000,
      billItemTotalAmount: 150000,
      billItemPaidAmount: 100000,
      billItemRemainingAmount: 50000,
    },
    {
      allocationId: 'alloc-2',
      billId: 'bill-2',
      billNumber: 'INV-202612-0002',
      billItemId: 'item-2',
      description: 'Uang Gedung PPDB',
      amount: 100000,
      billItemTotalAmount: 500000,
      billItemPaidAmount: 300000,
      billItemRemainingAmount: 200000,
    },
  ],
  bills: [
    {
      billId: 'bill-1',
      billNumber: 'INV-202612-0001',
      totalAmount: 150000,
      waivedAmount: 0,
      writtenOffAmount: 0,
      paidAmount: 100000,
      remainingAmount: 50000,
      status: 'PARTIAL' as const,
    },
    {
      billId: 'bill-2',
      billNumber: 'INV-202612-0002',
      totalAmount: 500000,
      waivedAmount: 0,
      writtenOffAmount: 0,
      paidAmount: 300000,
      remainingAmount: 200000,
      status: 'PARTIAL' as const,
    },
  ],
}

function mountView() {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  })
  const invalidateSpy = vi.spyOn(queryClient, 'invalidateQueries')
  const wrapper = mount(PaymentsView, {
    global: {
      plugins: [[VueQueryPlugin, { queryClient }]],
      stubs,
    },
  })
  return { wrapper, invalidateSpy }
}

describe('PaymentsView', () => {
  const originalPrint = window.print

  beforeEach(() => {
    vi.clearAllMocks()
    document.body.className = ''
    held.codes = [
      'finance-payments.read',
      'finance-payments.create',
      'finance-payments.void',
      'finance-bills.read',
      'finance-reports.read',
    ]
    vi.mocked(paymentsApi.list).mockResolvedValue({
      data: samplePayments,
      meta: { total: 1, page: 1, limit: 10, totalPages: 1 },
    })
    vi.mocked(paymentsApi.getReceipt).mockResolvedValue(sampleReceipt)
    vi.mocked(accountsApi.listCashAccounts).mockResolvedValue([
      {
        id: 'ca-1',
        code: 'KAS_TUNAI',
        name: 'Kas Tunai Bendahara',
        type: 'CASH',
        coaAccountId: 'coa-1101',
        accountHolder: null,
        accountNumber: null,
        bankName: null,
        balance: 1000000,
        isDefault: true,
        isActive: true,
        createdAt: '2026-12-01T00:00:00.000Z',
        updatedAt: '2026-12-01T00:00:00.000Z',
      },
    ])
    vi.mocked(referencesApi.searchStudents).mockResolvedValue([
      {
        id: 'stu-1',
        userId: 'user-stu-1',
        nis: '241001',
        nisn: '001',
        status: 'ACTIVE',
        gradeId: 'grade-7',
        gradeName: 'Kelas VII',
        fullName: 'Ahmad Zaki',
      },
    ])
    vi.mocked(referencesApi.searchApplicants).mockResolvedValue([
      {
        id: 'app-1',
        userId: 'user-app-1',
        registrationNumber: 'PSB-2026-001',
        fullName: 'Bilal Hakim',
        status: 'ACCEPTED',
        waveId: 'w-1',
        waveName: 'Gelombang 1',
        targetGradeId: 'grade-7',
      },
    ])
    vi.mocked(billsApi.list).mockResolvedValue({
      data: samplePayableBills,
      meta: { total: 2, page: 1, limit: 100, totalPages: 1 },
    })
  })

  afterEach(() => {
    document.body.className = ''
    window.print = originalPrint
  })

  it('allocates across multiple bills with live totalAllocated, rejects cap overflow and zero total, uploads optional proof, and invalidates caches', async () => {
    vi.mocked(paymentsApi.create).mockResolvedValue({
      ...samplePayments[0],
      id: 'pay-new',
      receiptNumber: 'KWT-202612-0002',
      totalAmount: 250000,
    })
    vi.mocked(paymentsApi.uploadProof).mockResolvedValue({
      ...samplePayments[0],
      id: 'pay-new',
      proofFileId: 'pf-1',
    })

    const { wrapper, invalidateSpy } = mountView()
    await flushPromises()

    expect(wrapper.text()).toContain('KWT-202612-0001')
    expect(wrapper.text()).toContain('Ahmad Zaki')
    expect(
      wrapper.find('[data-testid="payments-mobile-filter"]').exists(),
    ).toBe(true)

    await wrapper.get('[data-testid="add-payment-button"]').trigger('click')
    await flushPromises()

    const dialog = wrapper.get('[data-testid="payment-form-dialog"]')

    await dialog.get('[data-testid="payment-payer-applicant"]').trigger('click')
    await new Promise((resolve) => setTimeout(resolve, 20))
    await flushPromises()
    expect(dialog.text()).not.toContain('Pembayar wajib dipilih')
    expect(dialog.get('[data-testid="payment-payer-select"]').text()).toContain(
      'Bilal Hakim',
    )

    await dialog.get('[data-testid="payment-payer-student"]').trigger('click')
    await flushPromises()
    await dialog
      .get('[data-testid="payment-payer-select"]')
      .setValue('user-stu-1')
    await flushPromises()

    expect(billsApi.list).toHaveBeenCalledWith(
      expect.objectContaining({ payerUserId: 'user-stu-1' }),
    )
    expect(dialog.text()).toContain('SPP Desember 2026')
    expect(dialog.text()).toContain('Uang Gedung PPDB')

    await dialog.get('form').trigger('submit')
    await new Promise((resolve) => setTimeout(resolve, 30))
    await flushPromises()
    expect(paymentsApi.create).not.toHaveBeenCalled()

    await dialog.get('[data-testid="alloc-input-item-1"]').setValue('200000')
    await flushPromises()
    expect(dialog.get('[data-testid="alloc-error-item-1"]').text()).toContain(
      'melebihi sisa',
    )

    await dialog.get('form').trigger('submit')
    await new Promise((resolve) => setTimeout(resolve, 30))
    await flushPromises()
    expect(paymentsApi.create).not.toHaveBeenCalled()

    await dialog.get('[data-testid="alloc-input-item-1"]').setValue('100000')
    await dialog.get('[data-testid="alloc-input-item-2"]').setValue('150000')
    await flushPromises()

    expect(
      dialog.get('[data-testid="payment-total-allocated"]').text(),
    ).toContain('250.000')

    const validFile = new File(['%PDF-1.4'], 'bukti.pdf', {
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

    expect(paymentsApi.create).toHaveBeenCalledWith(
      expect.objectContaining({
        payerUserId: 'user-stu-1',
        cashAccountId: 'ca-1',
        paymentMethod: 'CASH',
        allocations: [
          { billId: 'bill-1', billItemId: 'item-1', amount: 100000 },
          { billId: 'bill-2', billItemId: 'item-2', amount: 150000 },
        ],
      }),
    )
    expect(paymentsApi.uploadProof).toHaveBeenCalledWith('pay-new', validFile)
    for (const key of [
      ['finance', 'payments'],
      ['finance', 'bills'],
      ['finance', 'dashboard'],
      ['finance', 'accounts'],
      ['finance', 'journals'],
    ]) {
      expect(invalidateSpy).toHaveBeenCalledWith({ queryKey: key })
    }
    wrapper.unmount()
  })

  it('invalidates caches and shows error toast when payment succeeds but optional proof upload fails', async () => {
    vi.mocked(paymentsApi.create).mockResolvedValue({
      ...samplePayments[0],
      id: 'pay-partial',
      receiptNumber: 'KWT-202612-0003',
    })
    vi.mocked(paymentsApi.uploadProof).mockRejectedValue({
      response: { status: 400, data: { message: 'Upload gagal' } },
    })

    const { wrapper, invalidateSpy } = mountView()
    await flushPromises()

    await wrapper.get('[data-testid="add-payment-button"]').trigger('click')
    await flushPromises()

    const dialog = wrapper.get('[data-testid="payment-form-dialog"]')
    await dialog
      .get('[data-testid="payment-payer-select"]')
      .setValue('user-stu-1')
    await flushPromises()
    await dialog.get('[data-testid="alloc-input-item-1"]').setValue('100000')

    const validFile = new File(['img'], 'bukti.png', { type: 'image/png' })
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

    expect(paymentsApi.create).toHaveBeenCalledTimes(1)
    expect(paymentsApi.uploadProof).toHaveBeenCalledWith(
      'pay-partial',
      validFile,
    )
    expect(toast.error).toHaveBeenCalledWith(
      'Pembayaran KWT-202612-0003 tercatat, namun bukti gagal diunggah: Permintaan tidak valid. Periksa kembali data yang Anda kirim.',
    )
    expect(invalidateSpy).toHaveBeenCalledWith({
      queryKey: ['finance', 'payments'],
    })
    expect(invalidateSpy).toHaveBeenCalledWith({
      queryKey: ['finance', 'bills'],
    })
    wrapper.unmount()
  })

  it('opens ReceiptPrintDialog with SchoolUnit letterhead and allocations, triggers window.print, and voids payment with reason', async () => {
    const printSpy = vi.fn()
    window.print = printSpy
    vi.mocked(paymentsApi.void).mockResolvedValue({
      ...samplePayments[0],
      status: 'VOIDED',
      voidReason: 'Salah nominal',
    })

    const { wrapper, invalidateSpy } = mountView()
    await flushPromises()

    const receiptButton = wrapper
      .findAll('button')
      .find((btn) => btn.text().includes('Cetak Kuitansi'))
    expect(receiptButton).toBeDefined()
    await receiptButton!.trigger('click')
    await flushPromises()

    expect(paymentsApi.getReceipt).toHaveBeenCalledWith('pay-1')
    const sheet = wrapper.get('[data-testid="receipt-print-sheet"]')
    expect(sheet.text()).toContain('MTs Persis 241 Al-Ikhlash')
    expect(sheet.text()).toContain('KWT-202612-0001')
    expect(sheet.text()).toContain('SPP Desember 2026')
    expect(sheet.text()).toContain('250.000')

    await wrapper.get('[data-testid="print-receipt-button"]').trigger('click')
    expect(printSpy).toHaveBeenCalledTimes(1)

    const voidButton = wrapper
      .findAll('button')
      .find((btn) => btn.text().includes('Batalkan'))
    expect(voidButton).toBeDefined()
    await voidButton!.trigger('click')
    await flushPromises()

    const voidDialog = wrapper.get('[data-testid="void-reason-dialog"]')
    await voidDialog
      .get('textarea[name="voidReason"]')
      .setValue('Salah nominal')
    await voidDialog.get('form').trigger('submit')
    await new Promise((resolve) => setTimeout(resolve, 30))
    await flushPromises()

    expect(paymentsApi.void).toHaveBeenCalledWith('pay-1', {
      voidReason: 'Salah nominal',
    })
    expect(invalidateSpy).toHaveBeenCalledWith({
      queryKey: ['finance', 'payments'],
    })
    expect(invalidateSpy).toHaveBeenCalledWith({
      queryKey: ['finance', 'bills'],
    })
    wrapper.unmount()
  })

  it('uses direct Button when only 1 action exists, resets page on filter change, and rejects oversized proof files cleanly', async () => {
    held.codes = ['finance-payments.read']
    vi.mocked(paymentsApi.list).mockResolvedValue({
      data: [
        {
          ...samplePayments[0],
          status: 'VOIDED',
          voidReason: 'Dibatalkan',
        },
      ],
      meta: { total: 1, page: 1, limit: 10, totalPages: 1 },
    })

    const readOnly = mountView()
    await flushPromises()

    expect(
      readOnly.wrapper
        .find('[data-testid="payment-receipt-button-pay-1"]')
        .exists(),
    ).toBe(true)
    expect(readOnly.wrapper.findComponent(actionCellStub).exists()).toBe(false)

    await readOnly.wrapper
      .get('[data-testid="filter-status-select"]')
      .setValue('VOIDED')
    await flushPromises()
    expect(paymentsApi.list).toHaveBeenLastCalledWith(
      expect.objectContaining({ page: 1, status: 'VOIDED' }),
    )
    readOnly.wrapper.unmount()

    held.codes = [
      'finance-payments.read',
      'finance-payments.create',
      'finance-bills.read',
      'finance-reports.read',
    ]
    const writer = mountView()
    await flushPromises()
    await writer.wrapper
      .get('[data-testid="add-payment-button"]')
      .trigger('click')
    await flushPromises()

    const dialog = writer.wrapper.get('[data-testid="payment-form-dialog"]')
    const oversizedFile = new File(['x'], 'big.pdf', {
      type: 'application/pdf',
    })
    Object.defineProperty(oversizedFile, 'size', { value: 6 * 1024 * 1024 })
    const fileInput = dialog.get('input[type="file"]')
    Object.defineProperty(fileInput.element, 'files', {
      value: [oversizedFile],
      configurable: true,
    })
    await fileInput.trigger('change')
    await flushPromises()

    expect(dialog.text()).toContain('maksimal 5 MB')
    expect((fileInput.element as HTMLInputElement).value).toBe('')
    writer.wrapper.unmount()
  })

  it('downloads existing payment proof and uploads replacement proof via PaymentProofUploadDialog', async () => {
    vi.mocked(paymentsApi.list).mockResolvedValue({
      data: [
        {
          ...samplePayments[0],
          proofFileId: 'pf-1',
          proofFile: {
            id: 'pf-1',
            originalName: 'kuitansi.pdf',
            mimeType: 'application/pdf',
            sizeBytes: 1024,
            storageKey: 'proofs/kuitansi.pdf',
            uploadedBy: 'u-admin',
            createdAt: '2026-12-04T00:00:00.000Z',
          },
        },
      ],
      meta: { total: 1, page: 1, limit: 10, totalPages: 1 },
    })
    vi.mocked(paymentsApi.downloadProof).mockResolvedValue(
      new Blob(['%PDF-1.4'], { type: 'application/pdf' }),
    )
    vi.mocked(paymentsApi.uploadProof).mockResolvedValue({
      ...samplePayments[0],
      proofFileId: 'pf-2',
    })

    const { wrapper, invalidateSpy } = mountView()
    await flushPromises()

    const downloadBtn = wrapper
      .findAll('button')
      .find((btn) => btn.text().includes('Unduh Bukti'))
    expect(downloadBtn).toBeDefined()
    await downloadBtn!.trigger('click')
    await flushPromises()
    expect(paymentsApi.downloadProof).toHaveBeenCalledWith('pay-1')

    const replaceBtn = wrapper
      .findAll('button')
      .find((btn) => btn.text().includes('Ganti Bukti'))
    expect(replaceBtn).toBeDefined()
    await replaceBtn!.trigger('click')
    await flushPromises()

    const proofDialog = wrapper.get(
      '[data-testid="payment-proof-upload-dialog"]',
    )
    const nextFile = new File(['%PDF-1.4'], 'baru.pdf', {
      type: 'application/pdf',
    })
    const proofInput = proofDialog.get('input[type="file"]')
    Object.defineProperty(proofInput.element, 'files', {
      value: [nextFile],
      configurable: true,
    })
    await proofInput.trigger('change')
    await flushPromises()

    await proofDialog
      .get('[data-testid="submit-payment-proof-button"]')
      .trigger('click')
    await flushPromises()

    expect(paymentsApi.uploadProof).toHaveBeenCalledWith('pay-1', nextFile)
    expect(invalidateSpy).toHaveBeenCalledWith({
      queryKey: ['finance', 'payments'],
    })
    wrapper.unmount()
  })
})
