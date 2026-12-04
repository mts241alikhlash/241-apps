import { Injectable, NotFoundException } from '@nestjs/common'
import type { Account } from '../../../account/domain/entities/account.entity.js'
import { IAccountRepository } from '../../../account/domain/repositories/account.repository.js'
import type { CashAccount } from '../../../cash-account/domain/entities/cash-account.entity.js'
import { ICashAccountRepository } from '../../../cash-account/domain/repositories/cash-account.repository.js'
import type { Fund } from '../../../fund/domain/entities/fund.entity.js'
import { IFundRepository } from '../../../fund/domain/repositories/fund.repository.js'
import type { LedgerTx } from '../../../ledger/domain/ledger.port.js'
import {
  IStudentLookupPort,
  type StudentRef,
} from '../../../platform/student-lookup/student-lookup.port.js'

const SAVINGS_FUND_CODE = 'TABUNGAN'
const SAVINGS_LIABILITY_COA_CODE = '2101'
const STUDENT_SEARCH_LIMIT = 1000
const USER_LOOKUP_CONCURRENCY = 20

export interface SavingsSystemRefs {
  cashAccount: CashAccount | null
  savingsFund: Fund | null
  savingsLiabilityAccount: Account | null
}

@Injectable()
export class SavingsReferenceService {
  constructor(
    private readonly studentLookup: IStudentLookupPort,
    private readonly cashAccounts: ICashAccountRepository,
    private readonly funds: IFundRepository,
    private readonly accounts: IAccountRepository,
  ) {}

  async resolveStudentByUserId(userId: string): Promise<StudentRef> {
    const student = await this.findOptionalStudentByUserId(userId)
    if (!student) {
      throw new NotFoundException('Student not found for userId')
    }
    return student
  }

  async findOptionalStudentByUserId(
    userId: string,
  ): Promise<StudentRef | null> {
    const studentId = await this.studentLookup.findStudentIdByUserId(userId)
    if (!studentId) return null
    const students = await this.studentLookup.listByIds([studentId])
    return students[0] ?? null
  }

  async searchStudentsByQuery(search: string): Promise<{
    userIds: string[]
    byUserId: Map<string, StudentRef>
  }> {
    const rows = await this.studentLookup.searchStudents({
      search,
      limit: STUDENT_SEARCH_LIMIT,
    })
    const byUserId = new Map<string, StudentRef>()
    for (const row of rows) {
      byUserId.set(row.userId, {
        id: row.id,
        userId: row.userId,
        nis: row.nis,
        fullName: row.fullName,
      })
    }
    return { userIds: [...byUserId.keys()], byUserId }
  }

  async resolveStudentsByUserIds(
    userIds: readonly string[],
  ): Promise<Map<string, StudentRef>> {
    const uniqueUserIds = [...new Set(userIds)]
    const byUserId = new Map<string, StudentRef>()
    if (uniqueUserIds.length === 0) return byUserId

    const catalog = await this.studentLookup.searchStudents({
      limit: STUDENT_SEARCH_LIMIT,
    })
    for (const row of catalog) {
      byUserId.set(row.userId, {
        id: row.id,
        userId: row.userId,
        nis: row.nis,
        fullName: row.fullName,
      })
    }

    const missingUserIds = uniqueUserIds.filter((uid) => !byUserId.has(uid))
    if (missingUserIds.length === 0) return byUserId

    const missingStudentIds: string[] = []
    for (let i = 0; i < missingUserIds.length; i += USER_LOOKUP_CONCURRENCY) {
      const chunk = missingUserIds.slice(i, i + USER_LOOKUP_CONCURRENCY)
      const resolved = await Promise.all(
        chunk.map((uid) => this.studentLookup.findStudentIdByUserId(uid)),
      )
      for (const sid of resolved) {
        if (sid) missingStudentIds.push(sid)
      }
    }

    if (missingStudentIds.length > 0) {
      const refs = await this.studentLookup.listByIds(missingStudentIds)
      for (const ref of refs) {
        byUserId.set(ref.userId, ref)
      }
    }

    return byUserId
  }

  async loadSavingsSystemRefs(
    cashAccountId: string,
    tx: LedgerTx,
  ): Promise<SavingsSystemRefs> {
    const [cashAccount, savingsFund, savingsLiabilityAccount] =
      await Promise.all([
        this.cashAccounts.findById(cashAccountId, tx),
        this.funds.findByCode(SAVINGS_FUND_CODE, tx),
        this.accounts.findByCode(SAVINGS_LIABILITY_COA_CODE, tx),
      ])
    return { cashAccount, savingsFund, savingsLiabilityAccount }
  }
}
