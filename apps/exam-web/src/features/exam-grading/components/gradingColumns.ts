import { gradeOfClassroom } from '@/features/exam-shared/classroomName'
import { gradeText } from '@mts241alikhlash/web-shared/utils/grade'
import { h } from 'vue'
import type { ColumnDef } from '@tanstack/vue-table'
import { ActionCell } from '@mts241alikhlash/ui'
import { Badge } from '@mts241alikhlash/ui/badge'
import { Users } from '@lucide/vue'
import {
  examTypeLabel,
  sessionStatusLabel,
} from '@/features/exam-schedule/types'
import {
  formatDay,
  formatTime,
} from '@/features/exam-schedule/utils/formatWindow'
import type { GradingSchedule, GradingSessionRow } from '../types'
import { formatScore, publicationLabel } from '../types'

const typeText = (row: GradingSchedule) =>
  row.kind === 'MAKEUP'
    ? `${examTypeLabel(row.type)} · Susulan`
    : examTypeLabel(row.type)
const makeupText = (row: GradingSessionRow) => (row.makeup ? 'Susulan' : '-')
const classroomText = (row: GradingSchedule) => row.classroomName ?? '-'

export function buildGradingScheduleColumns(options: {
  subjectName?: (schedule: GradingSchedule) => string
  onOpen: (schedule: GradingSchedule) => void
  canParticipants?: boolean
  onParticipants?: (schedule: GradingSchedule) => void
}): ColumnDef<GradingSchedule>[] {
  return [
    {
      id: 'type',
      header: 'Jenis',
      meta: { align: 'center', mobileLabel: 'Jenis', mobileValue: typeText },
      cell: ({ row }) => typeText(row.original),
    },
    {
      id: 'title',
      header: 'Mata Pelajaran',
      meta: { align: 'left', strong: true, mobile: 'title' },
      cell: ({ row }) =>
        options.subjectName?.(row.original) ?? row.original.title,
    },
    {
      id: 'grade',
      header: 'Tingkat',
      meta: {
        sortKind: 'grade',
        align: 'center',
        mobileLabel: 'Tingkat',
        mobileValue: (row: GradingSchedule) =>
          gradeText(gradeOfClassroom(row.classroomName)),
      },
      cell: ({ row }) =>
        gradeText(gradeOfClassroom(row.original.classroomName)),
    },
    {
      id: 'classroom',
      header: 'Kelas',
      meta: {
        sortKind: 'grade',
        align: 'center',
        mobileLabel: 'Kelas',
        mobileValue: classroomText,
      },
      cell: ({ row }) => classroomText(row.original),
    },
    {
      id: 'date',
      header: 'Tanggal',
      meta: {
        align: 'center',
        mobileLabel: 'Tanggal',
        mobileValue: (row: GradingSchedule) => formatDay(row.startsAt),
        sortValue: (row: GradingSchedule) => row.startsAt,
      },
      cell: ({ row }) => formatDay(row.original.startsAt),
    },
    {
      id: 'start',
      header: 'Jam Mulai',
      meta: {
        align: 'center',
        mobileLabel: 'Jam Mulai',
        mobileValue: (row: GradingSchedule) => formatTime(row.startsAt),
        sortValue: (row: GradingSchedule) => row.startsAt,
      },
      cell: ({ row }) => formatTime(row.original.startsAt),
    },
    {
      id: 'end',
      header: 'Jam Selesai',
      meta: {
        align: 'center',
        mobileLabel: 'Jam Selesai',
        mobileValue: (row: GradingSchedule) => formatTime(row.endsAt),
        sortValue: (row: GradingSchedule) => row.endsAt,
      },
      cell: ({ row }) => formatTime(row.original.endsAt),
    },
    {
      id: 'sessions',
      header: 'Jumlah Siswa',
      meta: {
        align: 'center',
        mobileLabel: 'Jumlah Siswa',
        mobileValue: (row: GradingSchedule) => String(row.sessions),
      },
      cell: ({ row }) => String(row.original.sessions),
    },
    {
      id: 'awaiting',
      header: 'Perlu Dinilai',
      meta: {
        align: 'center',
        mobileLabel: 'Perlu Dinilai',
        mobileValue: (row: GradingSchedule) => String(row.awaitingGrading),
      },
      cell: ({ row }) =>
        h(
          Badge,
          {
            variant:
              row.original.awaitingGrading > 0 ? 'destructive' : 'outline',
          },
          () => String(row.original.awaitingGrading),
        ),
    },
    {
      id: 'graded',
      header: 'Selesai',
      meta: {
        align: 'center',
        mobileLabel: 'Selesai',
        mobileValue: (row: GradingSchedule) => String(row.graded),
      },
      cell: ({ row }) => String(row.original.graded),
    },
    {
      id: 'actions',
      header: 'Aksi',
      enableSorting: false,
      meta: { align: 'center' },
      cell: ({ row }) => {
        const items = []
        if (options.canParticipants && row.original.kind === 'MAKEUP') {
          items.push({
            label: 'Peserta',
            icon: Users,
            onClick: () => options.onParticipants?.(row.original),
          })
        }
        return h(ActionCell, {
          viewLabel: 'Buka',
          hideEdit: true,
          hideDelete: true,
          items,
          onView: () => options.onOpen(row.original),
        })
      },
    },
  ]
}

