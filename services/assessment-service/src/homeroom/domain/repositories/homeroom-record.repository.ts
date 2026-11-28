import type { HomeroomRecordEntity } from '../homeroom-record.types.js'

export abstract class IHomeroomRecordRepository {
  abstract findByEnrollmentIds(
    enrollmentIds: string[],
  ): Promise<HomeroomRecordEntity[]>
  abstract upsertMany(records: HomeroomRecordEntity[]): Promise<void>
}
