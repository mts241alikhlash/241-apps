import { computed } from 'vue'
import { useQuery } from '@tanstack/vue-query'
import { Trophy } from '@lucide/vue'
import { useAuthSession } from '@mts241alikhlash/platform/auth'
import type { MenuItem } from '@mts241alikhlash/web-shared/types/menu.types'
import { useSemestersQuery } from '@/features/lookup/semester'
import { extracurricularApi } from '../api/extracurricularApi'

export function useExtracurricularSidebarMenu() {
  const { hasPermission } = useAuthSession()
  const canReadScores = computed(() =>
    hasPermission('extracurricular-scores.read'),
  )
  const canReadSemesters = computed(() => hasPermission('semesters.read'))

  const semestersQuery = useSemestersQuery({
    enabled: canReadScores,
  })

  const activeSemesterId = computed<string>(() => {
    const list = semestersQuery.data.value ?? []
    const active = list.find((item) => item.isActive) ?? list[0]
    return active?.id ?? ''
  })

  const readyToLoad = computed(
    () =>
      canReadScores.value &&
      (!canReadSemesters.value || !semestersQuery.isPending.value),
  )

  const listQuery = useQuery({
    queryKey: computed(() => [
      'extracurricular',
      'sidebar-list',
      activeSemesterId.value,
    ]),
    queryFn: async () => {
      const res = await extracurricularApi.list(
        activeSemesterId.value || undefined,
        { mineOnly: true },
      )
      return res.data?.data ?? []
    },
    enabled: readyToLoad,
    staleTime: 2 * 60_000,
  })

  const extracurricularMenuItem = computed<MenuItem | null>(() => {
    const items = [...(listQuery.data.value ?? [])].sort((a, b) =>
      a.name.localeCompare(b.name, 'id', { numeric: true }),
    )
    if (items.length === 0) return null

    return {
      key: 'additional-extracurricular',
      title: 'Ekstrakurikuler',
      url: '#',
      icon: Trophy,
      items: items.map((item) => ({
        key: `extracurricular-${item.id}`,
        title: item.name,
        url: `/extracurricular/${item.id}`,
        requiredPermission: 'extracurricular-scores.read',
      })),
    }
  })

  return {
    extracurricularMenuItem,
    isLoading: listQuery.isPending,
  }
}
