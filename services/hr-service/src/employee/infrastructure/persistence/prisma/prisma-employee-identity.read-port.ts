import { Injectable } from '@nestjs/common'
import { PrismaService } from '../../../../core/database/prisma.service.js'
import {
  type EmployeeDirectoryRow,
  IEmployeeIdentityReadPort,
  type EmployeePublicSummarySource,
  EmployeeRefRow,
} from '../../../domain/repositories/employee-identity-read.port.js'

@Injectable()
export class PrismaEmployeeIdentityReadPort extends IEmployeeIdentityReadPort {
  constructor(private readonly prisma: PrismaService) {
    super()
  }

  async findEmployeeIdByUserId(userId: string): Promise<string | null> {
    const employee = await this.prisma.employee.findFirst({
      where: { userId, deletedAt: null },
      select: { id: true },
    })
    return employee?.id ?? null
  }

  async findNumbersByUserId(
    userId: string,
  ): Promise<{ nip: string | null; nuptk: string | null }> {
    const employee = await this.prisma.employee.findFirst({
      where: { userId, deletedAt: null },
      select: { nip: true, nuptk: true },
    })
    return { nip: employee?.nip ?? null, nuptk: employee?.nuptk ?? null }
  }

  async listRefsByIds(ids: string[]): Promise<EmployeeRefRow[]> {
    if (ids.length === 0) return []
    return this.prisma.employee.findMany({
      where: { id: { in: ids }, deletedAt: null },
      select: { id: true, userId: true, nip: true },
    })
  }

  async employeeExists(id: string): Promise<boolean> {
    const employee = await this.prisma.employee.findFirst({
      where: { id, deletedAt: null },
      select: { id: true },
    })
    return employee !== null
  }

  async listRosterUserIds(): Promise<string[]> {
    const employees = await this.prisma.employee.findMany({
      where: { deletedAt: null },
      select: { userId: true },
    })
    return employees.map((employee) => employee.userId)
  }

  async listDirectory(): Promise<EmployeeDirectoryRow[]> {
    const employees = await this.prisma.employee.findMany({
      where: { deletedAt: null },
      orderBy: [{ id: 'asc' }],
      select: {
        id: true,
        userId: true,
        nip: true,
        positions: {
          where: {
            deletedAt: null,
            position: {
              deletedAt: null,
              isActive: true,
            },
          },
          orderBy: [{ isPrimary: 'desc' }, { hireDate: 'desc' }, { id: 'asc' }],
          select: {
            position: { select: { name: true } },
          },
        },
      },
    })

    return employees.map((employee) => ({
      id: employee.id,
      userId: employee.userId,
      nip: employee.nip,
      positions: [...new Set(employee.positions.map((ep) => ep.position.name))],
    }))
  }

  async getPublicSummarySource(): Promise<EmployeePublicSummarySource> {
    const [totalEmployees, positions] = await Promise.all([
      this.prisma.employee.count({ where: { deletedAt: null } }),
      this.prisma.employeePosition.findMany({
        where: {
          deletedAt: null,
          employee: { deletedAt: null },
          position: {
            deletedAt: null,
            isActive: true,
            category: { deletedAt: null },
          },
        },
        select: {
          employeeId: true,
          isPrimary: true,
          employee: { select: { userId: true } },
          position: {
            select: {
              name: true,
              category: { select: { code: true } },
            },
          },
        },
      }),
    ])

    return {
      totalEmployees,
      positions: positions.map((row) => ({
        employeeId: row.employeeId,
        userId: row.employee.userId,
        positionName: row.position.name,
        categoryCode: row.position.category.code,
        isPrimary: row.isPrimary,
      })),
    }
  }
}
