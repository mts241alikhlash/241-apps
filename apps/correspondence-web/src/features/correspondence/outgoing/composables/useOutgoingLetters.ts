import {
  computed,
  type ComputedRef,
  onScopeDispose,
  ref,
  type Ref,
  watch,
} from 'vue'
import { useMutation, useQuery, useQueryClient } from '@tanstack/vue-query'
import { toast } from 'vue-sonner'
import { useAuthSession } from '@mts241alikhlash/platform/auth'
import { settingsService } from '@/features/correspondence/settings/services/settingsService'
import { templatesService } from '@/features/correspondence/templates/services/templatesService'
import { extractCorrespondenceError } from '@/shared/api/errorMessage'
import { useAuthenticatedAsset } from '@/shared/api/useAuthenticatedAsset'
import {
  type CreateOutgoingLetterPayload,
  type ListOutgoingLettersQuery,
  type OutgoingLetter,
  type OutgoingLetterSortField,
  type OutgoingLetterStatus,
  type ReserveOutgoingLetterPayload,
  type UpdateOutgoingLetterPayload,
  type VoidOutgoingLetterPayload,
  outgoingService,
} from '../services/outgoingService'

export type SiakadLookupMode = 'STUDENT' | 'EMPLOYEE' | 'EMPLOYEES_MULTI'

function resolveSortField(id: string | undefined): OutgoingLetterSortField {
  if (id === 'letterNumber' || id === 'createdAt' || id === 'letterDate') {
    return id
  }
  return 'letterDate'
}

