import { envSchema } from './env.validation.js'

const base = {
  DATABASE_URL: 'postgresql://u:p@localhost:5432/finance',
  NODE_ENV: 'production',
  JWT_SECRET: 'a-strong-random-jwt-secret-of-32-chars-or-more-0123',
  SCHOOL_TIME_ZONE: 'Asia/Jakarta',
  FRONTEND_URL: 'https://finance.mts241alikhlash.sch.id',
  IDENTITY_SERVICE_URL: 'http://identity-service:3000',
  ACADEMIC_SERVICE_URL: 'http://academic-service:3200',
  STUDENT_SERVICE_URL: 'http://student-service:3900',
  ADMISSION_SERVICE_URL: 'http://admission-service:3700',
  HR_SERVICE_URL: 'http://hr-service:3800',
  PROVISIONING_SERVICE_TOKEN: 'a-strong-provisioning-token-0123456789',
  S3_ENDPOINT: 'http://localhost:9000',
  S3_BUCKET: '241-apps',
  S3_ACCESS_KEY_ID: 'key',
  S3_SECRET_ACCESS_KEY: 'secret',
}

describe('envSchema', () => {
  it('accepts a valid production configuration and defaults PORT to 4200', () => {
    const result = envSchema.safeParse(base)
    expect(result.success).toBe(true)
    if (result.success) {
      expect(result.data.PORT).toBe(4200)
    }
  })

  it('rejects missing SCHOOL_TIME_ZONE', () => {
    const { SCHOOL_TIME_ZONE: _, ...withoutZone } = base
    expect(envSchema.safeParse(withoutZone).success).toBe(false)
  })

  it('rejects missing or invalid STUDENT_SERVICE_URL, ADMISSION_SERVICE_URL and HR_SERVICE_URL', () => {
    const { STUDENT_SERVICE_URL: _s, ...withoutStudent } = base
    expect(envSchema.safeParse(withoutStudent).success).toBe(false)

    const { ADMISSION_SERVICE_URL: _a, ...withoutAdmission } = base
    expect(envSchema.safeParse(withoutAdmission).success).toBe(false)

    const { HR_SERVICE_URL: _h, ...withoutHr } = base
    expect(envSchema.safeParse(withoutHr).success).toBe(false)

    expect(
      envSchema.safeParse({ ...base, STUDENT_SERVICE_URL: 'not-a-url' })
        .success,
    ).toBe(false)
    expect(
      envSchema.safeParse({ ...base, ADMISSION_SERVICE_URL: 'not-a-url' })
        .success,
    ).toBe(false)
    expect(
      envSchema.safeParse({ ...base, HR_SERVICE_URL: 'not-a-url' }).success,
    ).toBe(false)
  })

  it('rejects placeholder secrets and wildcard origins in production', () => {
    const withPlaceholder = envSchema.safeParse({
      ...base,
      PROVISIONING_SERVICE_TOKEN: 'change-me-a-64-char-random-string',
    })
    expect(withPlaceholder.success).toBe(false)

    const withWildcard = envSchema.safeParse({
      ...base,
      FRONTEND_URL: 'https://*.example.com',
    })
    expect(withWildcard.success).toBe(false)
  })

  it('allows development defaults outside production', () => {
    const result = envSchema.safeParse({
      ...base,
      NODE_ENV: 'development',
      JWT_SECRET: 'change-me-in-production',
      PROVISIONING_SERVICE_TOKEN: 'change-me-a-64-char-random-string',
    })
    expect(result.success).toBe(true)
  })
})
