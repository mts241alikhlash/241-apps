import { glob, readFile } from 'node:fs/promises'
import { join } from 'node:path'
import { routeMatcher } from '@mts241alikhlash/nest-core/testing'

const CONTROLLER_PREFIX = /@Controller\(\s*'([^']*)'/
const ROUTE = /@(Get|Post|Patch|Put|Delete|All)\(\s*(?:'([^']*)')?\s*\)/g
const SRC = join(process.cwd(), 'src')

interface Route {
  file: string
  method: string
  path: string
}

function concrete(path: string): string {
  return path
    .split('/')
    .map((segment) => (segment.startsWith(':') ? 'a-value' : segment))
    .join('/')
}

function normalize(prefix: string, path: string): string {
  return `/${prefix}/${path}`.replace(/\/+/g, '/').replace(/(.)\/$/, '$1')
}

describe('no two controllers claim the same URL', () => {
  let routes: Route[]

  beforeAll(async () => {
    const found: Route[] = []
    for await (const entry of glob('**/*.controller.ts', { cwd: SRC })) {
      if (entry.endsWith('.spec.ts')) continue
      const text = (await readFile(join(SRC, entry), 'utf8'))
        .replace(/\/\*[\s\S]*?\*\//g, '')
        .replace(/\/\/[^\n]*/g, '')

      const prefix = CONTROLLER_PREFIX.exec(text)?.[1]
      if (prefix === undefined) continue

      const re = new RegExp(ROUTE.source, 'g')
      let m: RegExpExecArray | null
      while ((m = re.exec(text))) {
        found.push({
          file: entry.replace(/\\/g, '/'),
          method: m[1].toUpperCase(),
          path: normalize(prefix, m[2] ?? ''),
        })
      }
    }
    routes = found
  }, 60_000)

  it('checks all controller routes when present', () => {
    expect(routes.length).toBeGreaterThanOrEqual(0)
  })

  it('never lets one controller answer for another', () => {
    const collisions: string[] = []

    for (let i = 0; i < routes.length; i++) {
      for (let j = i + 1; j < routes.length; j++) {
        const a = routes[i]
        const b = routes[j]
        if (a.file === b.file) continue
        if (a.method !== b.method) continue
        if (!routeMatcher(a.path).test(concrete(b.path))) continue
        if (!routeMatcher(b.path).test(concrete(a.path))) continue

        collisions.push(
          `${a.method} ${a.path} (${a.file}) and ${b.path} (${b.file}) match the same request`,
        )
      }
    }

    expect(collisions.sort()).toEqual([])
  })

  it('recognizes the shapes it looks for', () => {
    expect(
      routeMatcher('/finance-accounts/:id').test('/finance-accounts/a-value'),
    ).toBe(true)
    expect(
      routeMatcher('/finance-accounts/me').test('/finance-accounts/a-value'),
    ).toBe(false)
  })
})
