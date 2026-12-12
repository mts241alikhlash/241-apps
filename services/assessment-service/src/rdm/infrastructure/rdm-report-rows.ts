import type { RdmRows } from '../domain/rdm-gateway.js'

type PhpMap<T> = Record<string, T> | unknown[]

export interface RdmStudent {
  siswa_id: string
  siswa_nis: string
  siswa_nisn?: string | null
}

export interface RdmStoredReport {
  rapor_nilai: string | number | null
  rapor_predikat: string | null
  rapor_deskripsi: string | null
  rapor_deskmin: string | null
}

export interface RdmGradesReply {
  komponen: { komponennilai_id: string; komponennilai_materi: string }[] | null
  datanilai: PhpMap<Record<string, string>> | null
  datapredikat: PhpMap<Record<string, string>> | null
  datapas: PhpMap<string> | null
  datarapor: PhpMap<RdmStoredReport> | null
  siswapilihan: { siswa_id: string }[] | null
}

export interface RdmWeights {
  summative: number
  final: number
}

const record = <T>(value: PhpMap<T> | null): Record<string, T> =>
  value && !Array.isArray(value) ? value : {}

const DESCRIPTION_PREFIX: Record<number, string> = {
  3: 'Menunjukkan penguasaan yang sangat baik dalam ',
  1: 'Menunjukkan penguasaan yang cukup baik dalam ',
}

export function computeRdmReportRows(
  students: RdmStudent[],
  reply: RdmGradesReply,
  weights: RdmWeights,
  elective: boolean,
): RdmRows {
  const scores = record(reply.datanilai)
  const predicates = record(reply.datapredikat)
  const sas = record(reply.datapas)
  const stored = record(reply.datarapor)
  const components = reply.komponen ?? []
  const chosen = new Set((reply.siswapilihan ?? []).map((s) => s.siswa_id))

  const rows = students
    .filter((student) => !elective || chosen.has(student.siswa_id))
    .map((student) => {
      const id = student.siswa_id
      const saved = stored[id]
      if (saved) {
        return {
          studentId: id,
          nis: student.siswa_nis,
          nisn: student.siswa_nisn ?? '',
          score: String(saved.rapor_nilai ?? ''),
          predicate: saved.rapor_predikat ?? '',
          description: saved.rapor_deskripsi ?? '',
          guidanceDescription: saved.rapor_deskmin ?? '',
        }
      }
      const finalScore = id in sas ? parseInt(sas[id], 10) : 0
      let best = 0
      let bestScore = 0
      let bestMaterial = ''
      let low = 100
      let lowMaterial = ''
      let daily = 0
      const own = scores[id]
      if (own) {
        let total = 0
        for (const component of components) {
          const key = component.komponennilai_id
          const has = key in own
          const componentScore = has ? parseInt(own[key], 10) : 0
          const predicate = has
            ? parseInt(predicates[id]?.[key] ?? '0', 10)
            : null
          if ((predicate ?? 0) >= best && componentScore > bestScore) {
            best = predicate ?? 0
            bestScore = componentScore
            bestMaterial = component.komponennilai_materi
          }
          if (predicate === 0 && componentScore < low) {
            low = componentScore
            lowMaterial = component.komponennilai_materi
          }
          total += componentScore
        }
        daily = components.length ? Math.round(total / components.length) : 0
      }
      const score =
        daily + finalScore > 0
          ? Math.round(
              (daily * weights.summative + finalScore * weights.final) /
                (weights.summative + weights.final),
            )
          : 0
      return {
        studentId: id,
        nis: student.siswa_nis,
        nisn: student.siswa_nisn ?? '',
        score: String(score),
        predicate: '',
        description:
          best > 0
            ? (DESCRIPTION_PREFIX[best] ??
                'Menunjukkan penguasaan yang baik dalam ') + bestMaterial
            : '',
        guidanceDescription:
          low !== 100 && lowMaterial !== ''
            ? `Perlu bimbingan dalam ${lowMaterial}`
            : '',
      }
    })
  return { rows, sent: Object.keys(stored).length > 0, weights }
}
