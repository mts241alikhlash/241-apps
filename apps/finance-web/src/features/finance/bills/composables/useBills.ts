import { computed, ref, watch, type Ref } from 'vue'
import { useMutation, useQuery, useQueryClient } from '@tanstack/vue-query'
import { useAuthSession } from '@mts241alikhlash/platform/auth'
import { toast } from 'vue-sonner'
import { feeConfigsService } from '../../fee-configs/services/feeConfigsService'
import { fundsService } from '../../settings/services/fundsService'
import { extractFinanceError } from '../../shared/format'
import { invalidateFinanceLedgerQueries } from '../../shared/invalidate'
import { referencesService } from '../../shared/services/referencesService'
import type {
  BulkSppPayload,
  IssueBillPayload,
  ListBillsQuery,
  StudentBillItem,
} from '../../shared/types'
import { billsService } from '../services/billsService'

export type BillSortState = { id: string; desc: boolean } | null

export function useBills() {
  const queryClient = useQueryClient()
  const { hasPermission } = useAuthSession()

  const canRead = computed(() => hasPermission('finance-bills.read'))
  const canCreate = computed(() => hasPermission('finance-bills.create'))
  const canCreatePayment = computed(() =>
    hasPermission('finance-payments.create'),
  )
  const canReadReferences = computed(() =>
    hasPermission('finance-reports.read'),
  )
  const canReadFeeConfigs = computed(
    () =>
      hasPermission('finance-fee-configs.read') ||
      hasPermission('finance-fee-configs.manage'),
  )

  const page = ref(1)
  const pageSize = ref(10)
  const sort: Ref<BillSortState> = ref({
    id: 'issueDate',
    desc: true,
  })
  const fundFilter = ref('ALL')
  const academicYearFilter = ref('ALL')
  const gradeFilter = ref('ALL')
  const statusFilter = ref<'ALL' | StudentBillItem['status']>('ALL')
  const overdueOnlyFilter = ref<'ALL' | 'OVERDUE'>('ALL')
  const openingBalanceFilter = ref<'ALL' | 'OPENING' | 'REGULAR'>('ALL')
  const search = ref('')

  watch(
    [
      fundFilter,
      academicYearFilter,
      gradeFilter,
      statusFilter,
      overdueOnlyFilter,
      openingBalanceFilter,
      search,
      pageSize,
    ],
    () => {
      page.value = 1
    },
  )

  const queryParams = computed<ListBillsQuery>(() => {
    const sortId = sort.value?.id
    const sortBy: ListBillsQuery['sortBy'] =
      sortId === 'billNumber' ||
      sortId === 'dueDate' ||
      sortId === 'totalAmount' ||
      sortId === 'createdAt'
        ? sortId
        : 'issueDate'
    const sortOrder: ListBillsQuery['sortOrder'] =
      sort.value === null ? 'desc' : sort.value.desc ? 'desc' : 'asc'

    return {
      page: page.value,
      limit: pageSize.value,
      sortBy,
      sortOrder,
      ...(fundFilter.value !== 'ALL' && { fundId: fundFilter.value }),
      ...(academicYearFilter.value !== 'ALL' && {
        academicYearId: academicYearFilter.value,
      }),
      ...(statusFilter.value !== 'ALL' && { status: statusFilter.value }),
      ...(overdueOnlyFilter.value === 'OVERDUE' && { overdueOnly: true }),
      ...(openingBalanceFilter.value === 'OPENING' && {
        isOpeningBalance: true,
      }),
      ...(openingBalanceFilter.value === 'REGULAR' && {
        isOpeningBalance: false,
      }),
      ...(search.value.trim() && { search: search.value.trim() }),
    }
  })

  const billsQuery = useQuery({
    queryKey: ['finance', 'bills', queryParams],
    queryFn: () => billsService.list(queryParams.value),
    enabled: canRead,
  })

  const fundsQuery = useQuery({
    queryKey: ['finance', 'funds'],
    queryFn: () => fundsService.listFunds(),
  })

  const feeTypesQuery = useQuery({
    queryKey: ['finance', 'fee-configs', 'types'],
    queryFn: () => feeConfigsService.listFeeTypes(),
    enabled: canReadFeeConfigs,
  })

  const feePackagesQuery = useQuery({
    queryKey: ['finance', 'fee-configs', 'packages'],
    queryFn: () => feeConfigsService.listFeePackages(),
    enabled: canReadFeeConfigs,
  })

  const academicYearsQuery = useQuery({
    queryKey: ['finance', 'references', 'academic-years'],
    queryFn: () => referencesService.listAcademicYears(),
    enabled: canReadReferences,
  })

  const semestersQuery = useQuery({
    queryKey: ['finance', 'references', 'semesters'],
    queryFn: () => referencesService.listSemesters(),
    enabled: canReadReferences,
  })

  const gradesQuery = useQuery({
    queryKey: ['finance', 'references', 'grades'],
    queryFn: () => referencesService.listGrades(),
    enabled: canReadReferences,
  })

  const classroomsQuery = useQuery({
    queryKey: ['finance', 'references', 'classrooms'],
    queryFn: () => referencesService.listClassrooms(),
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

  async function invalidateAll() {
    await invalidateFinanceLedgerQueries(queryClient, [['finance', 'bills']])
  }

  const issueMutation = useMutation({
    mutationFn: (payload: IssueBillPayload) => billsService.issue(payload),
    onSuccess: async (created) => {
      toast.success(`Tagihan ${created.billNumber} berhasil diterbitkan.`)
      await invalidateAll()
    },
    onError: (error: unknown) => {
      toast.error(extractFinanceError(error, 'Gagal menerbitkan tagihan.'))
    },
  })

  const bulkSppMutation = useMutation({
    mutationFn: (payload: BulkSppPayload) => billsService.bulkSpp(payload),
    onSuccess: async (result) => {
      toast.success(
        `Generate SPP selesai: ${result.createdCount} dibuat, ${result.skippedCount} dilewati.`,
      )
      await invalidateAll()
    },
    onError: (error: unknown) => {
      toast.error(
        extractFinanceError(error, 'Gagal membuat tagihan SPP massal.'),
      )
    },
  })

  function resetFilters() {
    fundFilter.value = 'ALL'
    academicYearFilter.value = 'ALL'
    gradeFilter.value = 'ALL'
    statusFilter.value = 'ALL'
    overdueOnlyFilter.value = 'ALL'
    openingBalanceFilter.value = 'ALL'
    search.value = ''
  }

  const activeFiltersCount = computed(() => {
    let count = 0
    if (fundFilter.value !== 'ALL') count += 1
    if (academicYearFilter.value !== 'ALL') count += 1
    if (gradeFilter.value !== 'ALL') count += 1
    if (statusFilter.value !== 'ALL') count += 1
    if (overdueOnlyFilter.value !== 'ALL') count += 1
    if (openingBalanceFilter.value !== 'ALL') count += 1
    return count
  })

  const studentGradeByUserId = computed(() => {
    const map = new Map<
      string,
      { gradeId: string | null; gradeName: string | null }
    >()
    for (const student of studentsQuery.data.value ?? []) {
      map.set(student.userId, {
        gradeId: student.gradeId,
        gradeName: student.gradeName,
      })
    }
    return map
  })

  const gradeNameByUserId = computed(() => {
    const map = new Map<string, string>()
    for (const [userId, info] of studentGradeByUserId.value.entries()) {
      if (info.gradeName) map.set(userId, info.gradeName)
    }
    return map
  })

  const visibleBills = computed(() => {
    const list = billsQuery.data.value?.data ?? []
    if (gradeFilter.value === 'ALL') return list
    return list.filter(
      (bill) =>
        studentGradeByUserId.value.get(bill.payerUserId)?.gradeId ===
        gradeFilter.value,
    )
  })

  return {
    canRead,
    canCreate,
    canCreatePayment,
    page,
    pageSize,
    sort,
    fundFilter,
    academicYearFilter,
    gradeFilter,
    statusFilter,
    overdueOnlyFilter,
    openingBalanceFilter,
    search,
    activeFiltersCount,
    resetFilters,
    bills: visibleBills,
    gradeNameByUserId,
    totalItems: computed(() =>
      gradeFilter.value === 'ALL'
        ? (billsQuery.data.value?.meta.total ?? 0)
        : visibleBills.value.length,
    ),
    isPending: billsQuery.isPending,
    isError: billsQuery.isError,
    refetch: billsQuery.refetch,
    funds: computed(() => fundsQuery.data.value ?? []),
    feeTypes: computed(() => feeTypesQuery.data.value ?? []),
    feePackages: computed(() => feePackagesQuery.data.value ?? []),
    academicYears: computed(() => academicYearsQuery.data.value ?? []),
    semesters: computed(() => semestersQuery.data.value ?? []),
    grades: computed(() => gradesQuery.data.value ?? []),
    classrooms: computed(() => classroomsQuery.data.value ?? []),
    students: computed(() => studentsQuery.data.value ?? []),
    applicants: computed(() => applicantsQuery.data.value ?? []),
    issueMutation,
    bulkSppMutation,
  }
}
