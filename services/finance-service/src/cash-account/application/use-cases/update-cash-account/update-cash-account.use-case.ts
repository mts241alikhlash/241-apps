import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common'
import { ILedgerPort } from '../../../../ledger/domain/ledger.port.js'
import type { CashAccountType } from '../../../../shared/domain/enums.js'
import type { CashAccountWithBalance } from '../../../domain/entities/cash-account.entity.js'
import { ICashAccountRepository } from '../../../domain/repositories/cash-account.repository.js'

export interface UpdateCashAccountInput {
  code?: string
  name?: string
  type?: CashAccountType
  bankName?: string | null
  accountNumber?: string | null
  accountHolder?: string | null
  isDefault?: boolean
  isActive?: boolean
}

function normalizeNullable(
  value: string | null | undefined,
): string | null | undefined {
  if (value === undefined) return undefined
  if (value === null) return null
  const trimmed = value.trim()
  return trimmed.length > 0 ? trimmed : null
}

@Injectable()
export class UpdateCashAccountUseCase {
  constructor(
    private readonly cashAccounts: ICashAccountRepository,
    private readonly ledger: ILedgerPort,
  ) {}

  async execute(
    id: string,
    input: UpdateCashAccountInput,
  ): Promise<CashAccountWithBalance> {
    const existing = await this.cashAccounts.findById(id)
    if (!existing) {
      throw new NotFoundException('Cash account not found')
    }

    const code = input.code?.trim()
    const name = input.name?.trim()
    if (code?.length === 0) {
      throw new BadRequestException('Cash account code cannot be empty')
    }
    if (name?.length === 0) {
      throw new BadRequestException('Cash account name cannot be empty')
    }

    if (code !== undefined && code !== existing.code) {
      const duplicate = await this.cashAccounts.findByCode(code)
      if (duplicate) {
        throw new ConflictException(`Cash account code ${code} already exists`)
      }
    }

    const updated = await this.ledger.withTransaction(async (tx) =>
      this.cashAccounts.update(
        id,
        {
          code,
          name,
          type: input.type,
          bankName: normalizeNullable(input.bankName),
          accountNumber: normalizeNullable(input.accountNumber),
          accountHolder: normalizeNullable(input.accountHolder),
          isDefault: input.isDefault,
          isActive: input.isActive,
        },
        tx,
      ),
    )

    const snapshot = await this.ledger.getBalancesSnapshot([updated.id], [])
    return {
      ...updated,
      balanceCents: snapshot.cashAccountBalances.get(updated.id) ?? 0n,
    }
  }
}
