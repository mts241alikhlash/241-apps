import { computed, type Ref } from 'vue'
import { useMutation, useQueryClient } from '@tanstack/vue-query'
import { getIndonesianErrorMessage } from '@mts241alikhlash/web-shared/utils/error-handler'
import { toast } from 'vue-sonner'
import { homeroomKeys } from '@/features/assessment/homeroom/queryKeys'
import {
  cocurricularApi,
  type CocurricularActivity,
  type CocurricularDetail,
  type CocurricularLevel,
} from '../api/cocurricularApi'
import { cocurricularQueryKeys } from '../queryKeys'

export interface CocurricularActivityValues {
  dimension: string
  description: string
}

export function useCocurricularMutations(options: {
  classroomId: Ref<string>
  semesterId: Ref<string>
  openActivityId: Ref<string | null>
  draft: Ref<Record<string, CocurricularLevel | null>>
}) {
  const queryClient = useQueryClient()

  function setDetailCache(next: CocurricularDetail) {
    queryClient.setQueryData(
      cocurricularQueryKeys.detail(
        options.classroomId.value,
        options.semesterId.value,
      ),
      next,
    )
  }

  const saveScoresMutation = useMutation({
    mutationFn: async () => {
      const res = await cocurricularApi.saveScores(
        options.openActivityId.value!,
        Object.entries(options.draft.value).map(([enrollmentId, level]) => ({
          enrollmentId,
          level,
        })),
      )
      return res.data.data
    },
    onSuccess: (next) => {
      setDetailCache(next)
      options.draft.value = {}
      toast.success('Nilai kokurikuler disimpan.')
    },
    onError: (error: unknown) => {
      toast.error(
        getIndonesianErrorMessage(error, 'Gagal menyimpan nilai kokurikuler.'),
      )
    },
  })

  const saveActivityMutation = useMutation({
    mutationFn: async (params: {
      editing: CocurricularActivity | null
      values: CocurricularActivityValues
    }) => {
      const res = params.editing
        ? await cocurricularApi.updateActivity(params.editing.id, params.values)
        : await cocurricularApi.createActivity(
            options.classroomId.value,
            params.values,
            options.semesterId.value || undefined,
          )
      return res.data.data
    },
    onSuccess: (next) => setDetailCache(next),
    onError: (error: unknown) => {
      toast.error(getIndonesianErrorMessage(error, 'Gagal menyimpan kegiatan.'))
    },
  })

  const submitActivityMutation = useMutation({
    mutationFn: async (activity: CocurricularActivity) => {
      const res = await cocurricularApi.submitActivity(activity.id)
      return res.data.data
    },
    onSuccess: async (next, activity) => {
      setDetailCache(next)
      toast.success(`Nilai ${activity.dimension} berhasil dikirim.`)
      await queryClient.invalidateQueries({ queryKey: homeroomKeys.all })
    },
    onError: (error: unknown) => {
      toast.error(getIndonesianErrorMessage(error, 'Gagal mengirim nilai.'))
    },
  })

  const submitAllMutation = useMutation({
    mutationFn: async () => {
      const res = await cocurricularApi.submitClassroom(
        options.classroomId.value,
        options.semesterId.value || undefined,
      )
      return res.data.data
    },
    onSuccess: async (next) => {
      setDetailCache(next)
      toast.success('Semua nilai kokurikuler berhasil dikirim.')
      await queryClient.invalidateQueries({ queryKey: homeroomKeys.all })
    },
    onError: (error: unknown) => {
      toast.error(
        getIndonesianErrorMessage(error, 'Gagal mengirim nilai kokurikuler.'),
      )
    },
  })

  async function deleteActivity(activity: CocurricularActivity) {
    const res = await cocurricularApi.deleteActivity(activity.id)
    setDetailCache(res.data.data)
    toast.success('Kegiatan dihapus.')
  }

  return {
    saving: computed(
      () =>
        saveScoresMutation.isPending.value ||
        saveActivityMutation.isPending.value,
    ),
    submitting: computed(
      () =>
        submitActivityMutation.isPending.value ||
        submitAllMutation.isPending.value,
    ),
    saveScores: () =>
      options.openActivityId.value
        ? saveScoresMutation.mutateAsync()
        : undefined,
    saveActivity: (
      editing: CocurricularActivity | null,
      values: CocurricularActivityValues,
    ) => saveActivityMutation.mutateAsync({ editing, values }),
    submitActivity: (activity: CocurricularActivity) =>
      submitActivityMutation.mutate(activity),
    submitAll: () => submitAllMutation.mutate(),
    deleteActivity,
  }
}
