import { nest } from '@mts241alikhlash/vitest-config'
import { defineConfig } from 'vitest/config'

const base = nest()

export default defineConfig({
  ...base,
  test: {
    ...base.test,
    env: {
      ...base.test?.env,
      IDENTITY_SERVICE_URL: 'http://localhost:3000',
      ACADEMIC_SERVICE_URL: 'http://localhost:3200',
      STUDENT_SERVICE_URL: 'http://localhost:3900',
      HR_SERVICE_URL: 'http://localhost:3800',
      PROVISIONING_SERVICE_TOKEN: 'e2e-test-provisioning-token',
      JWT_SECRET: 'e2e-test-jwt-secret-minimum-32-chars',
      S3_ENDPOINT: 'http://localhost:9000',
      S3_BUCKET: 'e2e',
      S3_ACCESS_KEY_ID: 'e2e',
      S3_SECRET_ACCESS_KEY: 'e2e-secret',
    },
    include: ['test/**/*.e2e-spec.ts'],
    fileParallelism: false,
    testTimeout: 30_000,
  },
})
