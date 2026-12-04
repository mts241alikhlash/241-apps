import { computed, ref, watch, type Ref } from 'vue'
import { useMutation, useQuery, useQueryClient } from '@tanstack/vue-query'
import { useAuthSession } from '@mts241alikhlash/platform/auth'
import { toast } from 'vue-sonner'
import { accountsService } from '../../settings/services/accountsService'
import { fundsService } from '../../settings/services/fundsService'
import { extractFinanceError } from '../../shared/format'
import { invalidateFinanceLedgerQueries } from '../../shared/invalidate'
import type {
  CashTransferItem,
  CreateCashTransferPayload,
  CreateFundTransferPayload,
  DateRangeValue,
  ListTransfersQuery,
} from '../../shared/types'
import { transfersService } from '../services/transfersService'

export type TransferSortState = { id: string; desc: boolean } | null

function buildTransferQuery(state: {
  page: number
  pageSize: number
  sort: TransferSortState
  status: 'ALL' | CashTransferItem['status']
  cashAccountId: string
  fundId: string
  dateRange: DateRangeValue
}): ListTransfersQuery {
  const sortId = state.sort?.id
  const sortBy: ListTransfersQuery['sortBy'] =
    sortId === 'documentNumber' || sortId === 'amount' || sortId === 'createdAt'
      ? sortId
      : 'transferDate'
  const sortOrder: ListTransfersQuery['sortOrder'] =
    state.sort === null ? 'desc' : state.sort.desc ? 'desc' : 'asc'

  return {
    page: state.page,
    limit: state.pageSize,
    sortBy,
    sortOrder,
    ...(state.status !== 'ALL' && { status: state.status }),
    ...(state.cashAccountId !== 'ALL' && {
      cashAccountId: state.cashAccountId,
    }),
    ...(state.fundId !== 'ALL' && { fundId: state.fundId }),
    ...(state.dateRange.start && { fromDate: state.dateRange.start }),
    ...(state.dateRange.end && { toDate: state.dateRange.end }),
  }
}

