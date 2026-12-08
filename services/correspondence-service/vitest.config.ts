import { nest } from '@mts241alikhlash/vitest-config'
import { defineConfig, mergeConfig } from 'vitest/config'

export default mergeConfig(
  nest(),
  defineConfig({
    test: {
      include: ['prisma/**/*.spec.ts'],
      testTimeout: 15_000,
    },
  }),
)
