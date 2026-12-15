import { h } from 'vue'
import type { ColumnDef } from '@tanstack/vue-table'
import { MessageSquarePlus, Pencil } from '@lucide/vue'
import { Button } from '@mts241alikhlash/ui/button'
import { Input } from '@mts241alikhlash/ui/input'
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from '@mts241alikhlash/ui/tooltip'
import type { HomeroomStudentRow } from '../types'

export type HomeroomAttendanceField = 'sickDays' | 'excusedDays' | 'absentDays'

export function formatHomeroomGender(value: string | null | undefined): string {
  if (value === 'MALE') return 'L'
  if (value === 'FEMALE') return 'P'
  return '-'
}

export function homeroomIdentityColumns(
  nameHeader = 'Nama',
): ColumnDef<HomeroomStudentRow>[] {
  return [
    {
      id: 'no',
      header: 'No',
      size: 48,
      enableSorting: false,
      meta: { align: 'center', mobile: 'hide', fixed: true },
      cell: ({ row }) => String(row.original.no),
    },
    {
      id: 'studentName',
      header: nameHeader,
      meta: { align: 'left', strong: true, mobile: 'title' },
      cell: ({ row }) => row.original.studentName ?? '-',
    },
    {
      id: 'studentNis',
      header: 'NIS',
      size: 112,
      meta: { align: 'center', mobileLabel: 'NIS' },
      cell: ({ row }) => row.original.studentNis ?? '-',
    },
    {
      id: 'studentNisn',
      header: 'NISN',
      size: 128,
      meta: { align: 'center', mobileLabel: 'NISN' },
      cell: ({ row }) => row.original.studentNisn ?? '-',
    },
    {
      id: 'gender',
      header: 'L/P',
      size: 56,
      meta: { align: 'center', mobileLabel: 'L/P' },
      cell: ({ row }) => formatHomeroomGender(row.original.gender),
    },
  ]
}

export function createHomeroomAttendanceColumns(options: {
  canEdit: () => boolean
  readValue: (row: HomeroomStudentRow, field: HomeroomAttendanceField) => number
  onUpdate: (
    row: HomeroomStudentRow,
    field: HomeroomAttendanceField,
    raw: string | number,
  ) => void
}): ColumnDef<HomeroomStudentRow>[] {
  function numberCol(
    field: HomeroomAttendanceField,
    header: string,
  ): ColumnDef<HomeroomStudentRow> {
    return {
      id: field,
      header,
      size: 88,
      enableSorting: false,
      meta: { align: 'center', mobileLabel: header },
      cell: ({ row }) =>
        h(Input, {
          type: 'number',
          min: 0,
          disabled: !options.canEdit(),
          modelValue: options.readValue(row.original, field),
          'aria-label': `${header} ${row.original.studentName ?? ''}`,
          class:
            'mx-auto w-14 px-1.5 text-center [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none',
          'onUpdate:modelValue': (val: string | number) =>
            options.onUpdate(row.original, field, val),
        }),
    }
  }

  return [
    ...homeroomIdentityColumns(),
    numberCol('sickDays', 'Sakit'),
    numberCol('excusedDays', 'Izin'),
    numberCol('absentDays', 'Alpa'),
  ]
}

export function createHomeroomNotesColumns(options: {
  canEdit: () => boolean
  readNote: (row: HomeroomStudentRow) => string
  onOpenDialog: (row: HomeroomStudentRow) => void
}): ColumnDef<HomeroomStudentRow>[] {
  return [
    ...homeroomIdentityColumns(),
    {
      id: 'homeroomNote',
      header: 'Catatan',
      enableSorting: false,
      meta: { align: 'left', truncate: true, mobileLabel: 'Catatan' },
      cell: ({ row }) => {
        const item = row.original
        const text = options.readNote(item).trim()
        if (!options.canEdit()) {
          return h(
            'span',
            { class: 'block truncate text-control text-muted-foreground' },
            text || '-',
          )
        }
        if (!text) {
          return h(
            Button,
            {
              type: 'button',
              variant: 'ghost',
              size: 'sm',
              class: 'text-muted-foreground',
              onClick: () => options.onOpenDialog(item),
            },
            () => [h(MessageSquarePlus), 'Tambah'],
          )
        }
        return h('div', { class: 'flex w-full min-w-0 items-center gap-1.5' }, [
          h(Tooltip, { delayDuration: 200 }, () => [
            h(TooltipTrigger, { asChild: true }, () =>
              h(
                'span',
                { class: 'min-w-0 flex-1 truncate text-left text-control' },
                text,
              ),
            ),
            h(
              TooltipContent,
              { class: 'max-w-sm whitespace-pre-wrap break-words' },
              () => text,
            ),
          ]),
          h(
            Button,
            {
              type: 'button',
              variant: 'ghost',
              size: 'icon-xs',
              'aria-label': `Ubah catatan ${item.studentName ?? ''}`,
              onClick: () => options.onOpenDialog(item),
            },
            () => h(Pencil),
          ),
        ])
      },
    },
  ]
}
