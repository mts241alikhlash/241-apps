import { envSchema } from './env.validation.js'

const base = {
  DATABASE_URL: 'postgresql://u:p@localhost:5432/correspondence',
  NODE_ENV: 'production',
  JWT_SECRET: 'a-strong-random-jwt-secret-of-32-chars-or-more-0123',
  SCHOOL_TIME_ZONE: 'Asia/Jakarta',
  FRONTEND_URL: 'https://surat.mts241alikhlash.sch.id',
  IDENTITY_SERVICE_URL: 'http://identity-service:3000',
  PROVISIONING_SERVICE_TOKEN: 'a-strong-provisioning-token-0123456789',
  S3_ENDPOINT: 'http://localhost:9000',
  S3_BUCKET: '241-apps',
  S3_ACCESS_KEY_ID: 'key',
  S3_SECRET_ACCESS_KEY: 'secret',
}

describe('envSchema', () => {
  it('accepts valid production config with optional lookup URLs omitted and defaults PORT to 4300', () => {
    const result = envSchema.safeParse(base)
    expect(result.success).toBe(true)
    if (result.success) {
      expect(result.data.PORT).toBe(4300)
      expect(result.data.PROFILE_LOOKUP_CACHE_TTL_MS).toBe(60000)
    }
  })

  it('accepts optional HR, STUDENT, and ACADEMIC URLs when valid and rejects invalid URLs', () => {
    const valid = envSchema.safeParse({
      ...base,
      HR_SERVICE_URL: 'http://hr-service:3800',
      STUDENT_SERVICE_URL: 'http://student-service:3900',
      ACADEMIC_SERVICE_URL: 'http://academic-service:3200',
    })
    expect(valid.success).toBe(true)

    expect(
      envSchema.safeParse({ ...base, HR_SERVICE_URL: 'not-a-url' }).success,
    ).toBe(false)
    expect(
      envSchema.safeParse({ ...base, STUDENT_SERVICE_URL: 'not-a-url' })
        .success,
    ).toBe(false)
    expect(
      envSchema.safeParse({ ...base, ACADEMIC_SERVICE_URL: 'not-a-url' })
        .success,
    ).toBe(false)
  })

  it('rejects missing SCHOOL_TIME_ZONE and production placeholder secrets', () => {
    const { SCHOOL_TIME_ZONE: _, ...withoutZone } = base
    expect(envSchema.safeParse(withoutZone).success).toBe(false)

    expect(
      envSchema.safeParse({
        ...base,
        PROVISIONING_SERVICE_TOKEN: 'change-me-a-64-char-random-string',
      }).success,
    ).toBe(false)

    expect(
      envSchema.safeParse({
        ...base,
        FRONTEND_URL: 'https://*.example.com',
      }).success,
    ).toBe(false)
  })
})
