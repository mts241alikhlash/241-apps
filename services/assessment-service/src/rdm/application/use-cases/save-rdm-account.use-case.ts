import {
  BadGatewayException,
  BadRequestException,
  Injectable,
} from '@nestjs/common'
import { IRdmAccountRepository } from '../../domain/rdm-account.repository.js'
import { RdmGateway, RdmGatewayError } from '../../domain/rdm-gateway.js'
import { RdmConfig } from '../rdm-config.js'
import type { RdmAccountView } from './get-rdm-account.use-case.js'

export interface SaveRdmAccountInput {
  userId: string
  username: string
  password: string
}

@Injectable()
export class SaveRdmAccountUseCase {
  constructor(
    private readonly config: RdmConfig,
    private readonly accounts: IRdmAccountRepository,
    private readonly gateway: RdmGateway,
  ) {}

  async execute(input: SaveRdmAccountInput): Promise<RdmAccountView> {
    const cipher = this.config.requireCipher()
    const username = input.username.trim()
    try {
      await this.gateway.openSession(username, input.password)
    } catch (error) {
      if (error instanceof RdmGatewayError) {
        throw error.auth
          ? new BadRequestException(`RDM: ${error.message}`)
          : new BadGatewayException(`RDM: ${error.message}`)
      }
      throw error
    }
    const verifiedAt = new Date()
    await this.accounts.upsert(
      input.userId,
      username,
      cipher.encrypt(input.password),
      verifiedAt,
    )
    return { configured: true, username, verifiedAt }
  }
}
