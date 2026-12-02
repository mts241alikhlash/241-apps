import type { ColumnDef } from '@tanstack/vue-table'
import type { ExamScore } from '../types'

const rawText = (row: ExamScore) => `${row.rawScore} / ${row.maxScore}`
const scoreText = (row: ExamScore) =>
  new Intl.NumberFormat('id-ID', { maximumFractionDigits: 2 }).format(row.score)

export interface ScoreColumnOptions {
  gradeName?: (row: ExamScore) => string
  nisn?: (row: ExamScore) => string
}

export function buildScoreColumns(
  options: ScoreColumnOptions = {},
): ColumnDef<ExamScore>[] {
  return [
    {
      id: 'name',
      header: 'Nama',
      meta: { align: 'left', strong: true },
      cell: ({ row }) => row.original.studentName ?? '-',
    },
    {
      id: 'nis',
      header: 'NIS',
      meta: {
        align: 'center',
        mobileLabel: 'NIS',
        mobileValue: (row: ExamScore) => row.studentNis ?? '-',
      },
      cell: ({ row }) => row.original.studentNis ?? '-',
    },
    {
      id: 'nisn',
      header: 'NISN',
      meta: {
        align: 'center',
        mobileLabel: 'NISN',
        mobileValue: (row: ExamScore) => options.nisn?.(row) ?? '-',
      },
      cell: ({ row }) => options.nisn?.(row.original) ?? '-',
    },
    {
      id: 'grade',
      header: 'Tingkat',
      meta: {
        sortKind: 'grade',
        align: 'center',
        mobileLabel: 'Tingkat',
        mobileValue: (row: ExamScore) => options.gradeName?.(row) ?? '-',
      },
      cell: ({ row }) => options.gradeName?.(row.original) ?? '-',
    },
    {
      id: 'classroom',
      header: 'Kelas',
      meta: {
        sortKind: 'grade',
        align: 'center',
        mobileLabel: 'Kelas',
        mobileValue: (row: ExamScore) => row.classroomName ?? '-',
      },
      cell: ({ row }) => row.original.classroomName ?? '-',
    },
    {
      id: 'raw',
      header: 'Poin',
      meta: { align: 'center', mobileLabel: 'Poin', mobileValue: rawText },
      cell: ({ row }) => rawText(row.original),
    },
    {
      id: 'score',
      header: 'Nilai',
      meta: { align: 'center', mobileLabel: 'Nilai', mobileValue: scoreText },
      cell: ({ row }) => scoreText(row.original),
    },
  ]
}
