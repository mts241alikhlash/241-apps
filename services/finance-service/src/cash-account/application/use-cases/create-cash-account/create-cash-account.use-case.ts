import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common'
import { IAccountRepository } from '../../../../account/domain/repositories/account.repository.js'
import { ILedgerPort } from '../../../../ledger/domain/ledger.port.js'
import type { CashAccountType } from '../../../../shared/domain/enums.js'
import type { CashAccountWithBalance } from '../../../domain/entities/cash-account.entity.js'
import { ICashAccountRepository } from '../../../domain/repositories/cash-account.repository.js'

export interface CreateCashAccountInput {
  code: string
  name: string
  type: CashAccountType
  bankName?: string | null
  accountNumber?: string | null
  accountHolder?: string | null
  coaAccountId?: string | null
  isDefault?: boolean
  isActive?: boolean
}

function normalizeOptional(value?: string | null): string | null {
  const trimmed = value?.trim()
  return trimmed && trimmed.length > 0 ? trimmed : null
}

@Injectable()
export class CreateCashAccountUseCase {
  constructor(
    private readonly cashAccounts: ICashAccountRepository,
    private readonly accounts: IAccountRepository,
    private readonly ledger: ILedgerPort,
  ) {}

  async execute(
    input: CreateCashAccountInput,
  ): Promise<CashAccountWithBalance> {
    const code = input.code.trim()
    const name = input.name.trim()
    if (!code || !name) {
      throw new BadRequestException('Cash account code and name are required')
    }

    const created = await this.ledger.withTransaction(async (tx) => {
      const existingCode = await this.cashAccounts.findByCode(code, tx)
      if (existingCode) {
        throw new ConflictException(`Cash account code ${code} already exists`)
      }

      let coaAccountId: string
      if (input.coaAccountId) {
        const coa = await this.accounts.findById(input.coaAccountId, tx)
        if (!coa) {
          throw new NotFoundException('COA account not found')
        }
        if (
          coa.type !== 'ASSET' ||
          !coa.isPosting ||
          !coa.isActive ||
          !coa.code.startsWith('11')
        ) {
          throw new BadRequestException(
            'Cash account must map to an active posting 11xx ASSET COA account',
          )
        }
        const alreadyBound = await this.cashAccounts.findByCoaAccountId(
          coa.id,
          tx,
        )
        if (alreadyBound) {
          throw new ConflictException(
            `COA account ${coa.code} is already bound to another cash account`,
          )
        }
        coaAccountId = coa.id
      } else {
        const allocated = await this.accounts.allocateCashPostingAccount(
          name,
          tx,
        )
        coaAccountId = allocated.id
      }

      return this.cashAccounts.create(
        {
          code,
          name,
          type: input.type,
          bankName: normalizeOptional(input.bankName),
          accountNumber: normalizeOptional(input.accountNumber),
          accountHolder: normalizeOptional(input.accountHolder),
          coaAccountId,
          isDefault: input.isDefault ?? false,
          isActive: input.isActive ?? true,
        },
        tx,
      )
    })

    if (!input.coaAccountId) {
      return { ...created, balanceCents: 0n }
    }

    const snapshot = await this.ledger.getBalancesSnapshot([created.id], [])
    return {
      ...created,
      balanceCents: snapshot.cashAccountBalances.get(created.id) ?? 0n,
    }
  }
}
