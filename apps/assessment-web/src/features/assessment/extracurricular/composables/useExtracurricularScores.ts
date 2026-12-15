import { computed, ref, watch, type Ref } from 'vue'
import { useMutation, useQuery, useQueryClient } from '@tanstack/vue-query'
import { useRoleGuard } from '@mts241alikhlash/platform/auth'
import { PAGINATION } from '@mts241alikhlash/web-shared/constants/pagination'
import { getIndonesianErrorMessage } from '@mts241alikhlash/web-shared/utils/error-handler'
import { toast } from 'vue-sonner'
import { semesterApi } from '@/features/lookup/semester'
import {
  extracurricularApi,
  type ExtracurricularScore,
} from '../api/extracurricularApi'
import { extracurricularQueryKeys } from '../queryKeys'

export function useExtracurricularScores(lockedId?: Ref<string>) {
  const { can } = useRoleGuard()
  const queryClient = useQueryClient()

  const canSemesters = computed(() => can('semesters.read'))
  const canManageMembersPermission = computed(() =>
    can('extracurriculars.manage', 'extracurricular-members.manage'),
  )

  const semesterId = ref('')
  const selectedId = ref(lockedId?.value ?? '')
  const members = ref<ExtracurricularScore[]>([])
  const dirty = ref(false)

  if (lockedId) {
    watch(
      lockedId,
      (next) => {
        selectedId.value = next
      },
      { immediate: true },
    )
  }

  const semestersQuery = useQuery({
    queryKey: extracurricularQueryKeys.semesters,
    queryFn: async () => {
      const res = await semesterApi.getSemesters({
        limit: PAGINATION.REFERENCE_LIMIT,
      })
      return res.data?.data ?? []
    },
    enabled: canSemesters,
  })
  const semesters = computed(() => semestersQuery.data.value ?? [])

  watch(
    semesters,
    (list) => {
      if (list.length === 0 || semesterId.value) return
      const active = list.find((s) => s.isActive) ?? list[0]
      if (active) semesterId.value = active.id
    },
    { immediate: true },
  )

  const semesterReady = computed(
    () => !canSemesters.value || semesterId.value.length > 0,
  )

  const listQuery = useQuery({
    queryKey: computed(() => extracurricularQueryKeys.list(semesterId.value)),
    queryFn: async () => {
      const res = await extracurricularApi.list(semesterId.value || undefined)
      return res.data?.data ?? []
    },
    enabled: semesterReady,
  })
  const items = computed(() => listQuery.data.value ?? [])

  watch(
    items,
    (list) => {
      if (lockedId) return
      if (!list.some((item) => item.id === selectedId.value)) {
        selectedId.value = list.length === 1 && list[0] ? list[0].id : ''
      }
    },
    { immediate: true },
  )

  const scoresQuery = useQuery({
    queryKey: computed(() =>
      extracurricularQueryKeys.scores(selectedId.value, semesterId.value),
    ),
    queryFn: async () => {
      const res = await extracurricularApi.scores(
        selectedId.value,
        semesterId.value || undefined,
      )
      return res.data?.data ?? []
    },
    enabled: computed(() => selectedId.value.length > 0 && semesterReady.value),
  })

  watch([semesterId, selectedId], () => {
    dirty.value = false
    if (!selectedId.value || !semesterReady.value) members.value = []
  })

  watch(
    () => scoresQuery.data.value,
    (list) => {
      members.value = (list ?? []).map((item) => ({ ...item }))
      dirty.value = false
    },
    { immediate: true },
  )

  const selected = computed(
    () => items.value.find((item) => item.id === selectedId.value) ?? null,
  )
  const canManage = computed(() => selected.value?.canManage ?? false)
  const canManageMembers = computed(
    () =>
      Boolean(selected.value) &&
      canManage.value &&
      canManageMembersPermission.value,
  )
  const gradedCount = computed(
    () =>
      members.value.filter((m) => m.grade !== null && m.grade !== undefined)
        .length,
  )

  function updateRow(
    enrollmentId: string,
    patch: Partial<ExtracurricularScore>,
  ) {
    members.value = members.value.map((row) =>
      row.enrollmentId === enrollmentId ? { ...row, ...patch } : row,
    )
    dirty.value = true
  }

  const saveMutation = useMutation({
    mutationFn: async () => {
      const res = await extracurricularApi.save(
        selectedId.value,
        members.value.map((m) => ({
          enrollmentId: m.enrollmentId,
          grade: m.grade ?? null,
          description: m.description ?? null,
        })),
        semesterId.value || undefined,
      )
      return res.data.data
    },
    onSuccess: async (updated) => {
      members.value = updated.map((item) => ({ ...item }))
      dirty.value = false
      queryClient.setQueryData(
        extracurricularQueryKeys.scores(selectedId.value, semesterId.value),
        updated,
      )
      toast.success('Nilai ekstrakurikuler disimpan ke rapor.')
      await queryClient.invalidateQueries({
        queryKey: extracurricularQueryKeys.list(semesterId.value),
      })
    },
    onError: (error: unknown) => {
      toast.error(
        getIndonesianErrorMessage(
          error,
          'Gagal menyimpan nilai ekstrakurikuler.',
        ),
      )
    },
  })

  async function refreshAfterMembersSaved() {
    await Promise.all([
      queryClient.invalidateQueries({
        queryKey: extracurricularQueryKeys.list(semesterId.value),
      }),
      queryClient.invalidateQueries({
        queryKey: extracurricularQueryKeys.scores(
          selectedId.value,
          semesterId.value,
        ),
      }),
    ])
  }

  return {
    semesters,
    semesterId,
    selectedId,
    items,
    selected,
    members,
    dirty,
    canManage,
    canManageMembers,
    gradedCount,
    loading: computed(
      () =>
        (semesterReady.value && listQuery.isFetching.value) ||
        (selectedId.value.length > 0 && scoresQuery.isFetching.value),
    ),
    saving: saveMutation.isPending,
    updateRow,
    save: () => saveMutation.mutateAsync(),
    refreshAfterMembersSaved,
  }
}
