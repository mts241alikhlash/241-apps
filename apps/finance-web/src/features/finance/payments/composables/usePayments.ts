import { computed, ref, watch, type Ref } from 'vue'
import { useMutation, useQuery, useQueryClient } from '@tanstack/vue-query'
import { useAuthSession } from '@mts241alikhlash/platform/auth'
import { toast } from 'vue-sonner'
import { accountsService } from '../../settings/services/accountsService'
import { PAYER_KINDS } from '../../shared/config'
import { downloadBlobFile, extractFinanceError } from '../../shared/format'
import { invalidateFinanceLedgerQueries } from '../../shared/invalidate'
import { referencesService } from '../../shared/services/referencesService'
import type {
  CreatePaymentPayload,
  DateRangeValue,
  ListPaymentsQuery,
  StudentBillItem,
  StudentPaymentItem,
  VoidPaymentPayload,
} from '../../shared/types'
import { paymentsService } from '../services/paymentsService'

export type PaymentSortState = { id: string; desc: boolean } | null

export interface PayerDirectoryEntry {
  userId: string
  name: string
  code: string
  kind: StudentBillItem['payerKind']
  gradeId?: string | null
  gradeName?: string | null
}

export function usePayments() {
  const queryClient = useQueryClient()
  const { hasPermission } = useAuthSession()

  const canRead = computed(() => hasPermission('finance-payments.read'))
  const canCreate = computed(() => hasPermission('finance-payments.create'))
  const canVoid = computed(() => hasPermission('finance-payments.void'))
  const canReadBills = computed(() => hasPermission('finance-bills.read'))
  const canReadReferences = computed(() =>
    hasPermission('finance-reports.read'),
  )

  const page = ref(1)
  const pageSize = ref(10)
  const sort: Ref<PaymentSortState> = ref({
    id: 'paymentDate',
    desc: true,
  })
  const payerFilter = ref('ALL')
  const gradeFilter = ref('ALL')
  const cashAccountFilter = ref('ALL')
  const statusFilter = ref<'ALL' | StudentPaymentItem['status']>('ALL')
  const dateRange = ref<DateRangeValue>({ start: '', end: '' })
  const search = ref('')

  watch(
    [
      payerFilter,
      gradeFilter,
      cashAccountFilter,
      statusFilter,
      dateRange,
      search,
      pageSize,
    ],
    () => {
      page.value = 1
    },
  )

  const queryParams = computed<ListPaymentsQuery>(() => {
    const sortId = sort.value?.id
    const sortBy: ListPaymentsQuery['sortBy'] =
      sortId === 'receiptNumber' ||
      sortId === 'totalAmount' ||
      sortId === 'createdAt'
        ? sortId
        : 'paymentDate'
    const sortOrder: ListPaymentsQuery['sortOrder'] =
      sort.value === null ? 'desc' : sort.value.desc ? 'desc' : 'asc'

    return {
      page: page.value,
      limit: pageSize.value,
      sortBy,
      sortOrder,
      ...(payerFilter.value !== 'ALL' &&
        payerFilter.value !== '' && { payerUserId: payerFilter.value }),
      ...(cashAccountFilter.value !== 'ALL' && {
        cashAccountId: cashAccountFilter.value,
      }),
      ...(statusFilter.value !== 'ALL' && { status: statusFilter.value }),
      ...(dateRange.value.start && { fromDate: dateRange.value.start }),
      ...(dateRange.value.end && { toDate: dateRange.value.end }),
    }
  })

  const paymentsQuery = useQuery({
    queryKey: ['finance', 'payments', queryParams],
    queryFn: () => paymentsService.list(queryParams.value),
    enabled: canRead,
  })

  const cashAccountsQuery = useQuery({
    queryKey: ['finance', 'cash-accounts'],
    queryFn: () => accountsService.listCashAccounts(),
  })

  const gradesQuery = useQuery({
    queryKey: ['finance', 'references', 'grades'],
    queryFn: () => referencesService.listGrades(),
    enabled: canReadReferences,
  })

  const studentsQuery = useQuery({
    queryKey: ['finance', 'references', 'students', 'all'],
    queryFn: () => referencesService.searchStudents({ limit: 1000 }),
    enabled: canReadReferences,
  })

  const applicantsQuery = useQuery({
    queryKey: ['finance', 'references', 'applicants', 'all'],
    queryFn: () => referencesService.searchApplicants({ limit: 1000 }),
    enabled: canReadReferences,
  })

  const payerDirectory = computed(() => {
    const map = new Map<string, PayerDirectoryEntry>()
    for (const student of studentsQuery.data.value ?? []) {
      map.set(student.userId, {
        userId: student.userId,
        name: student.fullName?.trim() || student.nis,
        code: student.nis,
        kind: PAYER_KINDS.STUDENT,
        gradeId: student.gradeId,
        gradeName: student.gradeName,
      })
    }
    for (const applicant of applicantsQuery.data.value ?? []) {
      if (map.has(applicant.userId)) continue
      map.set(applicant.userId, {
        userId: applicant.userId,
        name: applicant.fullName,
        code: applicant.registrationNumber,
        kind: PAYER_KINDS.APPLICANT,
      })
    }
    return map
  })

  async function invalidateAll() {
    await invalidateFinanceLedgerQueries(queryClient, [
      ['finance', 'payments'],
      ['finance', 'bills'],
    ])
  }

  const createMutation = useMutation({
    mutationFn: async ({
      payload,
      proofFile,
    }: {
      payload: CreatePaymentPayload
      proofFile?: File | null
    }): Promise<{ payment: StudentPaymentItem; proofFailed: boolean }> => {
      const created = await paymentsService.create(payload)
      if (!proofFile) {
        return { payment: created, proofFailed: false }
      }
      try {
        return {
          payment: await paymentsService.uploadProof(created.id, proofFile),
          proofFailed: false,
        }
      } catch (uploadError: unknown) {
        await invalidateAll()
        const detail = extractFinanceError(
          uploadError,
          'Silakan unggah ulang dari daftar pembayaran.',
        )
        toast.error(
          `Pembayaran ${created.receiptNumber} tercatat, namun bukti gagal diunggah: ${detail}`,
        )
        return { payment: created, proofFailed: true }
      }
    },
    onSuccess: async ({ payment, proofFailed }) => {
      if (proofFailed) return
      toast.success(`Kuitansi ${payment.receiptNumber} berhasil dicatat.`)
      await invalidateAll()
    },
    onError: (error: unknown) => {
      toast.error(
        extractFinanceError(error, 'Gagal mencatat pembayaran loket.'),
      )
    },
  })

  const uploadProofMutation = useMutation({
    mutationFn: ({ id, file }: { id: string; file: File }) =>
      paymentsService.uploadProof(id, file),
    onSuccess: async (updated) => {
      toast.success(
        `Bukti pembayaran ${updated.receiptNumber} berhasil diunggah.`,
      )
      await invalidateAll()
    },
    onError: (error: unknown) => {
      toast.error(extractFinanceError(error, 'Gagal mengunggah berkas bukti.'))
    },
  })

  const voidMutation = useMutation({
    mutationFn: ({
      id,
      payload,
    }: {
      id: string
      payload: VoidPaymentPayload
    }) => paymentsService.void(id, payload),
    onSuccess: async (updated) => {
      toast.success(`Pembayaran ${updated.receiptNumber} telah dibatalkan.`)
      await invalidateAll()
    },
    onError: (error: unknown) => {
      toast.error(
        extractFinanceError(error, 'Gagal membatalkan pembayaran loket.'),
      )
    },
  })

  async function downloadProof(payment: StudentPaymentItem): Promise<void> {
    try {
      const blob = await paymentsService.downloadProof(payment.id)
      const fileName =
        payment.proofFile?.originalName ?? `${payment.receiptNumber}.pdf`
      downloadBlobFile(blob, fileName)
    } catch (error: unknown) {
      toast.error(extractFinanceError(error, 'Gagal mengunduh berkas bukti.'))
    }
  }

  function resetFilters() {
    payerFilter.value = 'ALL'
    gradeFilter.value = 'ALL'
    cashAccountFilter.value = 'ALL'
    statusFilter.value = 'ALL'
    dateRange.value = { start: '', end: '' }
    search.value = ''
  }

  const activeFiltersCount = computed(() => {
    let count = 0
    if (payerFilter.value !== 'ALL' && payerFilter.value !== '') count += 1
    if (gradeFilter.value !== 'ALL') count += 1
    if (cashAccountFilter.value !== 'ALL') count += 1
    if (statusFilter.value !== 'ALL') count += 1
    if (dateRange.value.start || dateRange.value.end) count += 1
    return count
  })

  const visiblePayments = computed(() => {
    const list = paymentsQuery.data.value?.data ?? []
    const keyword = search.value.trim().toLocaleLowerCase('id')
    if (gradeFilter.value === 'ALL' && !keyword) return list
    return list.filter((payment) => {
      const payer = payerDirectory.value.get(payment.payerUserId)
      if (gradeFilter.value !== 'ALL' && payer?.gradeId !== gradeFilter.value) {
        return false
      }
      if (!keyword) return true
      return (
        payment.receiptNumber.toLocaleLowerCase('id').includes(keyword) ||
        (payer?.name.toLocaleLowerCase('id').includes(keyword) ?? false) ||
        (payer?.code.toLocaleLowerCase('id').includes(keyword) ?? false) ||
        (payer?.gradeName?.toLocaleLowerCase('id').includes(keyword) ??
          false) ||
        (payment.note?.toLocaleLowerCase('id').includes(keyword) ?? false)
      )
    })
  })

  return {
    canRead,
    canCreate,
    canVoid,
    canReadBills,
    page,
    pageSize,
    sort,
    payerFilter,
    gradeFilter,
    cashAccountFilter,
    statusFilter,
    dateRange,
    search,
    activeFiltersCount,
    resetFilters,
    payments: visiblePayments,
    totalItems: computed(() =>
      gradeFilter.value === 'ALL' && !search.value.trim()
        ? (paymentsQuery.data.value?.meta.total ?? 0)
        : visiblePayments.value.length,
    ),
    isPending: paymentsQuery.isPending,
    isError: paymentsQuery.isError,
    refetch: paymentsQuery.refetch,
    cashAccounts: computed(() => cashAccountsQuery.data.value ?? []),
    grades: computed(() => gradesQuery.data.value ?? []),
    students: computed(() => studentsQuery.data.value ?? []),
    applicants: computed(() => applicantsQuery.data.value ?? []),
    payerDirectory,
    createMutation,
    uploadProofMutation,
    voidMutation,
    downloadProof,
  }
}
