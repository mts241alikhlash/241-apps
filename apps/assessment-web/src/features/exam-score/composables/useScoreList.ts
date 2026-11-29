import type { Ref } from 'vue'
import { usePagedList } from './usePagedList'
import { examScoreApi } from '../api/examScoreApi'

export interface ScoreFilters extends Record<string, unknown> {
  semesterId: Ref<string>
  gradeId: Ref<string>
  classroomId: Ref<string>
  subjectId: Ref<string>
}

export function useScoreList(
  page: Ref<number>,
  pageSize: Ref<number>,
  filters: ScoreFilters,
) {
  const list = usePagedList({
    page,
    pageSize,
    scope: ['exam-score', 'scores'],
    filters,
    fetchPage: async (current, limit) =>
      (
        await examScoreApi.getScores({
          page: current,
          limit,
          ...(filters.semesterId.value
            ? { semesterId: filters.semesterId.value }
            : {}),
          ...(filters.gradeId.value ? { gradeId: filters.gradeId.value } : {}),
          ...(filters.classroomId.value
            ? { classroomId: filters.classroomId.value }
            : {}),
          ...(filters.subjectId.value
            ? { subjectId: filters.subjectId.value }
            : {}),
        })
      ).data,
    errorMessage: 'Gagal memuat nilai ujian.',
  })
  return { ...list, scores: list.items }
}
