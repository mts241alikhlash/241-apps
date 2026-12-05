import path from 'node:path'
import { expect, it } from 'vitest'
import { build } from 'vite'

async function buildCss(): Promise<string> {
  const result = await build({
    logLevel: 'silent',
    build: {
      write: false,
      cssMinify: false,
      rolldownOptions: {
        input: path.resolve(import.meta.dirname, '../src/style.css'),
      },
    },
  })
  const outputs = Array.isArray(result) ? result : [result]
  return outputs
    .flatMap((output) => ('output' in output ? output.output : []))
    .filter(
      (asset) => asset.type === 'asset' && asset.fileName.endsWith('.css'),
    )
    .map((asset) => (asset.type === 'asset' ? String(asset.source) : ''))
    .join('\n')
}

it('generates shared sidebar width utilities for expanded and collapsed states', async () => {
  const css = await buildCss()
  expect(css).toContain('width: var(--sidebar-width)')
  expect(css).toContain('width: var(--sidebar-width-icon)')
}, 30_000)

it('includes @media print rules with @page, .no-print, and white background', async () => {
  const css = await buildCss()
  expect(css).toContain('@media print')
  expect(css).toContain('@page')
  expect(css).toContain('.no-print')
  expect(css).toMatch(/background:\s*#fff/i)
}, 30_000)
