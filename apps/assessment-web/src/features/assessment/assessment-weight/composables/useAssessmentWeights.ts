import { computed, ref } from 'vue'
import { toast } from 'vue-sonner'
import { assessmentWeightApi } from '../api/assessmentWeightApi'
import {
  ASSESSMENT_WEIGHT_TOTAL,
  WEIGHT_PARTS,
  emptyPartWeights,
  toPartWeights,
  toWeightRows,
  type PartWeights,
} from '../types'
import { notifyError } from '@mts241alikhlash/web-shared/utils/notify-error'

export function useAssessmentWeights() {
  const weights = ref<PartWeights>(emptyPartWeights())
  const loading = ref(false)
  const isSaving = ref(false)

  const total = computed(() =>
    WEIGHT_PARTS.reduce((sum, part) => sum + weights.value[part], 0),
  )

  const isBalanced = computed(
    () => Math.round(total.value * 100) / 100 === ASSESSMENT_WEIGHT_TOTAL,
  )

  const remaining = computed(
    () => Math.round((ASSESSMENT_WEIGHT_TOTAL - total.value) * 100) / 100,
  )

  async function fetch(teachingAssignmentId: string) {
    loading.value = true
    try {
      const res = await assessmentWeightApi.getWeights(teachingAssignmentId)
      weights.value = toPartWeights(res.data?.data ?? [])
    } catch (error: unknown) {
      notifyError(error, 'Gagal memuat bobot penilaian.')
      weights.value = emptyPartWeights()
    } finally {
      loading.value = false
    }
  }

  async function save(teachingAssignmentId: string): Promise<boolean> {
    if (!isBalanced.value) return false

    isSaving.value = true
    try {
      await assessmentWeightApi.replaceWeights({
        teachingAssignmentId,
        weights: toWeightRows(weights.value),
      })
      toast.success('Bobot penilaian disimpan.')
      return true
    } catch (error: unknown) {
      notifyError(error, 'Gagal menyimpan bobot penilaian.')
      return false
    } finally {
      isSaving.value = false
    }
  }

  function applyDefault() {
    weights.value = { SUMATIF: 50, FINAL: 50 }
  }

  return {
    weights,
    loading,
    isSaving,
    total,
    isBalanced,
    remaining,
    fetch,
    save,
    applyDefault,
  }
}
