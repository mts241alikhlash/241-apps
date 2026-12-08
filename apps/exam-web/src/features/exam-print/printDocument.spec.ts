// @vitest-environment happy-dom
import { afterEach, describe, expect, it, vi } from 'vitest'
import {
  closePrintTab,
  openPrintTab,
  printDocument,
  printStack,
} from './printDocument'

function fakeTab() {
  let html = ''
  const tab = {
    closed: false,
    document: {
      open: vi.fn(() => {
        html = ''
      }),
      write: vi.fn((chunk: string) => {
        html += chunk
      }),
      close: vi.fn(),
      querySelectorAll: vi.fn(() => []),
      readyState: 'complete',
    },
    focus: vi.fn(),
    print: vi.fn(),
    close: vi.fn(() => {
      tab.closed = true
    }),
  }
  return { tab, html: () => html }
}

afterEach(() => {
  vi.restoreAllMocks()
  document.body.innerHTML = ''
  document.head.innerHTML = ''
})

describe('printDocument', () => {
  it('prints only the document in the tab opened at click time', async () => {
    const { tab, html } = fakeTab()
    vi.spyOn(window, 'open').mockReturnValue(tab as unknown as Window)
    const inPage = vi.fn()
    window.print = inPage
    document.head.innerHTML = '<style>.sheet{color:red}</style>'
    document.body.innerHTML =
      '<aside>menu</aside><div class="print-only"><div class="print-stack"><section class="sheet">Rekap</section></div></div>'

    openPrintTab()
    await printDocument(
      document.querySelector('.print-stack'),
      'printing-stack',
    )

    expect(html()).toContain('<style>.sheet{color:red}</style>')
    expect(html()).toContain('<body class="printing-stack">')
    expect(html()).toContain('<section class="sheet">Rekap</section>')
    expect(html()).not.toContain('menu')
    expect(tab.print).toHaveBeenCalledOnce()
    expect(inPage).not.toHaveBeenCalled()
  })

  it('falls back to printing the page when the tab was blocked', async () => {
    vi.spyOn(window, 'open').mockReturnValue(null)
    const inPage = vi.fn()
    window.print = inPage
    document.body.innerHTML = '<div class="print-stack"></div>'

    openPrintTab()
    await printDocument(
      document.querySelector('.print-stack'),
      'printing-stack',
    )

    expect(inPage).toHaveBeenCalledOnce()
    expect(document.body.classList.contains('printing-stack')).toBe(false)
  })

  it('keeps one waiting tab when a nested step opens it again', async () => {
    const { tab } = fakeTab()
    const open = vi
      .spyOn(window, 'open')
      .mockReturnValue(tab as unknown as Window)
    document.body.innerHTML = '<div class="print-stack"></div>'

    openPrintTab()
    openPrintTab()
    await printDocument(
      document.querySelector('.print-stack'),
      'printing-stack',
    )

    expect(open).toHaveBeenCalledOnce()
    expect(tab.close).not.toHaveBeenCalled()
    expect(tab.print).toHaveBeenCalledOnce()
  })

  it('prints the page and closes the waiting tab when the document is not in the page', async () => {
    const { tab } = fakeTab()
    vi.spyOn(window, 'open').mockReturnValue(tab as unknown as Window)
    const inPage = vi.fn()
    window.print = inPage

    openPrintTab()
    await printStack()

    expect(tab.close).toHaveBeenCalledOnce()
    expect(tab.print).not.toHaveBeenCalled()
    expect(inPage).toHaveBeenCalledOnce()
  })

  it('closes the waiting tab when there is nothing to print', () => {
    const { tab } = fakeTab()
    vi.spyOn(window, 'open').mockReturnValue(tab as unknown as Window)

    openPrintTab()
    closePrintTab()

    expect(tab.close).toHaveBeenCalledOnce()
  })
})
