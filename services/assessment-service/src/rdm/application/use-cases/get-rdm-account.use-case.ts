import { Injectable } from '@nestjs/common'
import { IRdmAccountRepository } from '../../domain/rdm-account.repository.js'
import { RdmConfig } from '../rdm-config.js'

export interface RdmAccountView {
  configured: boolean
  username: string | null
  verifiedAt: Date | null
}

@Injectable()
export class GetRdmAccountUseCase {
  constructor(
    private readonly config: RdmConfig,
    private readonly accounts: IRdmAccountRepository,
  ) {}

  async execute(userId: string): Promise<RdmAccountView> {
    if (!this.config.configured) {
      return { configured: false, username: null, verifiedAt: null }
    }
    const record = await this.accounts.findByUser(userId)
    return {
      configured: true,
      username: record?.username ?? null,
      verifiedAt: record?.verifiedAt ?? null,
    }
  }
}
