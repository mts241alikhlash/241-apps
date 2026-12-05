import { computed, ref, watch, type Ref } from 'vue'
import { useMutation, useQuery, useQueryClient } from '@tanstack/vue-query'
import { useAuthSession } from '@mts241alikhlash/platform/auth'
import { toast } from 'vue-sonner'
import { accountsService } from '../../settings/services/accountsService'
import { fundsService } from '../../settings/services/fundsService'
import {
  downloadBlobFile,
  extractFinanceError,
  extractFinanceErrorCode,
} from '../../shared/format'
import { invalidateFinanceLedgerQueries } from '../../shared/invalidate'
import type {
  CashTransactionItem,
  CreateCashTransactionPayload,
  DateRangeValue,
  ListCashTransactionsQuery,
  UpdateCashTransactionPayload,
} from '../../shared/types'
import { transactionsService } from '../services/transactionsService'

export type TransactionSortState = { id: string; desc: boolean } | null

export function useTransactions() {
  const queryClient = useQueryClient()
  const { hasPermission } = useAuthSession()

  const canRead = computed(() => hasPermission('finance-transactions.read'))
  const canCreate = computed(() => hasPermission('finance-transactions.create'))
  const canSubmit = computed(() => hasPermission('finance-transactions.submit'))
  const canApprove = computed(() =>
    hasPermission('finance-transactions.approve'),
  )
  const canVoid = computed(() => hasPermission('finance-transactions.void'))

  const page = ref(1)
  const pageSize = ref(10)
  const sort: Ref<TransactionSortState> = ref({
    id: 'transactionDate',
    desc: true,
  })
  const directionFilter = ref<'ALL' | CashTransactionItem['direction']>('ALL')
  const statusFilter = ref<'ALL' | CashTransactionItem['status']>('ALL')
  const fundFilter = ref('ALL')
  const dateRange = ref<DateRangeValue>({ start: '', end: '' })
  const search = ref('')

  watch(
    [directionFilter, statusFilter, fundFilter, dateRange, search, pageSize],
    () => {
      page.value = 1
    },
  )

  const queryParams = computed<ListCashTransactionsQuery>(() => {
    const sortId = sort.value?.id
    const sortBy: ListCashTransactionsQuery['sortBy'] =
      sortId === 'documentNumber' ||
      sortId === 'amount' ||
      sortId === 'createdAt'
        ? sortId
        : 'transactionDate'
    const sortOrder: ListCashTransactionsQuery['sortOrder'] =
      sort.value === null ? 'desc' : sort.value.desc ? 'desc' : 'asc'

    return {
      page: page.value,
      limit: pageSize.value,
      sortBy,
      sortOrder,
      ...(directionFilter.value !== 'ALL' && {
        direction: directionFilter.value,
      }),
      ...(statusFilter.value !== 'ALL' && { status: statusFilter.value }),
      ...(fundFilter.value !== 'ALL' && { fundId: fundFilter.value }),
      ...(dateRange.value.start && { fromDate: dateRange.value.start }),
      ...(dateRange.value.end && { toDate: dateRange.value.end }),
      ...(search.value.trim() && { search: search.value.trim() }),
    }
  })

  const transactionsQuery = useQuery({
    queryKey: ['finance', 'transactions', queryParams],
    queryFn: () => transactionsService.list(queryParams.value),
    enabled: canRead,
  })

  const cashAccountsQuery = useQuery({
    queryKey: ['finance', 'cash-accounts'],
    queryFn: () => accountsService.listCashAccounts(),
  })

  const fundsQuery = useQuery({
    queryKey: ['finance', 'funds'],
    queryFn: () => fundsService.listFunds(),
  })

  async function invalidateAll() {
    await invalidateFinanceLedgerQueries(queryClient, [
      ['finance', 'transactions'],
    ])
  }

  async function uploadOptionalProof(
    tx: CashTransactionItem,
    proofFile: File | null | undefined,
    partialErrorMessage: string,
  ): Promise<{ transaction: CashTransactionItem; proofFailed: boolean }> {
    if (!proofFile) return { transaction: tx, proofFailed: false }
    try {
      return {
        transaction: await transactionsService.uploadProof(tx.id, proofFile),
        proofFailed: false,
      }
    } catch (uploadError: unknown) {
      await invalidateAll()
      toast.error(extractFinanceError(uploadError, partialErrorMessage))
      return { transaction: tx, proofFailed: true }
    }
  }

  const createMutation = useMutation({
    mutationFn: async ({
      payload,
      proofFile,
    }: {
      payload: CreateCashTransactionPayload
      proofFile?: File | null
    }) => {
      const created = await transactionsService.create(payload)
      return uploadOptionalProof(
        created,
        proofFile,
        'Transaksi disimpan, namun bukti gagal diunggah.',
      )
    },
    onSuccess: async ({ transaction, proofFailed }) => {
      if (proofFailed) return
      toast.success(
        `Transaksi ${transaction.documentNumber} berhasil disimpan.`,
      )
      await invalidateAll()
    },
    onError: (error: unknown) => {
      if (
        extractFinanceErrorCode(error) === 'OVER_BUDGET_CONFIRMATION_REQUIRED'
      ) {
        return
      }
      toast.error(extractFinanceError(error, 'Gagal menyimpan transaksi kas.'))
    },
  })

  const updateMutation = useMutation({
    mutationFn: async ({
      id,
      payload,
      proofFile,
    }: {
      id: string
      payload: UpdateCashTransactionPayload
      proofFile?: File | null
    }) => {
      const updated = await transactionsService.update(id, payload)
      return uploadOptionalProof(
        updated,
        proofFile,
        'Transaksi diperbarui, namun bukti gagal diunggah.',
      )
    },
    onSuccess: async ({ transaction, proofFailed }) => {
      if (proofFailed) return
      toast.success(
        `Transaksi ${transaction.documentNumber} berhasil diperbarui.`,
      )
      await invalidateAll()
    },
    onError: (error: unknown) => {
      toast.error(
        extractFinanceError(error, 'Gagal memperbarui transaksi kas.'),
      )
    },
  })

  const submitMutation = useMutation({
    mutationFn: (id: string) => transactionsService.submit(id),
    onSuccess: async (updated) => {
      toast.success(
        `Transaksi ${updated.documentNumber} diajukan untuk persetujuan.`,
      )
      await invalidateAll()
    },
    onError: (error: unknown) => {
      toast.error(extractFinanceError(error, 'Gagal mengajukan transaksi kas.'))
    },
  })

  const uploadProofMutation = useMutation({
    mutationFn: ({ id, file }: { id: string; file: File }) =>
      transactionsService.uploadProof(id, file),
    onSuccess: async (updated) => {
      toast.success(
        `Bukti transaksi ${updated.documentNumber} berhasil diunggah.`,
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
      voidReason,
      reversalDate,
    }: {
      id: string
      voidReason: string
      reversalDate?: string
    }) => transactionsService.void(id, { voidReason, reversalDate }),
    onSuccess: async (updated) => {
      toast.success(`Transaksi ${updated.documentNumber} telah dibatalkan.`)
      await invalidateAll()
    },
    onError: (error: unknown) => {
      toast.error(
        extractFinanceError(error, 'Gagal membatalkan transaksi kas.'),
      )
    },
  })

  async function downloadProof(tx: CashTransactionItem): Promise<void> {
    try {
      const blob = await transactionsService.downloadProof(tx.id)
      const fileName = tx.proofFile?.originalName ?? `${tx.documentNumber}.pdf`
      downloadBlobFile(blob, fileName)
    } catch (error: unknown) {
      toast.error(extractFinanceError(error, 'Gagal mengunduh berkas bukti.'))
    }
  }

  function resetFilters() {
    directionFilter.value = 'ALL'
    statusFilter.value = 'ALL'
    fundFilter.value = 'ALL'
    dateRange.value = { start: '', end: '' }
    search.value = ''
  }

  const activeFiltersCount = computed(() => {
    let count = 0
    if (directionFilter.value !== 'ALL') count += 1
    if (statusFilter.value !== 'ALL') count += 1
    if (fundFilter.value !== 'ALL') count += 1
    if (dateRange.value.start || dateRange.value.end) count += 1
    return count
  })

  return {
    canRead,
    canCreate,
    canSubmit,
    canApprove,
    canVoid,
    page,
    pageSize,
    sort,
    directionFilter,
    statusFilter,
    fundFilter,
    dateRange,
    search,
    activeFiltersCount,
    resetFilters,
    transactions: computed(() => transactionsQuery.data.value?.data ?? []),
    totalItems: computed(() => transactionsQuery.data.value?.meta.total ?? 0),
    isPending: transactionsQuery.isPending,
    isError: transactionsQuery.isError,
    refetch: transactionsQuery.refetch,
    cashAccounts: computed(() => cashAccountsQuery.data.value ?? []),
    funds: computed(() => fundsQuery.data.value ?? []),
    createMutation,
    updateMutation,
    submitMutation,
    uploadProofMutation,
    voidMutation,
    downloadProof,
  }
}
