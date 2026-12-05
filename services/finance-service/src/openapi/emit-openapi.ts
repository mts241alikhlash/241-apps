process.env.DATABASE_URL =
  process.env.DATABASE_URL || 'postgresql://mock:mock@localhost:5432/mock'
process.env.SCHOOL_TIME_ZONE = process.env.SCHOOL_TIME_ZONE || 'Asia/Jakarta'
process.env.JWT_SECRET =
  process.env.JWT_SECRET || 'super-secret-jwt-secret-min-16-chars'
process.env.IDENTITY_SERVICE_URL =
  process.env.IDENTITY_SERVICE_URL || 'http://identity-service:3000'
process.env.ACADEMIC_SERVICE_URL =
  process.env.ACADEMIC_SERVICE_URL || 'http://academic-service:3200'
process.env.STUDENT_SERVICE_URL =
  process.env.STUDENT_SERVICE_URL || 'http://student-service:3900'
process.env.ADMISSION_SERVICE_URL =
  process.env.ADMISSION_SERVICE_URL || 'http://admission-service:3700'
process.env.HR_SERVICE_URL =
  process.env.HR_SERVICE_URL || 'http://hr-service:3800'
process.env.PROVISIONING_SERVICE_TOKEN =
  process.env.PROVISIONING_SERVICE_TOKEN ||
  'provisioning-token-min-16-chars-here'
process.env.S3_ENDPOINT = process.env.S3_ENDPOINT || 'http://localhost:9000'
process.env.S3_BUCKET = process.env.S3_BUCKET || '241-apps'
process.env.S3_ACCESS_KEY_ID = process.env.S3_ACCESS_KEY_ID || 'local'
process.env.S3_SECRET_ACCESS_KEY = process.env.S3_SECRET_ACCESS_KEY || 'local'

import { writeFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import { NestFactory } from '@nestjs/core'
import { SwaggerModule } from '@nestjs/swagger'
import { wrapResponseEnvelope } from '@mts241alikhlash/nest-core/openapi'
import { buildSwaggerConfig } from './swagger-config.js'

async function main(): Promise<void> {
  const { AppModule } = await import('../app.module.js')
  const app = await NestFactory.create(AppModule, {
    preview: true,
    logger: false,
  })

  const document = wrapResponseEnvelope(
    SwaggerModule.createDocument(app, buildSwaggerConfig()),
  )
  const target = resolve(process.cwd(), 'openapi.json')

  await writeFile(target, `${JSON.stringify(document, null, 2)}\n`, 'utf8')
  await app.close()

  const paths = Object.keys(document.paths ?? {}).length
  const schemas = Object.keys(document.components?.schemas ?? {}).length
  console.log(`openapi.json written: ${paths} paths, ${schemas} schemas`)
}

main().catch((error: unknown) => {
  console.error(error)
  process.exitCode = 1
})
