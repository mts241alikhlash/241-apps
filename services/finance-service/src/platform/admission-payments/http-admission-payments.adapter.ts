import { Injectable } from '@nestjs/common'
import { ServiceClient } from '@mts241alikhlash/nest-core/service-client'
import { isOptionalString, isRecord } from '../shared/payload-guards.js'
import {
  ADMISSION_PAYMENT_STATUSES,
  IAdmissionPaymentsPort,
  type AdmissionPaymentBankAccountRef,
  type AdmissionPaymentRef,
  type AdmissionPaymentsQuery,
  type AdmissionPaymentStatusFilter,
} from './admission-payments.port.js'

const ADMISSION_URL_KEY = 'ADMISSION_SERVICE_URL'
const STATUS_SET = new Set<string>(ADMISSION_PAYMENT_STATUSES)

@Injectable()
export class HttpAdmissionPaymentsAdapter extends IAdmissionPaymentsPort {
  constructor(private readonly client: ServiceClient) {
    super()
  }

  async listPayments(
    query?: AdmissionPaymentsQuery,
  ): Promise<AdmissionPaymentRef[]> {
    const params = new URLSearchParams()
    if (query?.statuses && query.statuses.length > 0) {
      params.set('statuses', query.statuses.join(','))
    }
    if (query?.limit !== undefined) {
      params.set('limit', String(query.limit))
    }
    const qs = params.toString()
    const path = qs
      ? `/admissions/internal/payments?${qs}`
      : '/admissions/internal/payments'

    const data = await this.client.getData(ADMISSION_URL_KEY, path)
    if (!Array.isArray(data)) return this.client.malformed(ADMISSION_URL_KEY)

    return (data as unknown[]).map((row) => this.parseRow(row))
  }

  private parseRow(row: unknown): AdmissionPaymentRef {
    if (
      !isRecord(row) ||
      typeof row.paymentId !== 'string' ||
      typeof row.applicationId !== 'string' ||
      typeof row.registrationNumber !== 'string' ||
      typeof row.applicantName !== 'string' ||
      typeof row.waveName !== 'string' ||
      typeof row.amount !== 'number' ||
      !Number.isFinite(row.amount) ||
      typeof row.status !== 'string' ||
      !STATUS_SET.has(row.status) ||
      !isOptionalString(row.transferDate) ||
      !isOptionalString(row.verifiedAt)
    ) {
      return this.client.malformed(ADMISSION_URL_KEY)
    }

    const bankAccount = this.parseBankAccount(row.bankAccount)

    return {
      paymentId: row.paymentId,
      applicationId: row.applicationId,
      registrationNumber: row.registrationNumber,
      applicantName: row.applicantName,
      waveName: row.waveName,
      amount: row.amount,
      status: row.status as AdmissionPaymentStatusFilter,
      transferDate:
        typeof row.transferDate === 'string' ? row.transferDate : null,
      verifiedAt: typeof row.verifiedAt === 'string' ? row.verifiedAt : null,
      bankAccount,
    }
  }

  private parseBankAccount(
    value: unknown,
  ): AdmissionPaymentBankAccountRef | null {
    if (value === undefined || value === null) return null
    if (
      !isRecord(value) ||
      typeof value.id !== 'string' ||
      typeof value.bankName !== 'string' ||
      typeof value.accountNumber !== 'string' ||
      typeof value.accountHolder !== 'string'
    ) {
      return this.client.malformed(ADMISSION_URL_KEY)
    }
    return {
      id: value.id,
      bankName: value.bankName,
      accountNumber: value.accountNumber,
      accountHolder: value.accountHolder,
    }
  }
}
