import { describe, expect, it } from 'vitest'
import type { ColumnDef } from '@tanstack/vue-table'
import { widenColumns } from './widenColumns'

type Day = { id: string; date: string }
type Room = { id: string; name: string }

describe('widenColumns', () => {
  it('hands the same column definitions to a table of the row union', () => {
    const days: ColumnDef<Day>[] = [{ accessorKey: 'date' }]
    const columns: ColumnDef<Day | Room>[] = widenColumns(days)
    expect(columns).toBe(days)
  })
})