const statusText = (row: GradingSessionRow) =>
  row.status === null
    ? row.makeup
      ? 'Belum ikut susulan'
      : 'Belum mengerjakan'
    : sessionStatusLabel(row.status)
const studentText = (row: GradingSessionRow) =>
  row.studentName ?? 'Siswa tidak ditemukan'
const numberText = (row: GradingSessionRow) => row.participantNumber ?? '-'
const scoreText = (row: GradingSessionRow) =>
  row.sessionId === null
    ? '0'
    : row.rawScore === null || row.maxScore === null
      ? '-'
      : `${formatScore(row.rawScore)} / ${formatScore(row.maxScore)}`

export function buildGradingSessionColumns(options: {
  onOpen: (session: GradingSessionRow) => void
}): ColumnDef<GradingSessionRow>[] {
  return [
    {
      id: 'participantNumber',
      header: 'No. Peserta',
      meta: {
        align: 'center',
        strong: true,
        mobileLabel: 'No. Peserta',
        mobileValue: numberText,
      },
      cell: ({ row }) => numberText(row.original),
    },
    {
      id: 'student',
      header: 'Nama Siswa',
      meta: { align: 'left', strong: true, mobile: 'title' },
      cell: ({ row }) => studentText(row.original),
    },
    {
      id: 'makeup',
      header: 'Susulan',
      meta: {
        align: 'center',
        mobileLabel: 'Susulan',
        mobileValue: makeupText,
      },
      cell: ({ row }) => makeupText(row.original),
    },
    {
      id: 'score',
      header: 'Nilai',
      meta: { align: 'center', mobileLabel: 'Nilai', mobileValue: scoreText },
      cell: ({ row }) => scoreText(row.original),
    },
    {
      id: 'publication',
      header: 'Nilai ke penilaian',
      meta: {
        align: 'center',
        mobileLabel: 'Nilai ke penilaian',
        mobileValue: (row: GradingSessionRow) =>
          publicationLabel(row.publication),
      },
      cell: ({ row }) => publicationLabel(row.original.publication),
    },
    {
      id: 'status',
      header: 'Status',
      meta: {
        align: 'center',
        mobileLabel: 'Status',
        mobileValue: statusText,
      },
      cell: ({ row }) =>
        h(
          Badge,
          {
            variant: row.original.awaitingGrading
              ? 'destructive'
              : row.original.sessionId === null
                ? 'secondary'
                : 'outline',
          },
          () => statusText(row.original),
        ),
    },
    {
      id: 'actions',
      header: 'Aksi',
      enableSorting: false,
      meta: { align: 'center' },
      cell: ({ row }) =>
        row.original.sessionId === null
          ? '-'
          : h(ActionCell, {
              viewLabel: row.original.awaitingGrading ? 'Nilai' : 'Lihat',
              hideEdit: true,
              hideDelete: true,
              onView: () => options.onOpen(row.original),
            }),
    },
  ]
}
