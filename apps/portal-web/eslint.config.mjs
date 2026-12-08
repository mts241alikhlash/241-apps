import { vue } from '@mts241alikhlash/eslint-config'

export default vue({
  tsconfigRootDir: import.meta.dirname,
  overrides: [
    {
      files: ['src/features/landing/api/landingApi.ts'],
      rules: { 'no-restricted-syntax': 'off' },
    },
  ],
})
