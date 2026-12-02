import { computed, ref, type Ref } from 'vue'
import { keepPreviousData, useQuery, useQueryClient } from '@tanstack/vue-query'
import { getIndonesianErrorMessage } from '@mts241alikhlash/web-shared/utils/error-handler'
import { PAGINATION } from '@mts241alikhlash/web-shared/constants/pagination'
import { warnIfTruncated } from '@mts241alikhlash/web-shared/utils/all-rows'

interface Page<T> {
  data?: T[]
  meta?: { total?: number }
}

export function usePagedList<T>(options: {
  scope: string[]
  filters: Record<string, unknown>
  page?: Ref<number>
  pageSize?: Ref<number>
  all?: boolean
  fetchPage: (page: number, limit: number) => Promise<Page<T>>
  errorMessage: string
}) {
  const queryClient = useQueryClient()
  const page = options.page ?? ref(1)
  const pageSize = options.pageSize ?? ref(PAGINATION.REFERENCE_LIMIT)

  const query = useQuery({
    queryKey: [...options.scope, options.filters, page, pageSize],
    queryFn: async () => {
      const result = await options.fetchPage(page.value, pageSize.value)
      if (options.all) {
        warnIfTruncated(result.meta?.total ?? 0, result.data?.length ?? 0)
      }
      return result
    },
    placeholderData: keepPreviousData,
  })

  const items = computed(() => query.data.value?.data ?? [])
  const totalItems = computed(() => query.data.value?.meta?.total ?? 0)
  const listError = computed(() =>
    query.error.value
      ? getIndonesianErrorMessage(query.error.value, options.errorMessage)
      : null,
  )

  function refresh() {
    return queryClient.invalidateQueries({ queryKey: options.scope })
  }

  return {
    items,
    totalItems,
    listError,
    loading: query.isPending,
    isFetching: query.isFetching,
    isPlaceholderData: query.isPlaceholderData,
    refresh,
  }
}
