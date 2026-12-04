import { glob, readFile } from 'node:fs/promises'
import { join } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'

const SRC_ROOT = join(process.cwd(), 'src')
const ROLE_LITERAL_CHECK = /\broles(?:\.value)?\??\.includes\(\s*'([A-Z_]+)'/g
const ROLE_NAME_LITERAL =
  /'(TREASURER|FINANCE_STAFF|PRINCIPAL|SUPER_ADMIN|OPERATOR|STUDENT)'/g

function stripComments(text: string): string {
  return text.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/[^\n]*/g, '')
}

describe('no screen decides what to show from a role name', () => {
  let files: { path: string; text: string }[]

  beforeAll(async () => {
    const found: { path: string; text: string }[] = []
    for await (const entry of glob('**/*.{ts,vue}', { cwd: SRC_ROOT })) {
      if (entry.includes('__tests__') || entry.endsWith('.spec.ts')) continue
      found.push({
        path: entry.replace(/\\/g, '/'),
        text: stripComments(await readFile(join(SRC_ROOT, entry), 'utf8')),
      })
    }
    files = found
  }, 60_000)

  it('finds finance-web source files', () => {
    expect(files.length).toBeGreaterThan(0)
  })

  it('never compares a role to a literal', () => {
    const offenders = files
      .filter(
        (file) =>
          new RegExp(ROLE_LITERAL_CHECK.source, 'g').test(file.text) ||
          new RegExp(ROLE_NAME_LITERAL.source, 'g').test(file.text),
      )
      .map((file) => file.path)
      .sort()

    expect(offenders).toEqual([])
  })

  it('recognizes role branching vs permission checking', () => {
    const branching = `const isTreasurer = computed(() => roles.value.includes('TREASURER'))`
    const permission = `const canApprove = computed(() => can('finance-transactions.approve'))`

    expect(new RegExp(ROLE_LITERAL_CHECK.source).test(branching)).toBe(true)
    expect(new RegExp(ROLE_LITERAL_CHECK.source).test(permission)).toBe(false)
  })
})
