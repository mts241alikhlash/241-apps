export const ADMISSION_PAYMENT_STATUSES = [
  'UNPAID',
  'PENDING',
  'VERIFIED',
  'REJECTED',
] as const
export type AdmissionPaymentStatusFilter =
  (typeof ADMISSION_PAYMENT_STATUSES)[number]

export interface AdmissionPaymentsQuery {
  statuses?: readonly AdmissionPaymentStatusFilter[]
  limit?: number
}

export interface AdmissionPaymentBankAccountRef {
  id: string
  bankName: string
  accountNumber: string
  accountHolder: string
}

export interface AdmissionPaymentRef {
  paymentId: string
  applicationId: string
  registrationNumber: string
  applicantName: string
  waveName: string
  amount: number
  status: AdmissionPaymentStatusFilter
  transferDate: string | null
  verifiedAt: string | null
  bankAccount: AdmissionPaymentBankAccountRef | null
}

export abstract class IAdmissionPaymentsPort {
  abstract listPayments(
    query?: AdmissionPaymentsQuery,
  ): Promise<AdmissionPaymentRef[]>
}
