import { ApiProperty } from '@nestjs/swagger'
import type { RdmPushStatusRow } from '../../../../application/use-cases/list-rdm-push-status.use-case.js'
import { RDM_PUSH_STEPS } from './rdm-push-response.dto.js'

export class RdmLastPushDto {
  @ApiProperty({ enum: ['SUCCESS', 'FAILED', 'SKIPPED'] })
  status!: NonNullable<RdmPushStatusRow['lastPush']>['status']

  @ApiProperty({ type: String, nullable: true, enum: RDM_PUSH_STEPS })
  step!: NonNullable<RdmPushStatusRow['lastPush']>['step']

  @ApiProperty()
  message!: string

  @ApiProperty({ type: String, format: 'uuid', nullable: true })
  batchId!: string | null

  @ApiProperty({ format: 'date-time' })
  createdAt!: string
}

export class RdmPushStatusRowDto {
  @ApiProperty({ format: 'uuid' })
  teachingAssignmentId!: string

  @ApiProperty()
  className!: string

  @ApiProperty()
  subjectName!: string

  @ApiProperty({ type: String, nullable: true })
  teacherName!: string | null

  @ApiProperty()
  accountVerified!: boolean

  @ApiProperty({ description: 'Scores were sent to the homeroom teacher' })
  hasSnapshot!: boolean

  @ApiProperty({ type: RdmLastPushDto, nullable: true })
  lastPush!: RdmLastPushDto | null

  static fromDomain(row: RdmPushStatusRow): RdmPushStatusRowDto {
    return Object.assign(new RdmPushStatusRowDto(), {
      ...row,
      lastPush: row.lastPush
        ? Object.assign(new RdmLastPushDto(), {
            ...row.lastPush,
            createdAt: row.lastPush.createdAt.toISOString(),
          })
        : null,
    })
  }
}
