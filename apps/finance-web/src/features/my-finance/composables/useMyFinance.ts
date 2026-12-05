import { computed, ref, watch, type Ref } from 'vue'
import { keepPreviousData, useQuery } from '@tanstack/vue-query'
import { useAuthSession } from '@mts241alikhlash/platform/auth'
import type {
  DateRangeValue,
  MeBillsQuery,
  MePaymentsQuery,
  MeSavingsQuery,
  StudentBillItem,
  StudentPaymentItem,
  StudentSavingsTransactionItem,
} from '@/features/finance/shared/types'
import { myFinanceService } from '../services/myFinanceService'

export type MyFinanceTab = 'bills' | 'payments' | 'savings'
export type MySortState = { id: string; desc: boolean } | null

export function useMyFinance() {
  const { hasPermission } = useAuthSession()

  const canReadBills = computed(() => hasPermission('finance-bills.read-own'))
  const canReadSavings = computed(() =>
    hasPermission('finance-savings.read-own'),
  )

  const activeTab = ref<MyFinanceTab>(
    !canReadBills.value && canReadSavings.value ? 'savings' : 'bills',
  )

  const billsPage = ref(1)
  const billsPageSize = ref(10)
  const billsSort: Ref<MySortState> = ref({ id: 'issueDate', desc: true })
  const billStatusFilter = ref<'ALL' | StudentBillItem['status']>('ALL')
  const billScheduleFilter = ref<'ALL' | 'OVERDUE'>('ALL')

  watch([billStatusFilter, billScheduleFilter, billsPageSize], () => {
    billsPage.value = 1
  })

  const billsQueryParams = computed<MeBillsQuery>(() => {
    const sortId = billsSort.value?.id
    const sortBy: MeBillsQuery['sortBy'] =
      sortId === 'billNumber' ||
      sortId === 'dueDate' ||
      sortId === 'totalAmount' ||
      sortId === 'createdAt'
        ? sortId
        : 'issueDate'
    const sortOrder: MeBillsQuery['sortOrder'] =
      billsSort.value === null ? 'desc' : billsSort.value.desc ? 'desc' : 'asc'

    return {
      page: billsPage.value,
      limit: billsPageSize.value,
      sortBy,
      sortOrder,
      ...(billStatusFilter.value !== 'ALL' && {
        status: billStatusFilter.value,
      }),
      ...(billScheduleFilter.value === 'OVERDUE' && { overdueOnly: true }),
    }
  })

  const paymentsPage = ref(1)
  const paymentsPageSize = ref(10)
  const paymentsSort: Ref<MySortState> = ref({ id: 'paymentDate', desc: true })
  const paymentStatusFilter = ref<'ALL' | StudentPaymentItem['status']>('ALL')
  const paymentDateRange = ref<DateRangeValue>({ start: '', end: '' })

  watch([paymentStatusFilter, paymentDateRange, paymentsPageSize], () => {
    paymentsPage.value = 1
  })

  const paymentsQueryParams = computed<MePaymentsQuery>(() => {
    const sortId = paymentsSort.value?.id
    const sortBy: MePaymentsQuery['sortBy'] =
      sortId === 'receiptNumber' ||
      sortId === 'totalAmount' ||
      sortId === 'createdAt'
        ? sortId
        : 'paymentDate'
    const sortOrder: MePaymentsQuery['sortOrder'] =
      paymentsSort.value === null
        ? 'desc'
        : paymentsSort.value.desc
          ? 'desc'
          : 'asc'

    return {
      page: paymentsPage.value,
      limit: paymentsPageSize.value,
      sortBy,
      sortOrder,
      ...(paymentStatusFilter.value !== 'ALL' && {
        status: paymentStatusFilter.value,
      }),
      ...(paymentDateRange.value.start && {
        fromDate: paymentDateRange.value.start,
      }),
      ...(paymentDateRange.value.end && { toDate: paymentDateRange.value.end }),
    }
  })

  const savingsPage = ref(1)
  const savingsPageSize = ref(10)
  const savingsSort: Ref<MySortState> = ref({
    id: 'transactionDate',
    desc: true,
  })
  const savingsTypeFilter = ref<'ALL' | StudentSavingsTransactionItem['type']>(
    'ALL',
  )
  const savingsStatusFilter = ref<
    'ALL' | StudentSavingsTransactionItem['status']
  >('ALL')
  const savingsDateRange = ref<DateRangeValue>({ start: '', end: '' })

  watch(
    [savingsTypeFilter, savingsStatusFilter, savingsDateRange, savingsPageSize],
    () => {
      savingsPage.value = 1
    },
  )

  const savingsQueryParams = computed<MeSavingsQuery>(() => {
    const sortId = savingsSort.value?.id
    const sortBy: MeSavingsQuery['sortBy'] =
      sortId === 'slipNumber' || sortId === 'amount' || sortId === 'createdAt'
        ? sortId
        : 'transactionDate'
    const sortOrder: MeSavingsQuery['sortOrder'] =
      savingsSort.value === null
        ? 'desc'
        : savingsSort.value.desc
          ? 'desc'
          : 'asc'

    return {
      page: savingsPage.value,
      limit: savingsPageSize.value,
      sortBy,
      sortOrder,
      ...(savingsTypeFilter.value !== 'ALL' && {
        type: savingsTypeFilter.value,
      }),
      ...(savingsStatusFilter.value !== 'ALL' && {
        status: savingsStatusFilter.value,
      }),
      ...(savingsDateRange.value.start && {
        fromDate: savingsDateRange.value.start,
      }),
      ...(savingsDateRange.value.end && { toDate: savingsDateRange.value.end }),
    }
  })

  const summaryQuery = useQuery({
    queryKey: ['finance', 'my-finance', 'summary'],
    queryFn: () => myFinanceService.getSummary(),
    enabled: canReadBills,
  })

  const billsQuery = useQuery({
    queryKey: ['finance', 'my-finance', 'bills', billsQueryParams],
    queryFn: () => myFinanceService.listBills(billsQueryParams.value),
    enabled: canReadBills,
    placeholderData: keepPreviousData,
  })

  const paymentsQuery = useQuery({
    queryKey: ['finance', 'my-finance', 'payments', paymentsQueryParams],
    queryFn: () => myFinanceService.listPayments(paymentsQueryParams.value),
    enabled: canReadBills,
    placeholderData: keepPreviousData,
  })

  const savingsQuery = useQuery({
    queryKey: ['finance', 'my-finance', 'savings', savingsQueryParams],
    queryFn: () => myFinanceService.getSavings(savingsQueryParams.value),
    enabled: canReadSavings,
    placeholderData: keepPreviousData,
  })

  function resetBillFilters() {
    billStatusFilter.value = 'ALL'
    billScheduleFilter.value = 'ALL'
  }

  function resetPaymentFilters() {
    paymentStatusFilter.value = 'ALL'
    paymentDateRange.value = { start: '', end: '' }
  }

  function resetSavingsFilters() {
    savingsTypeFilter.value = 'ALL'
    savingsStatusFilter.value = 'ALL'
    savingsDateRange.value = { start: '', end: '' }
  }

  const activeBillFiltersCount = computed(() => {
    let count = 0
    if (billStatusFilter.value !== 'ALL') count += 1
    if (billScheduleFilter.value !== 'ALL') count += 1
    return count
  })

  const activePaymentFiltersCount = computed(() => {
    let count = 0
    if (paymentStatusFilter.value !== 'ALL') count += 1
    if (paymentDateRange.value.start || paymentDateRange.value.end) count += 1
    return count
  })

  const activeSavingsFiltersCount = computed(() => {
    let count = 0
    if (savingsTypeFilter.value !== 'ALL') count += 1
    if (savingsStatusFilter.value !== 'ALL') count += 1
    if (savingsDateRange.value.start || savingsDateRange.value.end) count += 1
    return count
  })

  const savingsBalance = computed<number | null>(() => {
    if (savingsQuery.data.value?.meta) {
      return savingsQuery.data.value.meta.currentBalance
    }
    if (savingsQuery.isError.value) {
      return null
    }
    return summaryQuery.data.value?.savingsBalance ?? null
  })

  return {
    canReadBills,
    canReadSavings,
    activeTab,
    summary: summaryQuery.data,
    summaryPending: summaryQuery.isPending,
    summaryError: summaryQuery.isError,
    refetchSummary: summaryQuery.refetch,
    billsPage,
    billsPageSize,
    billsSort,
    billStatusFilter,
    billScheduleFilter,
    activeBillFiltersCount,
    resetBillFilters,
    bills: computed(() => billsQuery.data.value?.data ?? []),
    billsTotalItems: computed(() => billsQuery.data.value?.meta.total ?? 0),
    billsLoading: billsQuery.isFetching,
    billsError: billsQuery.isError,
    refetchBills: billsQuery.refetch,
    paymentsPage,
    paymentsPageSize,
    paymentsSort,
    paymentStatusFilter,
    paymentDateRange,
    activePaymentFiltersCount,
    resetPaymentFilters,
    payments: computed(() => paymentsQuery.data.value?.data ?? []),
    paymentsTotalItems: computed(
      () => paymentsQuery.data.value?.meta.total ?? 0,
    ),
    paymentsLoading: paymentsQuery.isFetching,
    paymentsError: paymentsQuery.isError,
    refetchPayments: paymentsQuery.refetch,
    savingsPage,
    savingsPageSize,
    savingsSort,
    savingsTypeFilter,
    savingsStatusFilter,
    savingsDateRange,
    activeSavingsFiltersCount,
    resetSavingsFilters,
    savingsTransactions: computed(() => savingsQuery.data.value?.data ?? []),
    savingsMeta: computed(() => savingsQuery.data.value?.meta ?? null),
    savingsTotalItems: computed(() => savingsQuery.data.value?.meta.total ?? 0),
    savingsBalance,
    savingsPending: savingsQuery.isPending,
    savingsLoading: savingsQuery.isFetching,
    savingsError: savingsQuery.isError,
    refetchSavings: savingsQuery.refetch,
  }
}
