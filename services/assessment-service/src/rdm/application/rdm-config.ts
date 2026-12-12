import { ServiceUnavailableException } from '@nestjs/common'
import type { RdmCredentialCipher } from '../infrastructure/rdm-credential-cipher.js'

export const RDM_NOT_CONFIGURED_MESSAGE = 'Integrasi RDM belum dikonfigurasi'

export class RdmConfig {
  constructor(
    readonly baseUrl: string | null,
    readonly publicHost: string | null,
    readonly cipher: RdmCredentialCipher | null,
  ) {}

  get configured(): boolean {
    return this.baseUrl !== null && this.cipher !== null
  }

  requireCipher(): RdmCredentialCipher {
    if (!this.configured || !this.cipher) {
      throw new ServiceUnavailableException(RDM_NOT_CONFIGURED_MESSAGE)
    }
    return this.cipher
  }
}
