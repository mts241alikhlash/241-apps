import { computed, type ComputedRef, onScopeDispose, ref, watch } from 'vue'
import { useMutation, useQuery, useQueryClient } from '@tanstack/vue-query'
import { toast } from 'vue-sonner'
import { useAuthSession } from '@mts241alikhlash/platform/auth'
import { extractCorrespondenceError } from '@/shared/api/errorMessage'
import { useAuthenticatedAsset } from '@/shared/api/useAuthenticatedAsset'
import {
  type CreateDispositionPayload,
  type CreateIncomingLetterPayload,
  type DispositionStatusFilter,
  type IncomingLetter,
  type IncomingLetterSortField,
  type IncomingLetterUrgency,
  type ListIncomingLettersQuery,
  type UpdateDispositionPayload,
  type UpdateIncomingLetterPayload,
  incomingService,
} from '../services/incomingService'

function resolveSortField(id: string | undefined): IncomingLetterSortField {
  if (
    id === 'agendaNumber' ||
    id === 'letterDate' ||
    id === 'createdAt' ||
    id === 'receivedDate'
  ) {
    return id
  }
  return 'receivedDate'
}

export async function triggerIncomingFileDownload(
  id: string,
  fallbackName?: string | null,
): Promise<void> {
  const blob = await incomingService.downloadFile(id)
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = fallbackName?.trim() || `surat-masuk-${id}`
  document.body.appendChild(link)
  link.click()
  link.remove()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

export async function downloadIncomingFileWithToast(
  letter: IncomingLetter,
): Promise<void> {
  try {
    await triggerIncomingFileDownload(letter.id, letter.fileOriginalName)
  } catch (error: unknown) {
    toast.error(
      extractCorrespondenceError(error, 'Gagal mengunduh berkas scan.'),
    )
  }
}

export function useIncomingLetters() {
  const { hasPermission } = useAuthSession()
  const queryClient = useQueryClient()

  const currentYear = new Date().getFullYear()
  const page = ref(1)
  const pageSize = ref(10)
  const yearFilter = ref<number | 'ALL'>('ALL')
  const urgencyFilter = ref<'ALL' | IncomingLetterUrgency>('ALL')
  const dispositionStatusFilter = ref<'ALL' | DispositionStatusFilter>('ALL')
  const search = ref('')
  const sort = ref<{ id: string; desc: boolean } | null>({
    id: 'receivedDate',
    desc: true,
  })

  const yearOptions = computed(() => {
    const years = [
      currentYear - 2,
      currentYear - 1,
      currentYear,
      currentYear + 1,
    ]
    return [...new Set(years)].sort((left, right) => right - left)
  })

  const canCreate = computed(() =>
    hasPermission('correspondence-incoming.create'),
  )
  const canUpdate = computed(() =>
    hasPermission('correspondence-incoming.update'),
  )
  const canDelete = computed(() =>
    hasPermission('correspondence-incoming.delete'),
  )

  const listQueryParams = computed<ListIncomingLettersQuery>(() => ({
    page: page.value,
    limit: pageSize.value,
    year: yearFilter.value === 'ALL' ? undefined : yearFilter.value,
    urgency: urgencyFilter.value === 'ALL' ? undefined : urgencyFilter.value,
    dispositionStatus:
      dispositionStatusFilter.value === 'ALL'
        ? undefined
        : dispositionStatusFilter.value,
    search: search.value.trim() || undefined,
    sortBy: sort.value ? resolveSortField(sort.value.id) : 'receivedDate',
    sortOrder: sort.value ? (sort.value.desc ? 'desc' : 'asc') : 'desc',
  }))

  const lettersQuery = useQuery({
    queryKey: computed(() => [
      'correspondence',
      'incoming-letters',
      listQueryParams.value,
    ]),
    queryFn: () => incomingService.list(listQueryParams.value),
  })

  function invalidateIncoming(letterId?: string): void {
    void queryClient.invalidateQueries({
      queryKey: ['correspondence', 'incoming-letters'],
    })
    void queryClient.invalidateQueries({
      queryKey: ['correspondence', 'dashboard'],
    })
    if (letterId) {
      void queryClient.invalidateQueries({
        queryKey: ['correspondence', 'incoming-letter', letterId],
      })
    }
  }

  function setPage(nextPage: number): void {
    page.value = nextPage
  }

  function setPageSize(nextSize: number): void {
    pageSize.value = nextSize
    page.value = 1
  }

  function setYearFilter(nextYear: number | 'ALL'): void {
    yearFilter.value = nextYear
    page.value = 1
  }

  function setUrgencyFilter(nextUrgency: 'ALL' | IncomingLetterUrgency): void {
    urgencyFilter.value = nextUrgency
    page.value = 1
  }

  function setDispositionStatusFilter(
    nextStatus: 'ALL' | DispositionStatusFilter,
  ): void {
    dispositionStatusFilter.value = nextStatus
    page.value = 1
  }

  function setSearch(nextSearch: string): void {
    search.value = nextSearch
    page.value = 1
  }

  function setSort(nextSort: { id: string; desc: boolean } | null): void {
    sort.value = nextSort
    page.value = 1
  }

  function resetFilters(): void {
    yearFilter.value = 'ALL'
    urgencyFilter.value = 'ALL'
    dispositionStatusFilter.value = 'ALL'
    search.value = ''
    page.value = 1
  }

  const createMutation = useMutation({
    mutationFn: (payload: CreateIncomingLetterPayload) =>
      incomingService.create(payload),
    onSuccess: (created) => {
      invalidateIncoming(created.id)
    },
  })

  const updateMutation = useMutation({
    mutationFn: (input: { id: string; payload: UpdateIncomingLetterPayload }) =>
      incomingService.update(input.id, input.payload),
    onSuccess: (updated) => {
      invalidateIncoming(updated.id)
    },
  })

  const uploadFileMutation = useMutation({
    mutationFn: (input: { id: string; file: File }) =>
      incomingService.uploadFile(input.id, input.file),
    onSuccess: (updated) => {
      invalidateIncoming(updated.id)
    },
  })

  const deleteMutation = useMutation({
    mutationFn: (id: string) => incomingService.remove(id),
    onSuccess: (_result, id) => {
      invalidateIncoming(id)
      toast.success('Surat masuk berhasil dihapus.')
    },
    onError: (error: unknown) => {
      toast.error(
        extractCorrespondenceError(error, 'Gagal menghapus surat masuk.'),
      )
    },
  })

  return {
    canCreate,
    canUpdate,
    canDelete,
    page,
    pageSize,
    yearFilter,
    yearOptions,
    urgencyFilter,
    dispositionStatusFilter,
    search,
    sort,
    setPage,
    setPageSize,
    setYearFilter,
    setUrgencyFilter,
    setDispositionStatusFilter,
    setSearch,
    setSort,
    resetFilters,
    letters: computed(() => lettersQuery.data.value?.data ?? []),
    meta: computed(
      () =>
        lettersQuery.data.value?.meta ?? {
          total: 0,
          page: 1,
          limit: pageSize.value,
          totalPages: 1,
        },
    ),
    isLoading: lettersQuery.isPending,
    isError: lettersQuery.isError,
    refetch: lettersQuery.refetch,
    createMutation,
    updateMutation,
    uploadFileMutation,
    deleteMutation,
    downloadFile: downloadIncomingFileWithToast,
  }
}

export function useIncomingLetterDetail(letterId: ComputedRef<string>) {
  const { hasPermission } = useAuthSession()
  const queryClient = useQueryClient()

  const canUpdateIncoming = computed(() =>
    hasPermission('correspondence-incoming.update'),
  )
  const canDeleteIncoming = computed(() =>
    hasPermission('correspondence-incoming.delete'),
  )
  const canManageDispositions = computed(() =>
    hasPermission('correspondence-dispositions.manage'),
  )

  const letterQuery = useQuery({
    queryKey: computed(() => [
      'correspondence',
      'incoming-letter',
      letterId.value,
    ]),
    queryFn: () => incomingService.getById(letterId.value),
    enabled: computed(() => Boolean(letterId.value)),
  })

  const scanAsset = useAuthenticatedAsset(
    () => {
      const letter = letterQuery.data.value
      if (!letter?.fileStorageKey) {
        return Promise.resolve(null)
      }
      return incomingService.downloadFile(letter.id)
    },
    { immediate: false },
  )

  watch(
    () => [
      letterQuery.data.value?.id,
      letterQuery.data.value?.fileStorageKey,
      letterQuery.data.value?.updatedAt,
    ],
    () => {
      const letter = letterQuery.data.value
      if (letter?.fileStorageKey) {
        void scanAsset.reload()
      } else {
        scanAsset.clear()
      }
    },
    { immediate: true },
  )

  function invalidateDetail(): void {
    void queryClient.invalidateQueries({
      queryKey: ['correspondence', 'incoming-letter', letterId.value],
    })
    void queryClient.invalidateQueries({
      queryKey: ['correspondence', 'incoming-letters'],
    })
    void queryClient.invalidateQueries({
      queryKey: ['correspondence', 'dashboard'],
    })
  }

  const updateLetterMutation = useMutation({
    mutationFn: (input: { id: string; payload: UpdateIncomingLetterPayload }) =>
      incomingService.update(input.id, input.payload),
    onSuccess: (updated) => {
      queryClient.setQueryData(
        ['correspondence', 'incoming-letter', updated.id],
        updated,
      )
      invalidateDetail()
    },
  })

  const uploadFileMutation = useMutation({
    mutationFn: (input: { id: string; file: File }) =>
      incomingService.uploadFile(input.id, input.file),
    onSuccess: (updated) => {
      queryClient.setQueryData(
        ['correspondence', 'incoming-letter', updated.id],
        updated,
      )
      invalidateDetail()
      void scanAsset.reload()
      toast.success('Berkas scan surat masuk berhasil diunggah.')
    },
    onError: (error: unknown) => {
      toast.error(
        extractCorrespondenceError(error, 'Gagal mengunggah berkas scan.'),
      )
    },
  })

  const deleteLetterMutation = useMutation({
    mutationFn: (id: string) => incomingService.remove(id),
    onSuccess: () => {
      invalidateDetail()
      toast.success('Surat masuk berhasil dihapus.')
    },
    onError: (error: unknown) => {
      toast.error(
        extractCorrespondenceError(error, 'Gagal menghapus surat masuk.'),
      )
    },
  })

  const createDispositionMutation = useMutation({
    mutationFn: (input: {
      incomingLetterId: string
      payload: CreateDispositionPayload
    }) =>
      incomingService.createDisposition(input.incomingLetterId, input.payload),
    onSuccess: () => {
      invalidateDetail()
      toast.success('Disposisi berhasil ditambahkan.')
    },
  })

  const updateDispositionMutation = useMutation({
    mutationFn: (input: { id: string; payload: UpdateDispositionPayload }) =>
      incomingService.updateDisposition(input.id, input.payload),
    onSuccess: () => {
      invalidateDetail()
      toast.success('Disposisi berhasil diperbarui.')
    },
  })

  const deleteDispositionMutation = useMutation({
    mutationFn: (id: string) => incomingService.removeDisposition(id),
    onSuccess: () => {
      invalidateDetail()
      toast.success('Disposisi berhasil dihapus.')
    },
    onError: (error: unknown) => {
      toast.error(
        extractCorrespondenceError(error, 'Gagal menghapus disposisi.'),
      )
    },
  })

  return {
    canUpdateIncoming,
    canDeleteIncoming,
    canManageDispositions,
    letter: letterQuery.data,
    isPending: letterQuery.isPending,
    isError: letterQuery.isError,
    refetch: letterQuery.refetch,
    scanUrl: scanAsset.objectUrl,
    scanLoading: scanAsset.loading,
    scanError: scanAsset.error,
    reloadScan: scanAsset.reload,
    updateLetterMutation,
    uploadFileMutation,
    deleteLetterMutation,
    createDispositionMutation,
    updateDispositionMutation,
    deleteDispositionMutation,
    downloadFile: downloadIncomingFileWithToast,
  }
}

export function useEmployeeLookup(
  searchTerm: ComputedRef<string>,
  enabled: ComputedRef<boolean>,
) {
  const debouncedSearch = ref(searchTerm.value)
  let timer: ReturnType<typeof setTimeout> | undefined

  watch(searchTerm, (next) => {
    if (timer) clearTimeout(timer)
    timer = setTimeout(() => {
      debouncedSearch.value = next
    }, 200)
  })

  onScopeDispose(() => {
    if (timer) {
      clearTimeout(timer)
      timer = undefined
    }
  })

  const employeesQuery = useQuery({
    queryKey: computed(() => [
      'correspondence',
      'lookup-employees',
      'incoming',
      debouncedSearch.value.trim(),
    ]),
    queryFn: () =>
      incomingService.searchEmployees({
        search: debouncedSearch.value.trim() || undefined,
        limit: 30,
      }),
    enabled,
  })

  const degraded = computed(
    () =>
      Boolean(employeesQuery.isError.value) ||
      Boolean(employeesQuery.data.value?.degraded),
  )

  return {
    employees: computed(() => employeesQuery.data.value?.items ?? []),
    isPending: employeesQuery.isPending,
    isError: employeesQuery.isError,
    degraded,
    refetch: employeesQuery.refetch,
  }
}
