import type { LedgerTx } from '../../../ledger/domain/ledger.port.js'
import type { JournalSourceType } from '../../../shared/domain/enums.js'
import type { PostedIntegrationJournalRef } from '../entities/integration.entity.js'

export abstract class IIntegrationJournalRepository {
  abstract findPostedBySourceRefs(
    sourceType: JournalSourceType,
    sourceRefs: readonly string[],
    tx?: LedgerTx,
  ): Promise<PostedIntegrationJournalRef[]>

  abstract acquirePayrollPeriodLock(
    year: number,
    month: number,
    tx: LedgerTx,
  ): Promise<void>
}
