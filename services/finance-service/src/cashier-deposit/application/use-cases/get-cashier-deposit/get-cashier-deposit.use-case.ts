import { Injectable, NotFoundException } from '@nestjs/common'
import {
  ISchoolProfilePort,
  type SchoolProfile,
} from '../../../../platform/school-profile/school-profile.port.js'
import { IStudentLookupPort } from '../../../../platform/student-lookup/student-lookup.port.js'
import type { CashierDepositRecord } from '../../../domain/entities/cashier-deposit.entity.js'
import { ICashierDepositRepository } from '../../../domain/repositories/cashier-deposit.repository.js'
import { enrichCashierDeposits } from '../../services/cashier-deposit-counterparty.helper.js'

const DEFAULT_SCHOOL_NAME = 'MTs Persis 241 Al-Ikhlash'

export interface CashierDepositDetail {
  school: SchoolProfile
  deposit: CashierDepositRecord
}

@Injectable()
export class GetCashierDepositUseCase {
  constructor(
    private readonly deposits: ICashierDepositRepository,
    private readonly schoolProfile: ISchoolProfilePort,
    private readonly studentLookup: IStudentLookupPort,
  ) {}

  async execute(id: string): Promise<CashierDepositDetail> {
    const deposit = await this.deposits.findById(id)
    if (!deposit) {
      throw new NotFoundException('Setoran kasir tidak ditemukan')
    }
    const [enrichedDeposit] = await enrichCashierDeposits(
      [deposit],
      this.studentLookup,
    )
    const profile = await this.schoolProfile.getProfile()
    const school: SchoolProfile = {
      name: profile?.name?.trim() || DEFAULT_SCHOOL_NAME,
      email: profile?.email ?? null,
      phone: profile?.phone ?? null,
      nsm: profile?.nsm ?? null,
      npsn: profile?.npsn ?? null,
      address: profile?.address ?? null,
    }
    return { school, deposit: enrichedDeposit ?? deposit }
  }
}
