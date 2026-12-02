import { gradeText } from '@mts241alikhlash/web-shared/utils/grade'
import type { ColumnDef } from '@tanstack/vue-table'
import { h } from 'vue'
import { ActionCell } from '@mts241alikhlash/ui'
import type {
  TeachingAssignment,
  TeachingAssignmentColumnActions,
} from '../types'

export const createTeachingAssignmentColumns = (
  actions: TeachingAssignmentColumnActions,
): ColumnDef<TeachingAssignment>[] => [
  {
    id: 'employee',
    header: 'Guru',
    cell: ({ row }) =>
      row.original.employee?.user?.profile?.name ??
      row.original.employee?.nip ??
      '-',
  },
  {
    id: 'subject',
    header: 'Mata Pelajaran',
    cell: ({ row }) => row.original.subject?.name ?? '-',
  },
  {
    id: 'grade',
    header: 'Tingkat',
    meta: { sortKind: 'grade' },
    cell: ({ row }) => gradeText(row.original.classroom?.grade?.name),
  },
  {
    id: 'classroom',
    header: 'Kelas',
    meta: { sortKind: 'grade' },
    cell: ({ row }) => row.original.classroom?.name ?? '-',
  },
  {
    id: 'semester',
    header: 'Semester',
    cell: ({ row }) => {
      const sem = row.original.semester
      if (!sem) return '-'
      const type =
        sem.type?.name === 'ODD'
          ? 'Ganjil'
          : sem.type?.name === 'EVEN'
            ? 'Genap'
            : ''
      const year = sem.academicYear?.name ?? ''
      return `${type} ${year}`.trim()
    },
  },
  ...(actions.showActions !== false
    ? [
        {
          id: 'actions',
          header: 'Opsi',
          cell: ({ row }: { row: { original: TeachingAssignment } }) => {
            const item = row.original
            return h(ActionCell, {
              hideEdit: actions.canUpdate === false,
              hideDelete: actions.canDelete === false,
              deleteTitle: 'Hapus Penugasan?',
              deleteDescription:
                'Data penugasan mengajar ini akan dihapus secara permanen.',
              onEdit: () => {
                if (actions.onEdit) actions.onEdit(item)
              },
              onDelete: (callbacks: {
                closeAlert: () => void
                setLoading: (v: boolean) => void
              }) => {
                if (actions.onDelete) return actions.onDelete(item, callbacks)
              },
            })
          },
        },
      ]
    : []),
]
