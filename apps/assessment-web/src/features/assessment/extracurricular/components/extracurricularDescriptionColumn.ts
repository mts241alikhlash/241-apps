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
import type { ExtracurricularScore } from '../api/extracurricularApi'

export function createExtracurricularDescriptionColumn(options: {
  canManage: () => boolean
  onUpdate: (enrollmentId: string, patch: Partial<ExtracurricularScore>) => void
  onEditDescription?: (row: ExtracurricularScore) => void
}): ColumnDef<ExtracurricularScore> {
  if (!options.onEditDescription) {
    return {
      id: 'description',
      header: 'Deskripsi',
      size: 480,
      minSize: 360,
      enableSorting: false,
      meta: { align: 'left', mobileLabel: 'Deskripsi' },
      cell: ({ row }) =>
        h(Input, {
          modelValue: row.original.description ?? '',
          maxlength: 500,
          class: 'min-w-80',
          disabled: !options.canManage(),
          'aria-label': `Deskripsi ${row.original.studentName ?? ''}`,
          'data-row-click-ignore': '',
          'onUpdate:modelValue': (v: string | number) =>
            options.onUpdate(row.original.enrollmentId, {
              description: String(v) || null,
            }),
        }),
    }
  }

  return {
    id: 'description',
    header: 'Deskripsi',
    enableSorting: false,
    meta: { align: 'left', truncate: true, mobileLabel: 'Deskripsi' },
    cell: ({ row }) => {
      const item = row.original
      const text = item.description?.trim() ?? ''
      if (!options.canManage()) {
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
            onClick: () => options.onEditDescription?.(item),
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
            'aria-label': `Ubah deskripsi ${item.studentName ?? ''}`,
            onClick: () => options.onEditDescription?.(item),
          },
          () => h(Pencil),
        ),
      ])
    },
  }
}
