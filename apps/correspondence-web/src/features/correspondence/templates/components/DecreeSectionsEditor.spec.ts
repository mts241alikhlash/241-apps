// @vitest-environment happy-dom
import { flushPromises, mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import type { DecreeSections } from '../services/templatesService'
import DecreeSectionsEditor from './DecreeSectionsEditor.vue'

function sampleDecree(): DecreeSections {
  return {
    headerTitle: 'SURAT KEPUTUSAN KEPALA MADRASAH',
    aboutTitle: 'PEMBENTUKAN PANITIA',
    considering: ['Poin menimbang A', 'Poin menimbang B'],
    recalling: ['UU Nomor 20 Tahun 2003'],
    noticing: [],
    decisions: [
      { ordinal: 'KESATU', content: 'Menetapkan panitia.' },
      { ordinal: 'KEDUA', content: 'Berlaku sejak ditetapkan.' },
    ],
    copies: ['Arsip'],
  }
}

describe('DecreeSectionsEditor', () => {
  it('supports adding, reordering, and removing decree items while keeping at least one decision', async () => {
    const wrapper = mount(DecreeSectionsEditor, {
      props: {
        modelValue: sampleDecree(),
        'onUpdate:modelValue': (value: DecreeSections) =>
          wrapper.setProps({ modelValue: value }),
      },
    })
    await flushPromises()

    await wrapper.get('[data-testid="decree-add-considering"]').trigger('click')
    await flushPromises()
    expect(wrapper.props('modelValue').considering).toHaveLength(3)

    await wrapper
      .get('[data-testid="decree-considering-move-up-1"]')
      .trigger('click')
    await flushPromises()
    expect(wrapper.props('modelValue').considering[0]).toBe('Poin menimbang B')
    expect(wrapper.props('modelValue').considering[1]).toBe('Poin menimbang A')

    await wrapper
      .get('[data-testid="decree-decisions-remove-1"]')
      .trigger('click')
    await flushPromises()
    expect(wrapper.props('modelValue').decisions).toHaveLength(1)

    const remainingDeleteBtn = wrapper.get(
      '[data-testid="decree-decisions-remove-0"]',
    )
    expect((remainingDeleteBtn.element as HTMLButtonElement).disabled).toBe(
      true,
    )

    await wrapper.get('[data-testid="decree-add-decision"]').trigger('click')
    await flushPromises()
    expect(wrapper.props('modelValue').decisions).toHaveLength(2)
    expect(wrapper.props('modelValue').decisions[1]?.ordinal).toBe('KEDUA')

    wrapper.unmount()
  })
})
