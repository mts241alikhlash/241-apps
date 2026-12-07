import { computed, ref } from 'vue'
import { useMutation, useQuery, useQueryClient } from '@tanstack/vue-query'
import { toast } from 'vue-sonner'
import { useAuthSession } from '@mts241alikhlash/platform/auth'
import { extractCorrespondenceError } from '@/shared/api/errorMessage'
import { useAuthenticatedAsset } from '@/shared/api/useAuthenticatedAsset'
import {
  type DispositionStatus,
  type ListMyDispositionsQuery,
  type MyDisposition,
  type UpdateMyDispositionPayload,
  myDispositionsService,
} from '../services/myDispositionsService'

export function hasMyDispositionAttachment(item: MyDisposition): boolean {
  return Boolean(
    item.incomingLetter.fileStorageKey || item.incomingLetter.fileOriginalName,
  )
}

export async function triggerMyDispositionFileDownload(
  id: string,
  fallbackName?: string | null,
): Promise<void> {
  const blob = await myDispositionsService.downloadIncomingFile(id)
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = fallbackName?.trim() || `lampiran-disposisi-${id}`
  document.body.appendChild(link)
  link.click()
  link.remove()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

export async function downloadMyDispositionFileWithToast(
  item: MyDisposition,
): Promise<void> {
  try {
    await triggerMyDispositionFileDownload(
      item.id,
      item.incomingLetter.fileOriginalName,
    )
  } catch (error: unknown) {
    toast.error(
      extractCorrespondenceError(error, 'Gagal mengunduh berkas scan surat.'),
    )
  }
}

export function useMyDispositions() {
  const { hasPermission } = useAuthSession()
  const queryClient = useQueryClient()

  const page = ref(1)
  const pageSize = ref(10)
  const statusFilter = ref<'ALL' | DispositionStatus>('ALL')
  const search = ref('')
  const previewTarget = ref<MyDisposition | null>(null)

  const canUpdateOwn = computed(() =>
    hasPermission('correspondence-dispositions.update-own'),
  )

  const listQueryParams = computed<ListMyDispositionsQuery>(() => ({
    page: page.value,
    limit: pageSize.value,
    status: statusFilter.value === 'ALL' ? undefined : statusFilter.value,
    search: search.value.trim() || undefined,
  }))

  const dispositionsQuery = useQuery({
    queryKey: computed(() => [
      'correspondence',
      'my-dispositions',
      listQueryParams.value,
    ]),
    queryFn: () => myDispositionsService.list(listQueryParams.value),
  })

  const scanAsset = useAuthenticatedAsset(
    () => {
      const target = previewTarget.value
      if (!target || !hasMyDispositionAttachment(target)) {
        return Promise.resolve(null)
      }
      return myDispositionsService.downloadIncomingFile(target.id)
    },
    { immediate: false },
  )

  function openScanPreview(item: MyDisposition): void {
    previewTarget.value = item
    if (hasMyDispositionAttachment(item)) {
      void scanAsset.reload()
      return
    }
    scanAsset.clear()
  }

  function closeScanPreview(): void {
    previewTarget.value = null
    scanAsset.clear()
  }

  function setPage(nextPage: number): void {
    page.value = nextPage
  }

  function setPageSize(nextSize: number): void {
    pageSize.value = nextSize
    page.value = 1
  }

  function setStatusFilter(nextStatus: 'ALL' | DispositionStatus): void {
    statusFilter.value = nextStatus
    page.value = 1
  }

  function setSearch(nextSearch: string): void {
    search.value = nextSearch
    page.value = 1
  }

  function resetFilters(): void {
    statusFilter.value = 'ALL'
    search.value = ''
    page.value = 1
  }

  const updateStatusMutation = useMutation({
    mutationFn: (input: { id: string; payload: UpdateMyDispositionPayload }) =>
      myDispositionsService.update(input.id, input.payload),
    onSuccess: (updated) => {
      if (previewTarget.value?.id === updated.id) {
        previewTarget.value = updated
      }
      void queryClient.invalidateQueries({
        queryKey: ['correspondence', 'my-dispositions'],
      })
      void queryClient.invalidateQueries({
        queryKey: ['correspondence', 'dashboard'],
      })
      toast.success('Status disposisi berhasil diperbarui.')
    },
  })

  return {
    canUpdateOwn,
    page,
    pageSize,
    statusFilter,
    search,
    setPage,
    setPageSize,
    setStatusFilter,
    setSearch,
    resetFilters,
    dispositions: computed(() => dispositionsQuery.data.value?.data ?? []),
    meta: computed(
      () =>
        dispositionsQuery.data.value?.meta ?? {
          total: 0,
          page: 1,
          limit: pageSize.value,
          totalPages: 1,
        },
    ),
    isLoading: dispositionsQuery.isPending,
    isError: dispositionsQuery.isError,
    refetch: dispositionsQuery.refetch,
    scanUrl: scanAsset.objectUrl,
    scanLoading: scanAsset.loading,
    scanError: scanAsset.error,
    reloadScan: scanAsset.reload,
    openScanPreview,
    closeScanPreview,
    downloadIncomingFile: downloadMyDispositionFileWithToast,
    updateStatusMutation,
  }
}
