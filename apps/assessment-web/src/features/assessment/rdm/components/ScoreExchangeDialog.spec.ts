// @vitest-environment happy-dom
import { afterEach, describe, expect, it, vi } from 'vitest'
import { defineComponent, h } from 'vue'
import { flushPromises, mount } from '@vue/test-utils'

const rdm = vi.hoisted(() => ({
  downloadWorkbook: vi.fn().mockResolvedValue(undefined),
}))
vi.mock('../services/rdmService', () => ({ rdmService: rdm }))

import ScoreExchangeDialog from './ScoreExchangeDialog.vue'

async function open() {
  const w = mount(ScoreExchangeDialog, {
    props: {
      open: false,
      teachingAssignmentId: 'ta-1',
      title: 'Matematika · 7A',
    },
    global: {
      stubs: {
        RdmImportPanel: defineComponent({
          props: { teachingAssignmentId: { type: String, required: true } },
          setup: (p) => () =>
            h('div', { 'data-panel': 'import' }, p.teachingAssignmentId),
        }),
      },
    },
    attachTo: document.body,
  })
  await w.setProps({ open: true })
  await flushPromises()
  return w
}

const tab = (label: string) =>
  [...document.querySelectorAll<HTMLElement>('[role="tab"]')].find(
    (t) => t.textContent?.trim() === label,
  )!

afterEach(() => {
  vi.clearAllMocks()
  document.body.innerHTML = ''
})

describe('ScoreExchangeDialog', () => {
  it('opens on import for the chosen class', async () => {
    await open()
    expect(document.body.textContent).toContain('Matematika · 7A')
    expect(tab('Impor').getAttribute('aria-selected')).toBe('true')
    expect(document.querySelector('[data-panel="import"]')?.textContent).toBe(
      'ta-1',
    )
  })

  it('downloads the system workbook from the export tab', async () => {
    await open()
    tab('Ekspor').dispatchEvent(new MouseEvent('mousedown', { bubbles: true }))
    await flushPromises()
    const download = [...document.querySelectorAll('button')].find((b) =>
      b.textContent?.includes('Ekspor Nilai ke .xlsx'),
    )!
    download.click()
    await flushPromises()
    expect(rdm.downloadWorkbook).toHaveBeenCalledWith('ta-1', 'sumatif')
  })
})
