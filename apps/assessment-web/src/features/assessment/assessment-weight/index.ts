export { assessmentWeightApi } from './api/assessmentWeightApi'
export { assessmentWeightRoutes } from './routes'
export { useAssessmentWeights } from './composables/useAssessmentWeights'
export { default as AssessmentWeightDialog } from './components/AssessmentWeightDialog.vue'
export type { AssessmentWeight, ReplaceAssessmentWeightsPayload } from './types'
export {
  ASSESSMENT_WEIGHT_TOTAL,
  DEFAULT_PART_WEIGHTS,
  SUMATIF_TYPES,
  SUMATIF_TYPE_LABELS,
  toPartWeights,
  toSumatifShares,
} from './types'
