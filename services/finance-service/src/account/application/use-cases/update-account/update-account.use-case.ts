import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common'
import type {
  AccountType,
  FundRestriction,
  NormalBalance,
} from '../../../../shared/domain/enums.js'
import {
  type Account,
  assertAccountMutableOnSystem,
} from '../../../domain/entities/account.entity.js'
import { IAccountRepository } from '../../../domain/repositories/account.repository.js'

export interface UpdateAccountInput {
  code?: string
  name?: string
  type?: AccountType
  normalBalance?: NormalBalance
  restriction?: FundRestriction | null
  parentId?: string | null
  isPosting?: boolean
  isActive?: boolean
}

@Injectable()
export class UpdateAccountUseCase {
  constructor(private readonly accounts: IAccountRepository) {}

  async execute(id: string, input: UpdateAccountInput): Promise<Account> {
    const existing = await this.accounts.findById(id)
    if (!existing) {
      throw new NotFoundException('Account not found')
    }

    const code = input.code?.trim()
    const name = input.name?.trim()
    if (code?.length === 0) {
      throw new BadRequestException('Account code cannot be empty')
    }
    if (name?.length === 0) {
      throw new BadRequestException('Account name cannot be empty')
    }

    assertAccountMutableOnSystem(existing, {
      code,
      type: input.type,
      normalBalance: input.normalBalance,
      restriction: input.restriction,
      parentId: input.parentId,
      isPosting: input.isPosting,
      isActive: input.isActive,
    })

    if (code !== undefined && code !== existing.code) {
      const duplicate = await this.accounts.findByCode(code)
      if (duplicate) {
        throw new ConflictException(`Account code ${code} already exists`)
      }
    }

    await this.validateHierarchyAndUsage(id, existing, input)

    return this.accounts.update(id, {
      code,
      name,
      type: input.type,
      normalBalance: input.normalBalance,
      restriction: input.restriction,
      parentId: input.parentId,
      isPosting: input.isPosting,
      isActive: input.isActive,
    })
  }

  private async validateHierarchyAndUsage(
    id: string,
    existing: Account,
    input: UpdateAccountInput,
  ): Promise<void> {
    const effectiveType = input.type ?? existing.type
    const parentChanged =
      input.parentId !== undefined && input.parentId !== existing.parentId
    const typeChanged = input.type !== undefined && input.type !== existing.type
    const postingChanged =
      input.isPosting !== undefined && input.isPosting !== existing.isPosting

    if (parentChanged) {
      if (input.parentId === id) {
        throw new BadRequestException('Account cannot be its own parent')
      }
      if (input.parentId !== null && input.parentId !== undefined) {
        const parent = await this.accounts.findById(input.parentId)
        if (!parent) {
          throw new NotFoundException('Parent account not found')
        }
        if (parent.isPosting) {
          throw new BadRequestException(
            'Parent account must be a non-posting header account',
          )
        }
        if (parent.type !== effectiveType) {
          throw new BadRequestException(
            'Child account type must match parent account type',
          )
        }
        if (await this.accounts.wouldCreateCycle(id, input.parentId)) {
          throw new BadRequestException(
            'Circular parent hierarchy is not allowed',
          )
        }
      }
    } else if (typeChanged && existing.parentId !== null) {
      const parent = await this.accounts.findById(existing.parentId)
      if (parent && parent.type !== effectiveType) {
        throw new BadRequestException(
          'Child account type must match parent account type',
        )
      }
    }

    if (!typeChanged && !postingChanged) return

    const usage = await this.accounts.getUsage(id)
    if (
      typeChanged &&
      (usage.hasChildren ||
        usage.hasCashAccount ||
        usage.hasCategories ||
        usage.hasJournalLines)
    ) {
      throw new ConflictException(
        'Cannot change type of an account that is already in use',
      )
    }
    if (
      postingChanged &&
      input.isPosting === false &&
      (usage.hasCashAccount || usage.hasCategories || usage.hasJournalLines)
    ) {
      throw new ConflictException(
        'Cannot convert an account in use into a non-posting header',
      )
    }
    if (postingChanged && input.isPosting === true && usage.hasChildren) {
      throw new ConflictException(
        'Cannot convert a header account with child accounts to posting',
      )
    }
  }
}
