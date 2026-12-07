import { PrismaEmployeeIdentityReadPort } from '../../infrastructure/persistence/prisma/prisma-employee-identity.read-port.js'
import type { PrismaService } from '../../../core/database/prisma.service.js'

describe('IEmployeeIdentityReadPort', () => {
  function employeePortWith(row: { id: string } | null) {
    const findFirst = vi.fn().mockResolvedValue(row)
    const prisma = { employee: { findFirst } } as unknown as PrismaService
    return { port: new PrismaEmployeeIdentityReadPort(prisma), findFirst }
  }

  describe('employee', () => {
    it('resolves an account to its employee id', async () => {
      const { port } = employeePortWith({ id: 'tea-1' })
      await expect(port.findEmployeeIdByUserId('user-1')).resolves.toBe('tea-1')
    })

    it('returns null for an account with no teaching record', async () => {
      const { port } = employeePortWith(null)
      await expect(port.findEmployeeIdByUserId('user-1')).resolves.toBeNull()
    })

    it('excludes soft-deleted employees from the lookup', async () => {
      const { port, findFirst } = employeePortWith(null)
      await port.findEmployeeIdByUserId('user-1')

      expect(findFirst.mock.calls[0][0].where).toEqual({
        userId: 'user-1',
        deletedAt: null,
      })
    })

    it('selects the id alone', async () => {
      const { port, findFirst } = employeePortWith({ id: 'tea-1' })
      await port.findEmployeeIdByUserId('user-1')

      expect(findFirst.mock.calls[0][0].select).toEqual({ id: true })
    })
  })

  describe('roster', () => {
    function rosterPortWith(rows: { userId: string }[]) {
      const findMany = vi.fn().mockResolvedValue(rows)
      const prisma = { employee: { findMany } } as unknown as PrismaService
      return { port: new PrismaEmployeeIdentityReadPort(prisma), findMany }
    }

    it('returns user ids and nothing else', async () => {
      const { port } = rosterPortWith([{ userId: 'u-1' }, { userId: 'u-2' }])
      await expect(port.listRosterUserIds()).resolves.toEqual(['u-1', 'u-2'])
    })

    it('excludes soft-deleted employees', async () => {
      const { port, findMany } = rosterPortWith([])
      await port.listRosterUserIds()

      expect(findMany.mock.calls[0][0].where).toEqual({ deletedAt: null })
    })

    it('does not narrow by position, category, or employment type', async () => {
      const { port, findMany } = rosterPortWith([])
      await port.listRosterUserIds()

      const where = findMany.mock.calls[0][0].where as Record<string, unknown>
      for (const forbidden of [
        'position',
        'positionId',
        'positionCategory',
        'positionCategoryId',
        'employeePosition',
        'employmentType',
        'employmentTypeId',
      ]) {
        expect(where).not.toHaveProperty(forbidden)
      }
    })

    it('selects the user id alone', async () => {
      const { port, findMany } = rosterPortWith([])
      await port.listRosterUserIds()

      expect(findMany.mock.calls[0][0].select).toEqual({ userId: true })
    })
  })

  describe('public summary', () => {
    function publicSummaryPortWith(
      totalEmployees: number,
      rows: {
        employeeId: string
        isPrimary: boolean
        employee: { userId: string }
        position: { name: string; category: { code: string } }
      }[],
    ) {
      const count = vi.fn().mockResolvedValue(totalEmployees)
      const findMany = vi.fn().mockResolvedValue(rows)
      const prisma = {
        employee: { count },
        employeePosition: { findMany },
      } as unknown as PrismaService
      return {
        port: new PrismaEmployeeIdentityReadPort(prisma),
        count,
        findMany,
      }
    }

    it('counts active employees and maps active positions regardless of isPrimary', async () => {
      const { port } = publicSummaryPortWith(3, [
        {
          employeeId: 'emp-1',
          isPrimary: true,
          employee: { userId: 'user-1' },
          position: { name: 'Guru', category: { code: 'EDUCATOR' } },
        },
        {
          employeeId: 'emp-1',
          isPrimary: false,
          employee: { userId: 'user-1' },
          position: {
            name: 'Kepala Madrasah',
            category: { code: 'LEADERSHIP' },
          },
        },
      ])

      await expect(port.getPublicSummarySource()).resolves.toEqual({
        totalEmployees: 3,
        positions: [
          {
            employeeId: 'emp-1',
            userId: 'user-1',
            positionName: 'Guru',
            categoryCode: 'EDUCATOR',
            isPrimary: true,
          },
          {
            employeeId: 'emp-1',
            userId: 'user-1',
            positionName: 'Kepala Madrasah',
            categoryCode: 'LEADERSHIP',
            isPrimary: false,
          },
        ],
      })
    })

    it('filters active non-deleted records without filtering on isPrimary and never selects nip or nuptk', async () => {
      const { port, count, findMany } = publicSummaryPortWith(0, [])
      await port.getPublicSummarySource()

      expect(count.mock.calls[0][0]).toEqual({ where: { deletedAt: null } })

      const query = findMany.mock.calls[0][0]
      expect(query.where).toEqual({
        deletedAt: null,
        employee: { deletedAt: null },
        position: {
          deletedAt: null,
          isActive: true,
          category: { deletedAt: null },
        },
      })
      expect(query.where).not.toHaveProperty('isPrimary')

      expect(query.select).toEqual({
        employeeId: true,
        isPrimary: true,
        employee: { select: { userId: true } },
        position: {
          select: {
            name: true,
            category: { select: { code: true } },
          },
        },
      })
      expect(query.select.employee.select).not.toHaveProperty('nip')
      expect(query.select.employee.select).not.toHaveProperty('nuptk')
    })
  })

  describe('directory', () => {
    function directoryPortWith(
      rows: {
        id: string
        userId: string
        nip: string | null
        positions: { position: { name: string } }[]
      }[],
    ) {
      const findMany = vi.fn().mockResolvedValue(rows)
      const prisma = { employee: { findMany } } as unknown as PrismaService
      return { port: new PrismaEmployeeIdentityReadPort(prisma), findMany }
    }

    it('returns active employees with nip and all deduplicated active position names', async () => {
      const { port } = directoryPortWith([
        {
          id: 'emp-1',
          userId: 'user-1',
          nip: '19800101',
          positions: [
            { position: { name: 'Kepala Madrasah' } },
            { position: { name: 'Guru Matematika' } },
            { position: { name: 'Guru Matematika' } },
          ],
        },
        {
          id: 'emp-2',
          userId: 'user-2',
          nip: null,
          positions: [],
        },
      ])

      await expect(port.listDirectory()).resolves.toEqual([
        {
          id: 'emp-1',
          userId: 'user-1',
          nip: '19800101',
          positions: ['Kepala Madrasah', 'Guru Matematika'],
        },
        {
          id: 'emp-2',
          userId: 'user-2',
          nip: null,
          positions: [],
        },
      ])
    })

    it('filters non-deleted employees and active positions without filtering on isPrimary', async () => {
      const { port, findMany } = directoryPortWith([])
      await port.listDirectory()

      const query = findMany.mock.calls[0][0]
      expect(query.where).toEqual({ deletedAt: null })
      expect(query.orderBy).toEqual([{ id: 'asc' }])
      expect(query.select.positions.where).toEqual({
        deletedAt: null,
        position: {
          deletedAt: null,
          isActive: true,
        },
      })
      expect(query.select.positions.where).not.toHaveProperty('isPrimary')
    })
  })
})
