import type { ColumnDef } from '@tanstack/vue-table'
import type { ExamScore } from '../types'

const rawText = (row: ExamScore) => `${row.rawScore} / ${row.maxScore}`
const scoreText = (row: ExamScore) =>
  new Intl.NumberFormat('id-ID', { maximumFractionDigits: 2 }).format(row.score)

const statusText = (row: ExamScore) =>
  row.absent ? 'Belum ada nilai' : 'Terkirim'

const genderText = (row: ExamScore) =>
  row.studentGender === 'MALE'
    ? 'L'
    : row.studentGender === 'FEMALE'
      ? 'P'
      : '-'

export interface ScoreColumnOptions {
  nisn?: (row: ExamScore) => string
}

export function buildScoreColumns(
  options: ScoreColumnOptions = {},
): ColumnDef<ExamScore>[] {
  return [
    {
      id: 'no',
      header: 'No',
      size: 56,
      enableSorting: false,
      meta: { align: 'center' },
      cell: ({ row }) => row.index + 1,
    },
    {
      id: 'name',
      header: 'Nama Siswa',
      accessorFn: (row) => row.studentName ?? '',
      meta: { align: 'left', strong: true, mobile: 'title' },
      cell: ({ row }) => row.original.studentName ?? '-',
    },
    {
      id: 'nis',
      header: 'NIS',
      accessorFn: (row) => row.studentNis ?? '',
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
      accessorFn: (row) => options.nisn?.(row) ?? '',
      meta: {
        align: 'center',
        mobileLabel: 'NISN',
        mobileValue: (row: ExamScore) => options.nisn?.(row) ?? '-',
      },
      cell: ({ row }) => options.nisn?.(row.original) ?? '-',
    },
    {
      id: 'gender',
      header: 'L/P',
      size: 56,
      accessorFn: genderText,
      meta: {
        align: 'center',
        mobileLabel: 'L/P',
        mobileValue: genderText,
      },
      cell: ({ row }) => genderText(row.original),
    },
    {
      id: 'raw',
      header: 'Poin',
      accessorFn: (row) => row.rawScore,
      meta: { align: 'center', mobileLabel: 'Poin', mobileValue: rawText },
      cell: ({ row }) => rawText(row.original),
    },
    {
      id: 'score',
      header: 'Nilai',
      accessorFn: (row) => row.score,
      meta: { align: 'center', mobileLabel: 'Nilai', mobileValue: scoreText },
      cell: ({ row }) => scoreText(row.original),
    },
    {
      id: 'status',
      header: 'Keterangan',
      accessorFn: statusText,
      meta: {
        align: 'center',
        mobileLabel: 'Keterangan',
        mobileValue: statusText,
      },
      cell: ({ row }) => statusText(row.original),
    },
  ]
}
