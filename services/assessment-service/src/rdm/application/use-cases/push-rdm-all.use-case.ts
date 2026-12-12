import { randomUUID } from 'node:crypto'
import {
  ConflictException,
  HttpException,
  Injectable,
  Logger,
} from '@nestjs/common'
import { IAcademicLookupPort } from '../../../platform/academic-lookup/academic-lookup.port.js'
import { IRdmPushRepository } from '../../domain/rdm-push.repository.js'
import { listRdmTargets } from '../list-rdm-targets.js'
import { RdmConfig } from '../rdm-config.js'
import { PushRdmUseCase } from './push-rdm.use-case.js'

export interface PushRdmAllInput {
  userId: string
  semesterId: string
  confirmResend: boolean
}

@Injectable()
export class PushRdmAllUseCase {
  private readonly logger = new Logger(PushRdmAllUseCase.name)

  constructor(
    private readonly config: RdmConfig,
    private readonly academic: IAcademicLookupPort,
    private readonly pushes: IRdmPushRepository,
    private readonly pushRdm: PushRdmUseCase,
  ) {}

  start(input: PushRdmAllInput): { batchId: string } {
    this.config.requireCipher()
    const batchId = randomUUID()
    this.run(batchId, input).catch((error: unknown) =>
      this.logger.error(
        `RDM batch ${batchId} stopped: ${error instanceof Error ? error.message : 'unknown'}`,
      ),
    )
    return { batchId }
  }

  async run(batchId: string, input: PushRdmAllInput): Promise<void> {
    const targets = await listRdmTargets(
      this.pushes,
      this.academic,
      input.semesterId,
    )
    for (const target of targets) {
      try {
        await this.pushRdm.execute({
          userId: input.userId,
          teachingAssignmentId: target.id,
          confirmResend: input.confirmResend,
          actingAs: 'operator',
          batchId,
        })
      } catch (error) {
        await this.pushes.record({
          teachingAssignmentId: target.id,
          pushedById: input.userId,
          batchId,
          status: error instanceof ConflictException ? 'SKIPPED' : 'FAILED',
          step: null,
          message:
            error instanceof HttpException
              ? error.message
              : 'Pengiriman ke RDM gagal',
          written: 0,
        })
      }
    }
  }
}
