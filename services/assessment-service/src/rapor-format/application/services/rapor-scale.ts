import type { ScaleBand } from '../../domain/rapor-format.types.js'

export function bandForScore(score: number, bands: ScaleBand[]): ScaleBand {
  const sorted = [...bands].sort((a, b) => b.minScore - a.minScore)
  return (
    sorted.find((band) => score >= band.minScore) ?? sorted[sorted.length - 1]
  )
}
