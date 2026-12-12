import { ConflictException, Injectable } from '@nestjs/common'
import { PrismaService } from '../../core/database/prisma.service.js'
import { IRdmPushLock, RDM_PUSH_BUSY_MESSAGE } from '../domain/rdm-push-lock.js'

const LOCK_HOLD_MS = 15 * 60 * 1000

@Injectable()
export class PrismaRdmPushLock extends IRdmPushLock {
  constructor(private readonly prisma: PrismaService) {
    super()
  }

  run<T>(work: () => Promise<T>): Promise<T> {
    return this.prisma.$transaction(
      async (tx) => {
        const [{ locked }] = await tx.$queryRaw<{ locked: boolean }[]>`
          SELECT pg_try_advisory_xact_lock(hashtext('rdm-push')) AS locked`
        if (!locked) throw new ConflictException(RDM_PUSH_BUSY_MESSAGE)
        return work()
      },
      { maxWait: 5000, timeout: LOCK_HOLD_MS },
    )
  }
}
