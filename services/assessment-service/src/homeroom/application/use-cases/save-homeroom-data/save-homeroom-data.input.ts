import type { HomeroomRecordValues } from '../../../domain/homeroom-record.types.js'

export interface SaveHomeroomStudentInput extends HomeroomRecordValues {
  enrollmentId: string
}

export interface SaveHomeroomDataInput {
  semesterId?: string
  students: SaveHomeroomStudentInput[]
}
