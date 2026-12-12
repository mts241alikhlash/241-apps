import { Injectable } from '@nestjs/common'
import { PrismaService } from '../../core/database/prisma.service.js'
import {
  IRdmPushRepository,
  type RdmPushRecordInput,
} from '../domain/rdm-push.repository.js'

@Injectable()
export class PrismaRdmPushRepository extends IRdmPushRepository {
  constructor(private readonly prisma: PrismaService) {
    super()
  }

  async record(input: RdmPushRecordInput): Promise<void> {
    await this.prisma.rdmPush.create({ data: input })
  }
}
