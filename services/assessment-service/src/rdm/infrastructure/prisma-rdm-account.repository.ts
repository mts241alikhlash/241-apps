import { Injectable } from '@nestjs/common'
import { PrismaService } from '../../core/database/prisma.service.js'
import {
  IRdmAccountRepository,
  type RdmAccountRecord,
} from '../domain/rdm-account.repository.js'

@Injectable()
export class PrismaRdmAccountRepository extends IRdmAccountRepository {
  constructor(private readonly prisma: PrismaService) {
    super()
  }

  findByUser(userId: string): Promise<RdmAccountRecord | null> {
    return this.prisma.rdmAccount.findUnique({
      where: { userId },
      select: {
        userId: true,
        username: true,
        passwordCiphertext: true,
        verifiedAt: true,
        updatedAt: true,
      },
    })
  }

  async upsert(
    userId: string,
    username: string,
    passwordCiphertext: string,
    verifiedAt: Date,
  ): Promise<void> {
    await this.prisma.rdmAccount.upsert({
      where: { userId },
      create: { userId, username, passwordCiphertext, verifiedAt },
      update: { username, passwordCiphertext, verifiedAt },
    })
  }

  async markUnverified(userId: string): Promise<void> {
    await this.prisma.rdmAccount.updateMany({
      where: { userId },
      data: { verifiedAt: null },
    })
  }
}
