import { computed, ref, watch } from 'vue'
import { keepPreviousData, useMutation, useQuery } from '@tanstack/vue-query'
import { useAuthSession } from '@mts241alikhlash/platform/auth'
import { toast } from 'vue-sonner'
import { fundsService } from '../../settings/services/fundsService'
import { extractFinanceError, todayIsoDate } from '../../shared/format'
import { referencesService } from '../../shared/services/referencesService'
import type { ArrearsPayerItem, ArrearsReportQuery } from '../../shared/types'
import { reportsService } from '../services/reportsService'

export function useArrearsReport() {
  const { hasPermission } = useAuthSession()
  const canExport = computed(() => hasPermission('finance-reports.export'))

  const page = ref(1)
  const pageSize = ref(10)
  const payerKindFilter = ref<'ALL' | ArrearsPayerItem['payerKind']>('ALL')
  const fundFilter = ref('ALL')
  const academicYearFilter = ref('ALL')
  const overdueOnlyFilter = ref<'ALL' | 'OVERDUE'>('ALL')
  const asOfDate = ref<string>(todayIsoDate())
  const search = ref('')

  watch(
    [
      payerKindFilter,
      fundFilter,
      academicYearFilter,
      overdueOnlyFilter,
      asOfDate,
      search,
      pageSize,
    ],
    () => {
      page.value = 1
    },
  )

  const queryParams = computed<ArrearsReportQuery>(() => ({
    ...(asOfDate.value && { asOfDate: asOfDate.value }),
    ...(payerKindFilter.value !== 'ALL' && {
      payerKind: payerKindFilter.value,
    }),
    ...(fundFilter.value !== 'ALL' && { fundId: fundFilter.value }),
    ...(academicYearFilter.value !== 'ALL' && {
      academicYearId: academicYearFilter.value,
    }),
    ...(overdueOnlyFilter.value === 'OVERDUE' && { overdueOnly: true }),
    ...(search.value.trim() && { search: search.value.trim() }),
  }))

  const reportQuery = useQuery({
    queryKey: ['finance', 'reports', 'arrears', queryParams],
    queryFn: () => reportsService.getArrears(queryParams.value),
    placeholderData: keepPreviousData,
  })

  const fundsQuery = useQuery({
    queryKey: ['finance', 'funds'],
    queryFn: () => fundsService.listFunds(),
  })

  const academicYearsQuery = useQuery({
    queryKey: ['finance', 'references', 'academic-years'],
    queryFn: () => referencesService.listAcademicYears(),
  })

  const exportMutation = useMutation({
    mutationFn: () => reportsService.exportExcel('arrears', queryParams.value),
    onSuccess: () => {
      toast.success('Berkas Excel Laporan Tunggakan berhasil diunduh.')
    },
    onError: (error: unknown) => {
      toast.error(
        extractFinanceError(error, 'Gagal mengekspor Laporan Tunggakan.'),
      )
    },
  })

  function resetFilters() {
    payerKindFilter.value = 'ALL'
    fundFilter.value = 'ALL'
    academicYearFilter.value = 'ALL'
    overdueOnlyFilter.value = 'ALL'
    asOfDate.value = todayIsoDate()
    search.value = ''
    page.value = 1
  }

  const activeFiltersCount = computed(() => {
    let count = 0
    if (payerKindFilter.value !== 'ALL') count += 1
    if (fundFilter.value !== 'ALL') count += 1
    if (academicYearFilter.value !== 'ALL') count += 1
    if (overdueOnlyFilter.value !== 'ALL') count += 1
    if (asOfDate.value && asOfDate.value !== todayIsoDate()) count += 1
    return count
  })

  return {
    canExport,
    page,
    pageSize,
    payerKindFilter,
    fundFilter,
    academicYearFilter,
    overdueOnlyFilter,
    asOfDate,
    search,
    activeFiltersCount,
    resetFilters,
    report: reportQuery.data,
    items: computed(() => reportQuery.data.value?.items ?? []),
    isPending: reportQuery.isPending,
    isFetching: reportQuery.isFetching,
    isError: reportQuery.isError,
    refetch: reportQuery.refetch,
    funds: computed(() => fundsQuery.data.value ?? []),
    academicYears: computed(() => academicYearsQuery.data.value ?? []),
    exportMutation,
  }
}
