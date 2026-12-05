import type { AdmissionPaymentStatus } from '@mts241alikhlash/nest-core/domain'
import type { Prisma } from '../../../../../generated/prisma/client.js'
import type { PaymentQueueQuery } from '../../../domain/repositories/admission-payment-queue-repository.js'

export const ELIGIBLE_STATUSES = [
  'DRAFT',
  'SUBMITTED',
  'REVISION_NEEDED',
] as const

export function textFilter(search: string | undefined) {
  const text = search?.trim().replace(/[\\%_]/g, '\\$&')
  if (!text) return {}
  return {
    OR: [
      { fullName: { contains: text, mode: 'insensitive' as const } },
      { registrationNumber: { contains: text, mode: 'insensitive' as const } },
    ],
  }
}

export function buildQueueScope(
  query: Pick<PaymentQueueQuery, 'waveId' | 'search'>,
): Prisma.AdmissionPaymentWhereInput {
  return {
    application: {
      is: {
        deletedAt: null,
        ...(query.waveId && { waveId: query.waveId }),
        ...textFilter(query.search),
      },
    },
  }
}

export function buildInternalPaymentsWhere(
  statuses?: AdmissionPaymentStatus[],
): Prisma.AdmissionPaymentWhereInput {
  return {
    application: { is: { deletedAt: null } },
    ...(statuses && statuses.length > 0 && { status: { in: statuses } }),
  }
}