export async function triggerArchiveDownload(
  id: string,
  fallbackName?: string | null,
): Promise<void> {
  const blob = await outgoingService.downloadArchiveFile(id)
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = fallbackName?.trim() || `arsip-surat-${id}`
  document.body.appendChild(link)
  link.click()
  link.remove()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

export async function downloadLetterArchiveWithToast(
  letter: OutgoingLetter,
): Promise<void> {
  try {
    await triggerArchiveDownload(letter.id, letter.archiveFileOriginalName)
  } catch (error: unknown) {
    toast.error(
      extractCorrespondenceError(error, 'Gagal mengunduh berkas arsip.'),
    )
  }
}

export function useOutgoingLetters() {
  const { hasPermission } = useAuthSession()
  const queryClient = useQueryClient()

  const currentYear = new Date().getFullYear()
  const page = ref(1)
  const pageSize = ref(10)
  const yearFilter = ref<number | 'ALL'>('ALL')
  const categoryFilter = ref<string>('ALL')
  const statusFilter = ref<'ALL' | OutgoingLetterStatus>('ALL')
  const search = ref('')
  const sort = ref<{ id: string; desc: boolean } | null>({
    id: 'letterDate',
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
    hasPermission('correspondence-letters.create'),
  )
  const canUpdate = computed(() =>
    hasPermission('correspondence-letters.update'),
  )
  const canDelete = computed(() =>
    hasPermission('correspondence-letters.delete'),
  )
  const canVoid = computed(() => hasPermission('correspondence-letters.void'))
  const canSignDigital = computed(() =>
    hasPermission('correspondence-letters.sign-digital'),
  )

  const listQueryParams = computed<ListOutgoingLettersQuery>(() => ({
    page: page.value,
    limit: pageSize.value,
    year: yearFilter.value === 'ALL' ? undefined : yearFilter.value,
    categoryId:
      categoryFilter.value === 'ALL' ? undefined : categoryFilter.value,
    status: statusFilter.value === 'ALL' ? undefined : statusFilter.value,
    search: search.value.trim() || undefined,
    sortBy: sort.value ? resolveSortField(sort.value.id) : 'letterDate',
    sortOrder: sort.value ? (sort.value.desc ? 'desc' : 'asc') : 'desc',
  }))

  const lettersQuery = useQuery({
    queryKey: computed(() => [
      'correspondence',
      'outgoing-letters',
      listQueryParams.value,
    ]),
    queryFn: () => outgoingService.list(listQueryParams.value),
  })

  const categoriesQuery = useQuery({
    queryKey: ['correspondence', 'categories', 'outgoing'],
    queryFn: () => templatesService.listCategories({ includeInactive: true }),
  })

  const settingQuery = useQuery({
    queryKey: ['correspondence', 'settings'],
    queryFn: () => settingsService.getSetting(),
  })

  function invalidateOutgoing(): void {
    void queryClient.invalidateQueries({
      queryKey: ['correspondence', 'outgoing-letters'],
    })
    void queryClient.invalidateQueries({
      queryKey: ['correspondence', 'dashboard'],
    })
    void queryClient.invalidateQueries({
      queryKey: ['correspondence', 'categories'],
    })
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

  function setCategoryFilter(nextCategory: string): void {
    categoryFilter.value = nextCategory
    page.value = 1
  }

  function setStatusFilter(nextStatus: 'ALL' | OutgoingLetterStatus): void {
    statusFilter.value = nextStatus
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
    categoryFilter.value = 'ALL'
    statusFilter.value = 'ALL'
    search.value = ''
    page.value = 1
  }

  const reserveMutation = useMutation({
    mutationFn: (payload: ReserveOutgoingLetterPayload) =>
      outgoingService.reserve(payload),
    onSuccess: () => {
      invalidateOutgoing()
      toast.success('Nomor surat berhasil dipesan.')
    },
  })

  const createExternalMutation = useMutation({
    mutationFn: async (input: {
      payload: CreateOutgoingLetterPayload
      archiveFile: File | null
    }) => {
      const created = await outgoingService.create(input.payload)
      if (!input.archiveFile) {
        return { letter: created, uploadError: null as unknown }
      }
      try {
        const updated = await outgoingService.uploadArchiveFile(
          created.id,
          input.archiveFile,
        )
        return { letter: updated, uploadError: null as unknown }
      } catch (error: unknown) {
        return { letter: created, uploadError: error }
      }
    },
    onSuccess: (result) => {
      invalidateOutgoing()
      if (result.uploadError) {
        toast.error(
          extractCorrespondenceError(
            result.uploadError,
            'Surat terdaftar, tetapi unggah berkas arsip gagal. Silakan unggah ulang dari aksi baris.',
          ),
        )
        return
      }
      toast.success('Arsip surat eksternal berhasil disimpan.')
    },
  })

  const issueMutation = useMutation({
    mutationFn: (id: string) => outgoingService.issue(id),
    onSuccess: () => {
      invalidateOutgoing()
      toast.success('Surat keluar berhasil diterbitkan.')
    },
    onError: (error: unknown) => {
      toast.error(
        extractCorrespondenceError(error, 'Gagal menerbitkan surat keluar.'),
      )
    },
  })

  const voidMutation = useMutation({
    mutationFn: (input: { id: string; payload: VoidOutgoingLetterPayload }) =>
      outgoingService.voidLetter(input.id, input.payload),
    onSuccess: () => {
      invalidateOutgoing()
      toast.success('Surat keluar berhasil dibatalkan.')
    },
  })

  const duplicateMutation = useMutation({
    mutationFn: (id: string) => outgoingService.duplicate(id),
    onSuccess: () => {
      invalidateOutgoing()
      toast.success('Surat berhasil diduplikasi menjadi draf baru.')
    },
    onError: (error: unknown) => {
      toast.error(
        extractCorrespondenceError(error, 'Gagal menduplikasi surat keluar.'),
      )
    },
  })

  const deleteMutation = useMutation({
    mutationFn: (id: string) => outgoingService.remove(id),
    onSuccess: () => {
      invalidateOutgoing()
      toast.success('Draf surat keluar berhasil dihapus.')
    },
    onError: (error: unknown) => {
      toast.error(
        extractCorrespondenceError(error, 'Gagal menghapus draf surat keluar.'),
      )
    },
  })

  const uploadArchiveMutation = useMutation({
    mutationFn: (input: { id: string; file: File }) =>
      outgoingService.uploadArchiveFile(input.id, input.file),
    onSuccess: () => {
      invalidateOutgoing()
      toast.success('Berkas arsip scan berhasil diunggah.')
    },
  })

  async function downloadArchive(letter: OutgoingLetter): Promise<void> {
    await downloadLetterArchiveWithToast(letter)
  }

  return {
    canCreate,
    canUpdate,
    canDelete,
    canVoid,
    canSignDigital,
    page,
    pageSize,
    yearFilter,
    yearOptions,
    categoryFilter,
    statusFilter,
    search,
    sort,
    setPage,
    setPageSize,
    setYearFilter,
    setCategoryFilter,
    setStatusFilter,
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
    categories: computed(() => categoriesQuery.data.value ?? []),
    setting: settingQuery.data,
    reserveMutation,
    createExternalMutation,
    issueMutation,
    voidMutation,
    duplicateMutation,
    deleteMutation,
    uploadArchiveMutation,
    downloadArchive,
  }
}

export function useSiakadLookup(
  mode: ComputedRef<SiakadLookupMode>,
  searchTerm: ComputedRef<string>,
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

  const studentsQuery = useQuery({
    queryKey: computed(() => [
      'correspondence',
      'lookup-students',
      debouncedSearch.value.trim(),
    ]),
    queryFn: () =>
      outgoingService.searchStudents({
        search: debouncedSearch.value.trim() || undefined,
        limit: 20,
      }),
    enabled: computed(() => mode.value === 'STUDENT'),
  })

  const employeesQuery = useQuery({
    queryKey: computed(() => [
      'correspondence',
      'lookup-employees',
      debouncedSearch.value.trim(),
    ]),
    queryFn: () =>
      outgoingService.searchEmployees({
        search: debouncedSearch.value.trim() || undefined,
        limit: 30,
      }),
    enabled: computed(
      () => mode.value === 'EMPLOYEE' || mode.value === 'EMPLOYEES_MULTI',
    ),
  })

  const activeQuery = computed(() =>
    mode.value === 'STUDENT' ? studentsQuery : employeesQuery,
  )

  const degraded = computed(() => {
    if (activeQuery.value.isError.value) return true
    if (mode.value === 'STUDENT') {
      return Boolean(studentsQuery.data.value?.degraded)
    }
    return Boolean(employeesQuery.data.value?.degraded)
  })

  return {
    students: computed(() => studentsQuery.data.value?.items ?? []),
    employees: computed(() => employeesQuery.data.value?.items ?? []),
    isPending: computed(() => activeQuery.value.isPending.value),
    isError: computed(() => activeQuery.value.isError.value),
    degraded,
    refetch: () => activeQuery.value.refetch(),
  }
}

export function useOutgoingEditorData(
  letterId: ComputedRef<string | undefined>,
  selectedSignerId: Ref<string | null>,
) {
  const { hasPermission } = useAuthSession()
  const queryClient = useQueryClient()

  const canCreate = computed(() =>
    hasPermission('correspondence-letters.create'),
  )
  const canUpdate = computed(() =>
    hasPermission('correspondence-letters.update'),
  )
  const canSignDigital = computed(() =>
    hasPermission('correspondence-letters.sign-digital'),
  )

  const letterQuery = useQuery({
    queryKey: computed(() => [
      'correspondence',
      'outgoing-letter',
      letterId.value,
    ]),
    queryFn: () => outgoingService.getById(letterId.value ?? ''),
    enabled: computed(() => Boolean(letterId.value)),
  })

  const categoriesQuery = useQuery({
    queryKey: ['correspondence', 'categories', 'outgoing'],
    queryFn: () => templatesService.listCategories({ includeInactive: true }),
  })

  const templatesQuery = useQuery({
    queryKey: ['correspondence', 'templates', 'outgoing'],
    queryFn: () => templatesService.listTemplates({ includeInactive: true }),
  })

  const settingQuery = useQuery({
    queryKey: ['correspondence', 'settings'],
    queryFn: () => settingsService.getSetting(),
  })

  const signersQuery = useQuery({
    queryKey: ['correspondence', 'signers'],
    queryFn: () => settingsService.listSigners(true),
  })

  const contextQuery = useQuery({
    queryKey: ['correspondence', 'lookup-context'],
    queryFn: () => outgoingService.getContext(),
  })

  const isFrozenSnapshot = computed(() => {
    const status = letterQuery.data.value?.status
    return status === 'ISSUED' || status === 'VOID'
  })

  const activeSigner = computed(
    () =>
      (signersQuery.data.value ?? []).find(
        (item) => item.id === selectedSignerId.value,
      ) ?? null,
  )

  const logoAsset = useAuthenticatedAsset(
    () => {
      const letter = letterQuery.data.value
      if (letter && (letter.status === 'ISSUED' || letter.status === 'VOID')) {
        return outgoingService.downloadSnapshotAssetOrNull(
          letter.id,
          'logo',
          Boolean(letter.letterheadSnapshot?.logoStorageKey),
        )
      }
      return settingsService.downloadAssetOrNull(
        'logo',
        Boolean(settingQuery.data.value?.logoStorageKey),
      )
    },
    { immediate: false },
  )

  const stampAsset = useAuthenticatedAsset(
    () => {
      const letter = letterQuery.data.value
      if (letter && (letter.status === 'ISSUED' || letter.status === 'VOID')) {
        return outgoingService.downloadSnapshotAssetOrNull(
          letter.id,
          'stamp',
          Boolean(letter.letterheadSnapshot?.stampStorageKey),
        )
      }
      return settingsService.downloadAssetOrNull(
        'stamp',
        Boolean(settingQuery.data.value?.stampStorageKey),
      )
    },
    { immediate: false },
  )

  const basmalahAsset = useAuthenticatedAsset(
    () => {
      const letter = letterQuery.data.value
      if (letter && (letter.status === 'ISSUED' || letter.status === 'VOID')) {
        return outgoingService.downloadSnapshotAssetOrNull(
          letter.id,
          'basmalah',
          Boolean(letter.letterheadSnapshot?.basmalahStorageKey),
        )
      }
      return settingsService.downloadAssetOrNull(
        'basmalah',
        Boolean(settingQuery.data.value?.basmalahStorageKey),
      )
    },
    { immediate: false },
  )

  const signatureAsset = useAuthenticatedAsset(
    () => {
      const letter = letterQuery.data.value
      if (letter && (letter.status === 'ISSUED' || letter.status === 'VOID')) {
        return outgoingService.downloadSnapshotAssetOrNull(
          letter.id,
          'signature',
          Boolean(letter.signerSnapshot?.signatureStorageKey),
        )
      }
      const signer = activeSigner.value
      if (!signer?.signatureStorageKey) {
        return Promise.resolve(null)
      }
      return settingsService.downloadSignatureOrNull(signer.id, true)
    },
    { immediate: false },
  )

  watch(
    () => [
      isFrozenSnapshot.value,
      letterQuery.data.value?.id,
      letterQuery.data.value?.letterheadSnapshot?.logoStorageKey,
      settingQuery.data.value?.logoStorageKey,
    ],
    () => {
      const letter = letterQuery.data.value
      const hasKey = isFrozenSnapshot.value
        ? Boolean(letter?.letterheadSnapshot?.logoStorageKey)
        : Boolean(settingQuery.data.value?.logoStorageKey)
      if (hasKey) void logoAsset.reload()
      else logoAsset.clear()
    },
    { immediate: true },
  )

  watch(
    () => [
      isFrozenSnapshot.value,
      letterQuery.data.value?.id,
      letterQuery.data.value?.letterheadSnapshot?.stampStorageKey,
      settingQuery.data.value?.stampStorageKey,
    ],
    () => {
      const letter = letterQuery.data.value
      const hasKey = isFrozenSnapshot.value
        ? Boolean(letter?.letterheadSnapshot?.stampStorageKey)
        : Boolean(settingQuery.data.value?.stampStorageKey)
      if (hasKey) void stampAsset.reload()
      else stampAsset.clear()
    },
    { immediate: true },
  )

  watch(
    () => [
      isFrozenSnapshot.value,
      letterQuery.data.value?.id,
      letterQuery.data.value?.letterheadSnapshot?.basmalahStorageKey,
      settingQuery.data.value?.basmalahStorageKey,
    ],
    () => {
      const letter = letterQuery.data.value
      const hasKey = isFrozenSnapshot.value
        ? Boolean(letter?.letterheadSnapshot?.basmalahStorageKey)
        : Boolean(settingQuery.data.value?.basmalahStorageKey)
      if (hasKey) void basmalahAsset.reload()
      else basmalahAsset.clear()
    },
    { immediate: true },
  )

  watch(
    () => [
      isFrozenSnapshot.value,
      letterQuery.data.value?.id,
      letterQuery.data.value?.signerSnapshot?.signatureStorageKey,
      activeSigner.value?.id,
      activeSigner.value?.signatureStorageKey,
    ],
    () => {
      const letter = letterQuery.data.value
      const hasKey = isFrozenSnapshot.value
        ? Boolean(letter?.signerSnapshot?.signatureStorageKey)
        : Boolean(activeSigner.value?.signatureStorageKey)
      if (hasKey) void signatureAsset.reload()
      else signatureAsset.clear()
    },
    { immediate: true },
  )

  function invalidateAfterSave(id?: string): void {
    void queryClient.invalidateQueries({
      queryKey: ['correspondence', 'outgoing-letters'],
    })
    void queryClient.invalidateQueries({
      queryKey: ['correspondence', 'dashboard'],
    })
    void queryClient.invalidateQueries({
      queryKey: ['correspondence', 'categories'],
    })
    if (id) {
      void queryClient.invalidateQueries({
        queryKey: ['correspondence', 'outgoing-letter', id],
      })
    }
  }

  const createMutation = useMutation({
    mutationFn: (payload: CreateOutgoingLetterPayload) =>
      outgoingService.create(payload),
    onSuccess: (created) => {
      queryClient.setQueryData(
        ['correspondence', 'outgoing-letter', created.id],
        created,
      )
      invalidateAfterSave(created.id)
    },
  })

  const updateMutation = useMutation({
    mutationFn: (input: { id: string; payload: UpdateOutgoingLetterPayload }) =>
      outgoingService.update(input.id, input.payload),
    onSuccess: (updated) => {
      queryClient.setQueryData(
        ['correspondence', 'outgoing-letter', updated.id],
        updated,
      )
      invalidateAfterSave(updated.id)
    },
  })

  const issueMutation = useMutation({
    mutationFn: (id: string) => outgoingService.issue(id),
    onSuccess: (issued) => {
      queryClient.setQueryData(
        ['correspondence', 'outgoing-letter', issued.id],
        issued,
      )
      invalidateAfterSave(issued.id)
    },
  })

  const duplicateMutation = useMutation({
    mutationFn: (id: string) => outgoingService.duplicate(id),
    onSuccess: () => {
      invalidateAfterSave()
    },
  })

  return {
    canCreate,
    canUpdate,
    canSignDigital,
    letter: letterQuery.data,
    letterPending: letterQuery.isPending,
    letterError: letterQuery.isError,
    refetchLetter: letterQuery.refetch,
    categories: computed(() => categoriesQuery.data.value ?? []),
    templates: computed(() => templatesQuery.data.value ?? []),
    setting: settingQuery.data,
    signers: computed(() => signersQuery.data.value ?? []),
    context: contextQuery.data,
    contextDegraded: computed(
      () =>
        Boolean(contextQuery.data.value?.degraded) ||
        contextQuery.isError.value,
    ),
    assetUrls: computed(() => ({
      logoUrl: logoAsset.objectUrl.value,
      stampUrl: stampAsset.objectUrl.value,
      basmalahUrl: basmalahAsset.objectUrl.value,
      signatureUrl: signatureAsset.objectUrl.value,
    })),
    createMutation,
    updateMutation,
    issueMutation,
    duplicateMutation,
    downloadArchive: downloadLetterArchiveWithToast,
  }
}

export function useOutgoingPrintData(letterId: ComputedRef<string>) {
  const letterQuery = useQuery({
    queryKey: computed(() => [
      'correspondence',
      'outgoing-letter',
      letterId.value,
    ]),
    queryFn: () => outgoingService.getById(letterId.value),
    enabled: computed(() => Boolean(letterId.value)),
  })

  const isFrozenSnapshot = computed(() => {
    const status = letterQuery.data.value?.status
    return status === 'ISSUED' || status === 'VOID'
  })

  const settingQuery = useQuery({
    queryKey: ['correspondence', 'settings'],
    queryFn: () => settingsService.getSetting(),
    enabled: computed(
      () => Boolean(letterQuery.data.value) && !isFrozenSnapshot.value,
    ),
  })

  const signersQuery = useQuery({
    queryKey: ['correspondence', 'signers'],
    queryFn: () => settingsService.listSigners(true),
    enabled: computed(
      () => Boolean(letterQuery.data.value) && !isFrozenSnapshot.value,
    ),
  })

  const liveSigner = computed(() => {
    const id = letterQuery.data.value?.signerId
    if (!id) return null
    return (
      (signersQuery.data.value ?? []).find((item) => item.id === id) ?? null
    )
  })

  const logoAsset = useAuthenticatedAsset(
    () => {
      const letter = letterQuery.data.value
      if (!letter) return Promise.resolve(null)
      const hasKey = isFrozenSnapshot.value
        ? Boolean(letter.letterheadSnapshot?.logoStorageKey)
        : Boolean(settingQuery.data.value?.logoStorageKey)
      return outgoingService.downloadSnapshotAssetOrNull(
        letter.id,
        'logo',
        hasKey,
      )
    },
    { immediate: false },
  )

  const stampAsset = useAuthenticatedAsset(
    () => {
      const letter = letterQuery.data.value
      if (!letter?.useDigitalStamp) return Promise.resolve(null)
      const hasKey = isFrozenSnapshot.value
        ? Boolean(letter.letterheadSnapshot?.stampStorageKey)
        : Boolean(settingQuery.data.value?.stampStorageKey)
      return outgoingService.downloadSnapshotAssetOrNull(
        letter.id,
        'stamp',
        hasKey,
      )
    },
    { immediate: false },
  )

  const basmalahAsset = useAuthenticatedAsset(
    () => {
      const letter = letterQuery.data.value
      if (!letter?.showBasmalah) return Promise.resolve(null)
      const hasKey = isFrozenSnapshot.value
        ? Boolean(letter.letterheadSnapshot?.basmalahStorageKey)
        : Boolean(settingQuery.data.value?.basmalahStorageKey)
      return outgoingService.downloadSnapshotAssetOrNull(
        letter.id,
        'basmalah',
        hasKey,
      )
    },
    { immediate: false },
  )

  const signatureAsset = useAuthenticatedAsset(
    () => {
      const letter = letterQuery.data.value
      if (!letter?.useDigitalSignature) return Promise.resolve(null)
      const hasKey = isFrozenSnapshot.value
        ? Boolean(letter.signerSnapshot?.signatureStorageKey)
        : Boolean(liveSigner.value?.signatureStorageKey)
      return outgoingService.downloadSnapshotAssetOrNull(
        letter.id,
        'signature',
        hasKey,
      )
    },
    { immediate: false },
  )

  watch(
    () => [
      letterQuery.data.value?.id,
      letterQuery.data.value?.status,
      letterQuery.data.value?.letterheadSnapshot?.logoStorageKey,
      settingQuery.data.value?.logoStorageKey,
    ],
    () => {
      const letter = letterQuery.data.value
      if (!letter) return
      const hasKey = isFrozenSnapshot.value
        ? Boolean(letter.letterheadSnapshot?.logoStorageKey)
        : Boolean(settingQuery.data.value?.logoStorageKey)
      if (hasKey) void logoAsset.reload()
      else logoAsset.clear()
    },
    { immediate: true },
  )

  watch(
    () => [
      letterQuery.data.value?.id,
      letterQuery.data.value?.status,
      letterQuery.data.value?.useDigitalStamp,
      letterQuery.data.value?.letterheadSnapshot?.stampStorageKey,
      settingQuery.data.value?.stampStorageKey,
    ],
    () => {
      const letter = letterQuery.data.value
      if (!letter?.useDigitalStamp) {
        stampAsset.clear()
        return
      }
      const hasKey = isFrozenSnapshot.value
        ? Boolean(letter.letterheadSnapshot?.stampStorageKey)
        : Boolean(settingQuery.data.value?.stampStorageKey)
      if (hasKey) void stampAsset.reload()
      else stampAsset.clear()
    },
    { immediate: true },
  )

  watch(
    () => [
      letterQuery.data.value?.id,
      letterQuery.data.value?.status,
      letterQuery.data.value?.showBasmalah,
      letterQuery.data.value?.letterheadSnapshot?.basmalahStorageKey,
      settingQuery.data.value?.basmalahStorageKey,
    ],
    () => {
      const letter = letterQuery.data.value
      if (!letter?.showBasmalah) {
        basmalahAsset.clear()
        return
      }
      const hasKey = isFrozenSnapshot.value
        ? Boolean(letter.letterheadSnapshot?.basmalahStorageKey)
        : Boolean(settingQuery.data.value?.basmalahStorageKey)
      if (hasKey) void basmalahAsset.reload()
      else basmalahAsset.clear()
    },
    { immediate: true },
  )

  watch(
    () => [
      letterQuery.data.value?.id,
      letterQuery.data.value?.status,
      letterQuery.data.value?.useDigitalSignature,
      letterQuery.data.value?.signerSnapshot?.signatureStorageKey,
      liveSigner.value?.signatureStorageKey,
    ],
    () => {
      const letter = letterQuery.data.value
      if (!letter?.useDigitalSignature) {
        signatureAsset.clear()
        return
      }
      const hasKey = isFrozenSnapshot.value
        ? Boolean(letter.signerSnapshot?.signatureStorageKey)
        : Boolean(liveSigner.value?.signatureStorageKey)
      if (hasKey) void signatureAsset.reload()
      else signatureAsset.clear()
    },
    { immediate: true },
  )

  return {
    letter: letterQuery.data,
    isPending: letterQuery.isPending,
    isError: letterQuery.isError,
    refetch: letterQuery.refetch,
    setting: settingQuery.data,
    liveSigner,
    assetUrls: computed(() => ({
      logoUrl: logoAsset.objectUrl.value,
      stampUrl: stampAsset.objectUrl.value,
      basmalahUrl: basmalahAsset.objectUrl.value,
      signatureUrl: signatureAsset.objectUrl.value,
    })),
    downloadArchive: downloadLetterArchiveWithToast,
  }
}
