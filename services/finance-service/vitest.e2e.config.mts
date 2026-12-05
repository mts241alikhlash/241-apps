import { nest } from '@mts241alikhlash/vitest-config'
import { defineConfig } from 'vitest/config'

const base = nest()

export default defineConfig({
  ...base,
  test: {
    ...base.test,
    env: {
      ...base.test?.env,
      STUDENT_SERVICE_URL: 'http://localhost:3900',
      ADMISSION_SERVICE_URL: 'http://localhost:3700',
      HR_SERVICE_URL: 'http://localhost:3800',
    },
    include: ['test/**/*.e2e-spec.ts'],
    fileParallelism: false,
  },
})
