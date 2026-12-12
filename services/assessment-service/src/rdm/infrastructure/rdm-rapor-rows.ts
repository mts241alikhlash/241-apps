import type { RdmRows } from '../domain/rdm-gateway.js'

type PhpMap<T> = Record<string, T> | unknown[]

export interface RdmStudent {
  siswa_id: string
  siswa_nis: string
}

export interface RdmStoredRapor {
  rapor_nilai: string | number | null
  rapor_predikat: string | null
  rapor_deskripsi: string | null
  rapor_deskmin: string | null
}

export interface RdmSumatifParts {
  komponen: { komponennilai_id: string; komponennilai_materi: string }[] | null
  datanilai: PhpMap<Record<string, string>> | null
  datapredikat: PhpMap<Record<string, string>> | null
  datapas: PhpMap<string> | null
  datarapor: PhpMap<RdmStoredRapor> | null
  siswapilihan: { siswa_id: string }[] | null
}

export interface RdmWeights {
  harian: number
  paspat: number
}

const record = <T>(value: PhpMap<T> | null): Record<string, T> =>
  value && !Array.isArray(value) ? value : {}

const DESC_PREFIX: Record<number, string> = {
  3: 'Menunjukkan penguasaan yang sangat baik dalam ',
  1: 'Menunjukkan penguasaan yang cukup baik dalam ',
}

export function computeRdmRows(
  students: RdmStudent[],
  parts: RdmSumatifParts,
  weights: RdmWeights,
  elective: boolean,
): RdmRows {
  const scores = record(parts.datanilai)
  const predicates = record(parts.datapredikat)
  const sas = record(parts.datapas)
  const stored = record(parts.datarapor)
  const components = parts.komponen ?? []
  const chosen = new Set((parts.siswapilihan ?? []).map((s) => s.siswa_id))

  const rows = students
    .filter((student) => !elective || chosen.has(student.siswa_id))
    .map((student) => {
      const id = student.siswa_id
      const saved = stored[id]
      if (saved) {
        return {
          siswaId: id,
          nis: student.siswa_nis,
          rapor: String(saved.rapor_nilai ?? ''),
          predikat: saved.rapor_predikat ?? '',
          desc: saved.rapor_deskripsi ?? '',
          descMin: saved.rapor_deskmin ?? '',
        }
      }
      const pas = id in sas ? parseInt(sas[id], 10) : 0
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
          const score = has ? parseInt(own[key], 10) : 0
          const predicate = has
            ? parseInt(predicates[id]?.[key] ?? '0', 10)
            : null
          if ((predicate ?? 0) >= best && score > bestScore) {
            best = predicate ?? 0
            bestScore = score
            bestMaterial = component.komponennilai_materi
          }
          if (predicate === 0 && score < low) {
            low = score
            lowMaterial = component.komponennilai_materi
          }
          total += score
        }
        daily = components.length ? Math.round(total / components.length) : 0
      }
      const rapor =
        daily + pas > 0
          ? Math.round(
              (daily * weights.harian + pas * weights.paspat) /
                (weights.harian + weights.paspat),
            )
          : 0
      return {
        siswaId: id,
        nis: student.siswa_nis,
        rapor: String(rapor),
        predikat: '',
        desc:
          best > 0
            ? (DESC_PREFIX[best] ?? 'Menunjukkan penguasaan yang baik dalam ') +
              bestMaterial
            : '',
        descMin:
          low !== 100 && lowMaterial !== ''
            ? `Perlu bimbingan dalam ${lowMaterial}`
            : '',
      }
    })
  return { rows, sent: Object.keys(stored).length > 0 }
}
