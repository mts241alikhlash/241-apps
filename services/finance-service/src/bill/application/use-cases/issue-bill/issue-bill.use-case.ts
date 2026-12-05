import {
  BadRequestException,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common'
import { IAuditLogPort } from '@mts241alikhlash/nest-core/audit-log'
import { safeWriteAudit } from '../../../../core/audit/safe-audit.helper.js'
import { ApiBadRequestException } from '../../../../core/filters/api-exception.js'
import { IFeeConfigRepository } from '../../../../fee-config/domain/repositories/fee-config.repository.js'
import { ILedgerPort } from '../../../../ledger/domain/ledger.port.js'
import { IAdmissionLookupPort } from '../../../../platform/admission-lookup/admission-lookup.port.js'
import { IStudentLookupPort } from '../../../../platform/student-lookup/student-lookup.port.js'
import { formatWibDate } from '../../../../shared/domain/date.policy.js'
import type { PayerKind } from '../../../../shared/domain/enums.js'
import {
  assertPositiveCents,
  centsToNumber,
} from '../../../../shared/domain/money.policy.js'
import type { StudentBillRecord } from '../../../domain/entities/bill.entity.js'
import {
  type BillIssuanceItemDraft,
  BillIssuanceService,
} from '../../services/bill-issuance.service.js'

export interface IssueBillInput {
  payerKind: PayerKind
  payerUserId: string
  feeTypeId?: string
  feePackageId?: string
  academicYearId: string
  semesterId?: string | null
  periodYear?: number | null
  periodMonth?: number | null
  issueDate: Date
  dueDate?: Date | null
  isOpeningBalance?: boolean
  amountCents?: bigint
  note?: string | null
  actorId: string
}

interface ResolvedPayer {
  payerNameSnapshot: string
  payerCodeSnapshot: string
  admissionApplicationId: string | null
  studentId: string | null
}

@Injectable()
export class IssueBillUseCase {
  private readonly logger = new Logger(IssueBillUseCase.name)

  constructor(
    private readonly ledger: ILedgerPort,
    private readonly feeConfigs: IFeeConfigRepository,
    private readonly studentLookup: IStudentLookupPort,
    private readonly admissionLookup: IAdmissionLookupPort,
    private readonly issuance: BillIssuanceService,
    private readonly auditLog: IAuditLogPort,
  ) {}

  async execute(input: IssueBillInput): Promise<StudentBillRecord> {
    const hasFeeType = input.feeTypeId !== undefined
    const hasFeePackage = input.feePackageId !== undefined
    if (hasFeeType === hasFeePackage) {
      throw new BadRequestException(
        'Provide exactly one of feeTypeId or feePackageId',
      )
    }
    if (hasFeePackage && input.amountCents !== undefined) {
      throw new BadRequestException(
        'Custom amount override is only supported for single feeTypeId',
      )
    }
    if (input.amountCents !== undefined) {
      assertPositiveCents(input.amountCents, 'amount')
    }

    const periodYear = input.periodYear ?? null
    const periodMonth = input.periodMonth ?? null
    if ((periodYear === null) !== (periodMonth === null)) {
      throw new BadRequestException(
        'periodYear and periodMonth must both be provided together',
      )
    }
    if (periodMonth !== null && (periodMonth < 1 || periodMonth > 12)) {
      throw new BadRequestException('periodMonth must be between 1 and 12')
    }

    const isOpeningBalance = Boolean(input.isOpeningBalance)
    const [payer, concessions] = await Promise.all([
      this.resolvePayer(input.payerKind, input.payerUserId),
      isOpeningBalance
        ? Promise.resolve([])
        : this.feeConfigs.listConcessions({
            userId: input.payerUserId,
            isActive: true,
          }),
    ])

    const created = await this.ledger.withTransaction(async (tx) => {
      const { items, maxInstallmentSemesters, feePackageId } =
        await this.resolveBillItems(input, periodYear, periodMonth, tx)

      return this.issuance.issueInTx(tx, {
        payerUserId: input.payerUserId,
        payerKind: input.payerKind,
        payerNameSnapshot: payer.payerNameSnapshot,
        payerCodeSnapshot: payer.payerCodeSnapshot,
        admissionApplicationId: payer.admissionApplicationId,
        studentId: payer.studentId,
        academicYearId: input.academicYearId,
        semesterId: input.semesterId ?? null,
        periodYear,
        periodMonth,
        issueDate: input.issueDate,
        dueDate: input.dueDate ?? null,
        isOpeningBalance,
        feePackageId,
        maxInstallmentSemesters,
        note: input.note?.trim() || null,
        actorId: input.actorId,
        items,
        concessions,
      })
    })

    await safeWriteAudit(this.logger, this.auditLog, {
      userId: input.actorId,
      action: 'finance-bills.create',
      resource: 'finance-bills',
      resourceId: created.id,
      metadata: {
        billNumber: created.billNumber,
        payerUserId: created.payerUserId,
        payerKind: created.payerKind,
        isOpeningBalance: created.isOpeningBalance,
        issueDate: formatWibDate(created.issueDate),
        totalAmount: centsToNumber(created.totalAmountCents),
        waivedAmount: centsToNumber(created.waivedAmountCents),
        status: created.status,
      },
    })

    return created
  }

  private async resolvePayer(
    payerKind: PayerKind,
    payerUserId: string,
  ): Promise<ResolvedPayer> {
    if (payerKind === 'STUDENT') {
      const studentId =
        await this.studentLookup.findStudentIdByUserId(payerUserId)
      if (!studentId) {
        throw new NotFoundException('Student not found for payerUserId')
      }
      const students = await this.studentLookup.listByIds([studentId])
      const student = students[0]
      if (!student) {
        throw new NotFoundException('Student not found for payerUserId')
      }
      return {
        studentId: student.id,
        admissionApplicationId: null,
        payerCodeSnapshot: student.nis,
        payerNameSnapshot: student.fullName?.trim() || student.nis,
      }
    }

    const applications = await this.admissionLookup.findByUserIds([payerUserId])
    const application = applications[0]
    if (!application) {
      throw new NotFoundException(
        'Admission applicant not found for payerUserId',
      )
    }
    return {
      studentId: null,
      admissionApplicationId: application.id,
      payerCodeSnapshot: application.registrationNumber,
      payerNameSnapshot:
        application.fullName.trim() || application.registrationNumber,
    }
  }

  private async resolveBillItems(
    input: IssueBillInput,
    periodYear: number | null,
    periodMonth: number | null,
    tx: Parameters<IFeeConfigRepository['findFeeTypeById']>[1],
  ): Promise<{
    items: BillIssuanceItemDraft[]
    feePackageId: string | null
    maxInstallmentSemesters: number | null
  }> {
    if (input.feeTypeId) {
      const feeType = await this.feeConfigs.findFeeTypeById(input.feeTypeId, tx)
      if (!feeType) {
        throw new NotFoundException('Fee type not found')
      }
      if (!feeType.isActive) {
        throw new ApiBadRequestException(
          'INVALID_FEE_CONFIGURATION',
          `Fee type ${feeType.code} is inactive`,
        )
      }
      const amountCents = input.amountCents ?? feeType.defaultAmountCents
      assertPositiveCents(amountCents, 'amount')
      const description =
        periodYear !== null && periodMonth !== null
          ? `${feeType.name} (${String(periodMonth).padStart(2, '0')}/${periodYear})`
          : feeType.name
      return {
        feePackageId: null,
        maxInstallmentSemesters: null,
        items: [
          {
            feeTypeId: feeType.id,
            fundId: feeType.fundId,
            categoryId: feeType.categoryId,
            receivableCoaId: feeType.receivableCoaId,
            revenueCoaId: feeType.revenueCoaId,
            description,
            amountCents,
          },
        ],
      }
    }

    const pkg = await this.feeConfigs.findFeePackageById(
      input.feePackageId ?? '',
      tx,
    )
    if (!pkg) {
      throw new NotFoundException('Fee package not found')
    }
    if (!pkg.isActive) {
      throw new ApiBadRequestException(
        'INVALID_FEE_CONFIGURATION',
        `Fee package ${pkg.code} is inactive`,
      )
    }
    if (pkg.items.length === 0) {
      throw new ApiBadRequestException(
        'INVALID_FEE_CONFIGURATION',
        'Fee package contains no items',
      )
    }

    const feeTypes = await this.feeConfigs.findFeeTypesByIds(
      pkg.items.map((item) => item.feeTypeId),
      tx,
    )
    const feeTypesById = new Map(feeTypes.map((ft) => [ft.id, ft]))
    const items: BillIssuanceItemDraft[] = pkg.items.map((pkgItem) => {
      const ft = feeTypesById.get(pkgItem.feeTypeId)
      if (!ft) {
        throw new NotFoundException('Fee type not found')
      }
      if (!ft.isActive) {
        throw new ApiBadRequestException(
          'INVALID_FEE_CONFIGURATION',
          `Fee type ${ft.code} is inactive`,
        )
      }
      assertPositiveCents(pkgItem.amountCents, 'amount')
      return {
        feeTypeId: ft.id,
        fundId: ft.fundId,
        categoryId: ft.categoryId,
        receivableCoaId: ft.receivableCoaId,
        revenueCoaId: ft.revenueCoaId,
        description: ft.name,
        amountCents: pkgItem.amountCents,
      }
    })

    return {
      feePackageId: pkg.id,
      maxInstallmentSemesters: pkg.maxInstallmentSemesters,
      items,
    }
  }
}
