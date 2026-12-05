import { globSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { UPLOAD_LIMITS } from '@mts241alikhlash/nest-core/upload'

describe('UPLOAD_LIMITS', () => {
  it('caps proof uploads at 5 MB and 1 file', () => {
    expect(UPLOAD_LIMITS).toEqual({ fileSize: 5 * 1024 * 1024, files: 1 })
  })

  it('is applied by every file interceptor in this service', () => {
    const unlimited = globSync('**/*.ts', { cwd: __dirname })
      .filter((file) => !file.endsWith('.spec.ts'))
      .flatMap((file) => {
        const source = readFileSync(join(__dirname, file), 'utf8')
        return [...source.matchAll(/FileInterceptor\(([^)]*)\)/g)]
          .filter((call) => !call[1].includes('limits: UPLOAD_LIMITS'))
          .map(() => file)
      })

    expect(unlimited).toEqual([])
  })
})
