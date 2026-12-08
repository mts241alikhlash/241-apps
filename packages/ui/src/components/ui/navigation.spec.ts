// @vitest-environment happy-dom
import { flushPromises, mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import { Calendar } from './calendar'
import { FieldDescription, FieldError } from './field'
import { PaginationEllipsis } from './pagination'
import { RangeCalendar } from './range-calendar'

const text = 'text-control'

describe('navigation and data components', () => {
  it('calendar day cells and heading follow the control tokens', async () => {
    const w = mount(Calendar, { attachTo: document.body })
    await flushPromises()
    const cell = w.get('[data-slot=calendar-cell-trigger]').classes()
    expect(cell).toContain('size-[var(--control-h-sm,1.5rem)]')
    expect(w.get('[data-slot=calendar-heading]').classes()).toContain(text)
    w.unmount()
  })

  it('range calendar header and day cells share flex-1 columns and full-width triggers', async () => {
    const w = mount(RangeCalendar, { attachTo: document.body })
    await flushPromises()
    expect(w.get('[data-slot=range-calendar-head-cell]').classes()).toContain(
      'flex-1',
    )
    expect(w.get('[data-slot=range-calendar-cell]').classes()).toContain(
      'flex-1',
    )
    const trigger = w.get('[data-slot=range-calendar-trigger]').classes()
    expect(trigger).toContain('h-[var(--control-h-sm,1.5rem)]')
    expect(trigger).toContain('w-full')
    w.unmount()
  })

  it('pagination ellipsis is as big as a md control', () => {
    const w = mount(PaginationEllipsis)
    expect(w.get('[data-slot=pagination-ellipsis]').classes()).toContain(
      'size-[var(--control-h-md,2rem)]',
    )
  })

  it('field helper text uses the control text token', () => {
    expect(mount(FieldError, { slots: { default: 'x' } }).classes()).toContain(
      text,
    )
    expect(mount(FieldDescription).classes()).toContain(text)
  })
})
