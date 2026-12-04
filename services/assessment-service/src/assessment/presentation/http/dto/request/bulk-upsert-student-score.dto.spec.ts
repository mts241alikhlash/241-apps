import 'reflect-metadata'
import { plainToInstance } from 'class-transformer'
import { validateSync } from 'class-validator'
import { describe, expect, it } from 'vitest'
import { BulkStudentScoreRecordDto } from './bulk-upsert-student-score.dto.js'

const parse = (plain: object) => {
  const dto = plainToInstance(BulkStudentScoreRecordDto, plain)
  return { dto, errors: validateSync(dto) }
}

describe('BulkStudentScoreRecordDto', () => {
  const enrollmentId = '7d1f1d2e-6a3b-4c2e-9f61-2f1f3a0b5c11'

  it('keeps an emptied changed score as null, not zero', () => {
    const { dto, errors } = parse({ enrollmentId, adjustedScore: null })

    expect(errors).toEqual([])
    expect(dto.adjustedScore).toBeNull()
  })

  it('refuses a changed score below zero', () => {
    expect(parse({ enrollmentId, adjustedScore: -1 }).errors).not.toEqual([])
  })
})
