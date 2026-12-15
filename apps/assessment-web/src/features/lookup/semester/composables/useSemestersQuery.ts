import { computed, toValue, type MaybeRefOrGetter } from 'vue'
import { useQuery } from '@tanstack/vue-query'
import { useAuthSession } from '@mts241alikhlash/platform/auth'
import { PAGINATION } from '@mts241alikhlash/web-shared/constants/pagination'
import { semesterApi } from '../api/semesterApi'

export function useSemestersQuery(options?: {
  enabled?: MaybeRefOrGetter<boolean>
}) {
  const { hasPermission } = useAuthSession()
  const enabled = computed(
    () =>
      hasPermission('semesters.read') &&
      (options?.enabled === undefined
        ? true
        : Boolean(toValue(options.enabled))),
  )

  return useQuery({
    queryKey: ['lookup', 'semesters'] as const,
    queryFn: async () => {
      const res = await semesterApi.getSemesters({
        limit: PAGINATION.REFERENCE_LIMIT,
      })
      return res.data?.data ?? []
    },
    enabled,
    staleTime: 5 * 60_000,
  })
}
