import { computed, type Ref } from 'vue'
import { useQuery, useQueryClient } from '@tanstack/vue-query'
import { getIndonesianErrorMessage } from '@mts241alikhlash/web-shared/utils/error-handler'
import { examScoreApi } from '../api/examScoreApi'
import type { ExamScore } from '../types'

export interface ScoreFilters extends Record<string, unknown> {
  semesterId: Ref<string>
}

interface ScorePage {
  data?: ExamScore[]
  total?: number
  meta?: { total?: number }
}

function selected<T extends string>(value: T, every: T): T | undefined {
  return value && value !== every ? value : undefined
}

export function useScoreList(filters: ScoreFilters) {
  const queryClient = useQueryClient()

  const query = useQuery({
    queryKey: ['exam-score', 'scores', filters.semesterId],
    queryFn: async () => {
      const semesterId = selected(filters.semesterId.value, '')
      const params = semesterId ? { semesterId } : {}
      const rows: ExamScore[] = []
      let page = 1
      for (;;) {
        const { data } = await examScoreApi.getScores({
          page,
          limit: 1000,
          ...params,
        })
        const body = data as unknown as ScorePage
        const pageRows = body.data ?? []
        rows.push(...pageRows)
        const total = body.total ?? body.meta?.total ?? rows.length
        page += 1
        if (pageRows.length === 0 || rows.length >= total || page > 10) {
          break
        }
      }
      return rows
    },
    placeholderData: (previous) => previous,
  })

  const scores = computed(() => query.data.value ?? [])
  const listError = computed(() =>
    query.error.value
      ? getIndonesianErrorMessage(
          query.error.value,
          'Gagal memuat nilai ujian.',
        )
      : null,
  )

  function refresh() {
    return queryClient.invalidateQueries({ queryKey: ['exam-score'] })
  }

  return {
    scores,
    listError,
    loading: query.isPending,
    refresh,
  }
}
