import { Injectable } from '@nestjs/common'
import { ServiceClient } from '@mts241alikhlash/nest-core/service-client'
import {
  isOptionalString,
  isRecord,
  nullableStr,
} from '../shared/payload-guards.js'
import {
  IStudentDirectoryPort,
  type StudentDirectoryItem,
} from './student-directory.port.js'

const URL_KEY = 'STUDENT_SERVICE_URL'

@Injectable()
export class HttpStudentDirectoryAdapter extends IStudentDirectoryPort {
  constructor(private readonly client: ServiceClient) {
    super()
  }

  async listActiveStudents(): Promise<StudentDirectoryItem[]> {
    const data = await this.client.getData(
      URL_KEY,
      '/students/directory?status=ACTIVE',
    )
    if (!Array.isArray(data)) return this.client.malformed(URL_KEY)

    return (data as unknown[]).map((row) => {
      if (
        !isRecord(row) ||
        typeof row.id !== 'string' ||
        typeof row.userId !== 'string' ||
        typeof row.nis !== 'string' ||
        typeof row.nisn !== 'string' ||
        !isOptionalString(row.activeClassroomId)
      ) {
        return this.client.malformed(URL_KEY)
      }
      return {
        id: row.id,
        userId: row.userId,
        nis: row.nis,
        nisn: row.nisn,
        activeClassroomId: nullableStr(row.activeClassroomId),
      }
    })
  }
}
