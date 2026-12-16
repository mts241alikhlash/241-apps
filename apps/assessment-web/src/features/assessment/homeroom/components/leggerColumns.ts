import type { ColumnDef } from '@tanstack/vue-table'
import type { Legger } from '../api/homeroomApi'

export type LeggerStudent = Legger['students'][number]
export type LeggerRow = LeggerStudent & { no: number }

const decimal = (value: number | null | undefined) =>
  value === null || value === undefined
    ? '-'
    : new Intl.NumberFormat('id-ID', {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
      }).format(value)

const numberColumn = (
  id: string,
  header: string,
  read: (row: LeggerRow) => string | number,
): ColumnDef<LeggerRow> => ({
  id,
  header,
  meta: { align: 'center', mobileLabel: header, mobileValue: read },
  cell: ({ row }) => read(row.original),
})

export function buildLeggerColumns(
  subjects: Legger['subjects'],
): ColumnDef<LeggerRow>[] {
  return [
    {
      id: 'no',
      header: 'No',
      size: 48,
      meta: { align: 'center', mobile: 'hide' },
      cell: ({ row }) => row.original.no,
    },
    {
      id: 'name',
      header: 'Nama',
      size: 220,
      meta: { align: 'left', strong: true, mobile: 'title' },
      accessorFn: (row) => row.studentName ?? '',
      cell: ({ row }) => row.original.studentName ?? '-',
    },
    ...subjects.map((subject) =>
      numberColumn(`subject-${subject.subjectId}`, subject.name, (row) =>
        decimal(row.scores[subject.subjectId]),
      ),
    ),
    numberColumn('total', 'Jumlah', (row) => decimal(row.total)),
    numberColumn('average', 'Rata-rata', (row) => decimal(row.average)),
    numberColumn('rank', 'Peringkat', (row) => row.rank ?? '-'),
    numberColumn('sick', 'S', (row) => row.absence.sickDays),
    numberColumn('excused', 'I', (row) => row.absence.excusedDays),
    numberColumn('absent', 'A', (row) => row.absence.absentDays),
  ]
}
