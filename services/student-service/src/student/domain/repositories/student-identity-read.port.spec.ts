import {
  EnrollmentStatus,
  StudentStatusEnum,
} from '@mts241alikhlash/nest-core/domain'
import { PrismaStudentIdentityReadPort } from '../../infrastructure/persistence/prisma/prisma-student-identity.read-port.js'
import type { PrismaService } from '../../../core/database/prisma.service.js'

describe('identity read ports', () => {
  function studentPortWith(row: { id: string } | null) {
    const findFirst = vi.fn().mockResolvedValue(row)
    const prisma = { student: { findFirst } } as unknown as PrismaService
    return { port: new PrismaStudentIdentityReadPort(prisma), findFirst }
  }

  describe('student', () => {
    it('resolves an account to its student id', async () => {
      const { port } = studentPortWith({ id: 'stu-1' })
      await expect(port.findStudentIdByUserId('user-1')).resolves.toBe('stu-1')
    })

    it('returns null for an account with no student record', async () => {
      const { port } = studentPortWith(null)
      await expect(port.findStudentIdByUserId('user-1')).resolves.toBeNull()
    })

    it('excludes soft-deleted students from the lookup', async () => {
      const { port, findFirst } = studentPortWith(null)
      await port.findStudentIdByUserId('user-1')

      expect(findFirst.mock.calls[0][0].where).toEqual({
        userId: 'user-1',
        deletedAt: null,
      })
    })

    it('selects the id alone', async () => {
      const { port, findFirst } = studentPortWith({ id: 'stu-1' })
      await port.findStudentIdByUserId('user-1')

      expect(findFirst.mock.calls[0][0].select).toEqual({ id: true })
    })
  })

  describe('directory', () => {
    function directoryPortWith(
      rows: {
        id: string
        userId: string
        nis: string
        nisn: string
        enrollments: { classroomId: string }[]
      }[],
    ) {
      const findMany = vi.fn().mockResolvedValue(rows)
      const prisma = { student: { findMany } } as unknown as PrismaService
      return { port: new PrismaStudentIdentityReadPort(prisma), findMany }
    }

    it('returns non-deleted students with activeClassroomId from latest active enrollment', async () => {
      const { port, findMany } = directoryPortWith([
        {
          id: 'stu-1',
          userId: 'user-1',
          nis: '241001',
          nisn: '0098765432',
          enrollments: [{ classroomId: 'cls-1' }],
        },
        {
          id: 'stu-2',
          userId: 'user-2',
          nis: '241002',
          nisn: '0098765433',
          enrollments: [],
        },
      ])

      await expect(
        port.listDirectory(StudentStatusEnum.ACTIVE),
      ).resolves.toEqual([
        {
          id: 'stu-1',
          userId: 'user-1',
          nis: '241001',
          nisn: '0098765432',
          activeClassroomId: 'cls-1',
        },
        {
          id: 'stu-2',
          userId: 'user-2',
          nis: '241002',
          nisn: '0098765433',
          activeClassroomId: null,
        },
      ])

      const query = findMany.mock.calls[0][0]
      expect(query.where).toEqual({ deletedAt: null, status: 'ACTIVE' })
      expect(query.orderBy).toEqual([{ nis: 'asc' }, { id: 'asc' }])
      expect(query.select.enrollments).toEqual({
        where: { status: EnrollmentStatus.ACTIVE, deletedAt: null },
        orderBy: [{ enrolledAt: 'desc' }, { id: 'asc' }],
        take: 1,
        select: { classroomId: true },
      })
    })

    it('omits status filter when status is undefined', async () => {
      const { port, findMany } = directoryPortWith([])
      await port.listDirectory()

      expect(findMany.mock.calls[0][0].where).toEqual({ deletedAt: null })
    })
  })
})
