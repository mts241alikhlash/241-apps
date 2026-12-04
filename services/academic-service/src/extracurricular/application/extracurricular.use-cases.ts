import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common'
import { PrismaService } from '../../core/database/prisma.service.js'
import { IEmployeeIdentityReadPort } from '../../platform/employee-identity/employee-identity.port.js'

export const MANAGE_ALL = 'extracurriculars.manage'

export interface MembersActor {
  id: string
  permissions: string[]
}

export interface ExtracurricularScheduleInput {
  dayOfWeek: number
  startTime: string
  endTime: string
  place: string | null
}

export interface ExtracurricularInput {
  name: string
  description: string | null
  supervisorEmployeeId: string | null
  schedules: ExtracurricularScheduleInput[]
}

export interface ExtracurricularView {
  id: string
  name: string
  description: string | null
  supervisorEmployeeId: string | null
  schedules: (ExtracurricularScheduleInput & { id: string })[]
  memberCount: number
}

export interface ExtracurricularRoster {
  id: string
  name: string
  supervisorEmployeeId: string | null
  enrollmentIds: string[]
}

const TIME = /^([01]\d|2[0-3]):[0-5]\d$/

@Injectable()
export class ExtracurricularUseCases {
  constructor(
    private readonly prisma: PrismaService,
    private readonly employees: IEmployeeIdentityReadPort,
  ) {}

  async list(semesterId: string): Promise<ExtracurricularView[]> {
    const rows = await this.prisma.extracurricular.findMany({
      where: { deletedAt: null },
      orderBy: { name: 'asc' },
      include: {
        schedules: { orderBy: [{ dayOfWeek: 'asc' }, { startTime: 'asc' }] },
        _count: { select: { members: { where: { semesterId } } } },
      },
    })
    return rows.map((row) => ({
      id: row.id,
      name: row.name,
      description: row.description,
      supervisorEmployeeId: row.supervisorEmployeeId,
      schedules: row.schedules.map((s) => ({
        id: s.id,
        dayOfWeek: s.dayOfWeek,
        startTime: s.startTime,
        endTime: s.endTime,
        place: s.place,
      })),
      memberCount: row._count.members,
    }))
  }

  async create(input: ExtracurricularInput): Promise<void> {
    this.validate(input)
    await this.assertNameFree(input.name)
    await this.prisma.extracurricular.create({
      data: {
        name: input.name.trim(),
        description: input.description,
        supervisorEmployeeId: input.supervisorEmployeeId,
        schedules: { create: input.schedules },
      },
    })
  }

  async update(id: string, input: ExtracurricularInput): Promise<void> {
    await this.find(id)
    this.validate(input)
    await this.assertNameFree(input.name, id)
    await this.prisma.$transaction([
      this.prisma.extracurricularSchedule.deleteMany({
        where: { extracurricularId: id },
      }),
      this.prisma.extracurricular.update({
        where: { id },
        data: {
          name: input.name.trim(),
          description: input.description,
          supervisorEmployeeId: input.supervisorEmployeeId,
          schedules: { create: input.schedules },
        },
      }),
    ])
  }

  async remove(id: string): Promise<void> {
    await this.find(id)
    await this.prisma.extracurricular.update({
      where: { id },
      data: { deletedAt: new Date() },
    })
  }

  async members(id: string, semesterId: string): Promise<string[]> {
    await this.find(id)
    const rows = await this.prisma.extracurricularMember.findMany({
      where: { extracurricularId: id, semesterId },
      select: { enrollmentId: true },
    })
    return rows.map((r) => r.enrollmentId)
  }

  async saveMembers(
    id: string,
    semesterId: string,
    enrollmentIds: string[],
    actor: MembersActor,
  ): Promise<string[]> {
    const row = await this.find(id)
    if (!actor.permissions.includes(MANAGE_ALL)) {
      const employeeId = await this.employees.findEmployeeIdByUserId(actor.id)
      if (employeeId === null || row.supervisorEmployeeId !== employeeId) {
        throw new ForbiddenException(
          'Hanya pembina ekstrakurikuler ini yang dapat mengubah anggotanya',
        )
      }
    }
    const unique = [...new Set(enrollmentIds)]
    await this.prisma.$transaction([
      this.prisma.extracurricularMember.deleteMany({
        where: {
          extracurricularId: id,
          semesterId,
          enrollmentId: { notIn: unique },
        },
      }),
      this.prisma.extracurricularMember.createMany({
        data: unique.map((enrollmentId) => ({
          extracurricularId: id,
          enrollmentId,
          semesterId,
        })),
        skipDuplicates: true,
      }),
    ])
    return this.members(id, semesterId)
  }

  async rosters(semesterId: string): Promise<ExtracurricularRoster[]> {
    const rows = await this.prisma.extracurricular.findMany({
      where: { deletedAt: null },
      orderBy: { name: 'asc' },
      include: {
        members: { where: { semesterId }, select: { enrollmentId: true } },
      },
    })
    return rows.map((row) => ({
      id: row.id,
      name: row.name,
      supervisorEmployeeId: row.supervisorEmployeeId,
      enrollmentIds: row.members.map((m) => m.enrollmentId),
    }))
  }

  private validate(input: ExtracurricularInput) {
    for (const s of input.schedules) {
      if (
        s.dayOfWeek < 1 ||
        s.dayOfWeek > 7 ||
        !TIME.test(s.startTime) ||
        !TIME.test(s.endTime) ||
        s.endTime <= s.startTime
      ) {
        throw new BadRequestException('Jadwal latihan tidak valid')
      }
    }
  }

  private async find(id: string) {
    const row = await this.prisma.extracurricular.findFirst({
      where: { id, deletedAt: null },
    })
    if (!row) throw new NotFoundException('Extracurricular not found')
    return row
  }

  private async assertNameFree(name: string, exceptId?: string) {
    const clash = await this.prisma.extracurricular.findFirst({
      where: {
        deletedAt: null,
        name: { equals: name.trim(), mode: 'insensitive' },
        ...(exceptId ? { NOT: { id: exceptId } } : {}),
      },
    })
    if (clash) throw new BadRequestException('Nama ekstrakurikuler sudah ada')
  }
}
