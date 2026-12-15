import { computed, ref } from 'vue'
import { toast } from 'vue-sonner'
import { assessmentWeightApi } from '../api/assessmentWeightApi'
import {
  ASSESSMENT_WEIGHT_TOTAL,
  DEFAULT_PART_WEIGHTS,
  WEIGHT_PARTS,
  emptyPartWeights,
  emptySumatifShares,
  sharesTotal,
  toPartWeights,
  toSumatifShares,
  toWeightRows,
  type PartWeights,
  type SumatifShares,
} from '../types'
import { notifyError } from '@mts241alikhlash/web-shared/utils/notify-error'

export function useAssessmentWeights() {
  const weights = ref<PartWeights>(emptyPartWeights())
  const shares = ref<SumatifShares>(emptySumatifShares())
  const loading = ref(false)
  const isSaving = ref(false)

  const total = computed(() =>
    WEIGHT_PARTS.reduce((sum, part) => sum + weights.value[part], 0),
  )

  const isBalanced = computed(
    () => Math.round(total.value * 100) / 100 === ASSESSMENT_WEIGHT_TOTAL,
  )

  const sharesTotalValue = computed(() => sharesTotal(shares.value))

  const sharesValid = computed(
    () =>
      sharesTotalValue.value === 0 ||
      sharesTotalValue.value === ASSESSMENT_WEIGHT_TOTAL,
  )

  const remaining = computed(
    () => Math.round((ASSESSMENT_WEIGHT_TOTAL - total.value) * 100) / 100,
  )

  async function fetch(teachingAssignmentId: string) {
    loading.value = true
    try {
      const res = await assessmentWeightApi.getWeights(teachingAssignmentId)
      const rows = res.data?.data ?? []
      weights.value = toPartWeights(rows)
      shares.value = toSumatifShares(rows)
    } catch (error: unknown) {
      notifyError(error, 'Gagal memuat bobot penilaian.')
      weights.value = emptyPartWeights()
      shares.value = emptySumatifShares()
    } finally {
      loading.value = false
    }
  }

  async function save(teachingAssignmentId: string): Promise<boolean> {
    if (!isBalanced.value || !sharesValid.value) return false

    isSaving.value = true
    try {
      await assessmentWeightApi.replaceWeights({
        teachingAssignmentId,
        weights: toWeightRows(weights.value, shares.value),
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
    weights.value = { ...DEFAULT_PART_WEIGHTS }
    shares.value = emptySumatifShares()
  }

  return {
    weights,
    shares,
    sharesTotal: sharesTotalValue,
    sharesValid,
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
