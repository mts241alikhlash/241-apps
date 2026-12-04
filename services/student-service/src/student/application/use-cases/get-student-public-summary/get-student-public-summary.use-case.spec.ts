import type { PrismaService } from '../../../../core/database/prisma.service.js'
import {
  IStudentIdentityReadPort,
  type StudentPublicSummary,
} from '../../../domain/repositories/student-identity-read.port.js'
import { PrismaStudentIdentityReadPort } from '../../../infrastructure/persistence/prisma/prisma-student-identity.read-port.js'
import { GetStudentPublicSummaryUseCase } from './get-student-public-summary.use-case.js'

interface FakeStudentRow {
  status: 'ACTIVE' | 'TRANSFERRED' | 'DROPPED' | 'GRADUATED'
  deletedAt: Date | null
}

function createFakePrisma(rows: FakeStudentRow[]) {
  const count = vi.fn(
    (args: {
      where: { status?: FakeStudentRow['status']; deletedAt?: Date | null }
    }) =>
      Promise.resolve(
        rows.filter(
          (row) =>
            (args.where.status === undefined ||
              row.status === args.where.status) &&
            (args.where.deletedAt === undefined ||
              row.deletedAt === args.where.deletedAt),
        ).length,
      ),
  )

  return {
    prisma: { student: { count } } as unknown as PrismaService,
    count,
  }
}

describe('GetStudentPublicSummaryUseCase', () => {
  it('returns activeStudentCount and graduatedStudentCount from the read port', async () => {
    const summary: StudentPublicSummary = {
      activeStudentCount: 412,
      graduatedStudentCount: 1280,
    }
    const countPublicSummary = vi.fn().mockResolvedValue(summary)
    const port = {
      countPublicSummary,
    } as unknown as IStudentIdentityReadPort
    const useCase = new GetStudentPublicSummaryUseCase(port)

    await expect(useCase.execute()).resolves.toEqual({
      activeStudentCount: 412,
      graduatedStudentCount: 1280,
    })
    expect(countPublicSummary).toHaveBeenCalledTimes(1)
  })

  it('counts non-deleted ACTIVE and GRADUATED students and ignores TRANSFERRED, DROPPED, and soft-deleted rows', async () => {
    const deletedAt = new Date('2026-01-10T00:00:00.000Z')
    const { prisma, count } = createFakePrisma([
      { status: 'ACTIVE', deletedAt: null },
      { status: 'ACTIVE', deletedAt: null },
      { status: 'ACTIVE', deletedAt },
      { status: 'GRADUATED', deletedAt: null },
      { status: 'GRADUATED', deletedAt: null },
      { status: 'GRADUATED', deletedAt: null },
      { status: 'GRADUATED', deletedAt },
      { status: 'TRANSFERRED', deletedAt: null },
      { status: 'DROPPED', deletedAt: null },
    ])

    const port = new PrismaStudentIdentityReadPort(prisma)
    const useCase = new GetStudentPublicSummaryUseCase(port)

    await expect(useCase.execute()).resolves.toEqual({
      activeStudentCount: 2,
      graduatedStudentCount: 3,
    })

    expect(count).toHaveBeenCalledTimes(2)
    expect(count).toHaveBeenCalledWith({
      where: { status: 'ACTIVE', deletedAt: null },
    })
    expect(count).toHaveBeenCalledWith({
      where: { status: 'GRADUATED', deletedAt: null },
    })
  })
})
