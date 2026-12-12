import { ApiProperty } from '@nestjs/swagger'
import type { RdmPushResult } from '../../../../application/use-cases/push-rdm.use-case.js'

export const RDM_PUSH_STEPS = [
  'login',
  'classes',
  'template',
  'import',
  'rows',
  'send',
  'cancel',
  'weights',
  'snapshot',
  'match',
  'compare',
]

export class RdmPushDifferenceDto {
  @ApiProperty()
  studentName!: string

  @ApiProperty({ type: Number, nullable: true })
  app!: number | null

  @ApiProperty()
  rdm!: number
}

export class RdmPushResponseDto {
  @ApiProperty({ enum: ['SUCCESS', 'FAILED', 'SKIPPED'] })
  status!: RdmPushResult['status']

  @ApiProperty({
    type: String,
    nullable: true,
    enum: RDM_PUSH_STEPS,
  })
  step!: RdmPushResult['step']

  @ApiProperty()
  message!: string

  @ApiProperty()
  written!: number

  @ApiProperty({
    description:
      'Live scores differ from the submitted snapshot that was pushed',
  })
  unsentChanges!: boolean

  @ApiProperty({ type: [RdmPushDifferenceDto] })
  differences!: RdmPushDifferenceDto[]

  static fromDomain(result: RdmPushResult): RdmPushResponseDto {
    return Object.assign(new RdmPushResponseDto(), {
      ...result,
      differences: result.differences.map((difference) =>
        Object.assign(new RdmPushDifferenceDto(), difference),
      ),
    })
  }
}
