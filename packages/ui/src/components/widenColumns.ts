import type { ColumnDef } from '@tanstack/vue-table'

export function widenColumns<Row extends object, Level extends Row>(
  columns: ColumnDef<Level>[],
): ColumnDef<Row>[] {
  return columns as unknown as ColumnDef<Row>[]
}