export function useTransfers() {
  const queryClient = useQueryClient()
  const { hasPermission } = useAuthSession()

  const canReadCashTransfers = computed(
    () =>
      hasPermission('finance-transactions.read') ||
      hasPermission('finance-transactions.approve'),
  )
  const canCreateCashTransfer = computed(() =>
    hasPermission('finance-transactions.approve'),
  )
  const canVoidCashTransfer = computed(
    () =>
      hasPermission('finance-transactions.approve') ||
      hasPermission('finance-transactions.void'),
  )
  const canReadFundTransfers = computed(
    () =>
      hasPermission('finance-fund-transfers.read') ||
      hasPermission('finance-fund-transfers.manage'),
  )
  const canManageFundTransfer = computed(() =>
    hasPermission('finance-fund-transfers.manage'),
  )

  const cashPage = ref(1)
  const cashPageSize = ref(10)
  const cashSort: Ref<TransferSortState> = ref({
    id: 'transferDate',
    desc: true,
  })
  const cashStatus = ref<'ALL' | CashTransferItem['status']>('ALL')
  const cashCashFilter = ref('ALL')
  const cashFundFilter = ref('ALL')
  const cashDateRange = ref<DateRangeValue>({ start: '', end: '' })

  watch(
    [cashStatus, cashCashFilter, cashFundFilter, cashDateRange, cashPageSize],
    () => {
      cashPage.value = 1
    },
  )

  const fundPage = ref(1)
  const fundPageSize = ref(10)
  const fundSort: Ref<TransferSortState> = ref({
    id: 'transferDate',
    desc: true,
  })
  const fundStatus = ref<'ALL' | CashTransferItem['status']>('ALL')
  const fundCashFilter = ref('ALL')
  const fundFundFilter = ref('ALL')
  const fundDateRange = ref<DateRangeValue>({ start: '', end: '' })

  watch(
    [fundStatus, fundCashFilter, fundFundFilter, fundDateRange, fundPageSize],
    () => {
      fundPage.value = 1
    },
  )

  const cashQueryParams = computed(() =>
    buildTransferQuery({
      page: cashPage.value,
      pageSize: cashPageSize.value,
      sort: cashSort.value,
      status: cashStatus.value,
      cashAccountId: cashCashFilter.value,
      fundId: cashFundFilter.value,
      dateRange: cashDateRange.value,
    }),
  )

  const fundQueryParams = computed(() =>
    buildTransferQuery({
      page: fundPage.value,
      pageSize: fundPageSize.value,
      sort: fundSort.value,
      status: fundStatus.value,
      cashAccountId: fundCashFilter.value,
      fundId: fundFundFilter.value,
      dateRange: fundDateRange.value,
    }),
  )

  const cashTransfersQuery = useQuery({
    queryKey: ['finance', 'cash-transfers', cashQueryParams],
    queryFn: () => transfersService.listCashTransfers(cashQueryParams.value),
    enabled: canReadCashTransfers,
  })

  const fundTransfersQuery = useQuery({
    queryKey: ['finance', 'fund-transfers', fundQueryParams],
    queryFn: () => transfersService.listFundTransfers(fundQueryParams.value),
    enabled: canReadFundTransfers,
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
      ['finance', 'transfers'],
      ['finance', 'cash-transfers'],
      ['finance', 'fund-transfers'],
    ])
  }

  const createCashTransferMutation = useMutation({
    mutationFn: (payload: CreateCashTransferPayload) =>
      transfersService.createCashTransfer(payload),
    onSuccess: async (created) => {
      toast.success(`Pindah kas ${created.documentNumber} diposting.`)
      await invalidateAll()
    },
    onError: (error: unknown) => {
      toast.error(extractFinanceError(error, 'Gagal menyimpan pindah kas.'))
    },
  })

  const voidCashTransferMutation = useMutation({
    mutationFn: ({
      id,
      voidReason,
      reversalDate,
    }: {
      id: string
      voidReason: string
      reversalDate?: string
    }) => transfersService.voidCashTransfer(id, { voidReason, reversalDate }),
    onSuccess: async (voided) => {
      toast.success(`Pindah kas ${voided.documentNumber} dibatalkan.`)
      await invalidateAll()
    },
    onError: (error: unknown) => {
      toast.error(extractFinanceError(error, 'Gagal membatalkan pindah kas.'))
    },
  })

  const createFundTransferMutation = useMutation({
    mutationFn: (payload: CreateFundTransferPayload) =>
      transfersService.createFundTransfer(payload),
    onSuccess: async (created) => {
      toast.success(`Pindah pos ${created.documentNumber} diposting.`)
      await invalidateAll()
    },
    onError: (error: unknown) => {
      toast.error(extractFinanceError(error, 'Gagal menyimpan pindah pos.'))
    },
  })

  const voidFundTransferMutation = useMutation({
    mutationFn: ({
      id,
      voidReason,
      reversalDate,
    }: {
      id: string
      voidReason: string
      reversalDate?: string
    }) => transfersService.voidFundTransfer(id, { voidReason, reversalDate }),
    onSuccess: async (voided) => {
      toast.success(`Pindah pos ${voided.documentNumber} dibatalkan.`)
      await invalidateAll()
    },
    onError: (error: unknown) => {
      toast.error(extractFinanceError(error, 'Gagal membatalkan pindah pos.'))
    },
  })

  return {
    canReadCashTransfers,
    canCreateCashTransfer,
    canVoidCashTransfer,
    canReadFundTransfers,
    canManageFundTransfer,
    cashPage,
    cashPageSize,
    cashSort,
    cashStatus,
    cashCashFilter,
    cashFundFilter,
    cashDateRange,
    cashTransfers: computed(() => cashTransfersQuery.data.value?.data ?? []),
    cashTotalItems: computed(
      () => cashTransfersQuery.data.value?.meta.total ?? 0,
    ),
    cashPending: cashTransfersQuery.isPending,
    cashError: cashTransfersQuery.isError,
    refetchCash: cashTransfersQuery.refetch,
    fundPage,
    fundPageSize,
    fundSort,
    fundStatus,
    fundCashFilter,
    fundFundFilter,
    fundDateRange,
    fundTransfers: computed(() => fundTransfersQuery.data.value?.data ?? []),
    fundTotalItems: computed(
      () => fundTransfersQuery.data.value?.meta.total ?? 0,
    ),
    fundPending: fundTransfersQuery.isPending,
    fundError: fundTransfersQuery.isError,
    refetchFund: fundTransfersQuery.refetch,
    cashAccounts: computed(() => cashAccountsQuery.data.value ?? []),
    funds: computed(() => fundsQuery.data.value ?? []),
    createCashTransferMutation,
    voidCashTransferMutation,
    createFundTransferMutation,
    voidFundTransferMutation,
  }
}
