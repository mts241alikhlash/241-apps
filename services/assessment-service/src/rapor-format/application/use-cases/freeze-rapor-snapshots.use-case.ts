import { Injectable } from '@nestjs/common'
import { Prisma } from '../../../generated/prisma/client.js'
import { PrismaService } from '../../../core/database/prisma.service.js'
import { BuildRaporDataUseCase } from './build-rapor-data.use-case.js'

@Injectable()
export class FreezeRaporSnapshotsUseCase {
  constructor(
    private readonly prisma: PrismaService,
    private readonly build: BuildRaporDataUseCase,
  ) {}

  async execute(
    classroomId: string,
    semesterId: string,
    enrollmentIds: string[],
  ): Promise<void> {
    if (enrollmentIds.length === 0) return
    const data = await this.build.buildLive(
      classroomId,
      semesterId,
      undefined,
      'rekap',
    )
    const wanted = new Set(enrollmentIds)
    for (const student of data.students) {
      if (!wanted.has(student.enrollmentId)) continue
      const { biodata: _biodata, ...snapshot } = student
      await this.prisma.reportCard.update({
        where: { enrollmentId: student.enrollmentId },
        data: {
          raporSnapshot: JSON.parse(
            JSON.stringify(snapshot),
          ) as Prisma.InputJsonValue,
        },
      })
    }
  }

  async clear(enrollmentId: string): Promise<void> {
    await this.prisma.reportCard.update({
      where: { enrollmentId },
      data: { raporSnapshot: Prisma.DbNull },
    })
  }
}
