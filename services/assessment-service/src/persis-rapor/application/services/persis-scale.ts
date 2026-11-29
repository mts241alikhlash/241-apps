import type { ScaleBand } from '../../domain/persis-rapor.types.js'

export function bandForScore(score: number, bands: ScaleBand[]): ScaleBand {
  const sorted = [...bands].sort((a, b) => b.minScore - a.minScore)
  return (
    sorted.find((band) => score >= band.minScore) ?? sorted[sorted.length - 1]
  )
}
