import type {
  AdjustBillPayload,
  BulkSppPayload,
  BulkSppResult,
  IssueBillPayload,
  ListBillsQuery,
  PaginatedResult,
  StudentBillItem,
  VoidBillPayload,
} from '../../shared/types'
import { billsApi } from '../api/billsApi'

export const billsService = {
  list: (query?: ListBillsQuery): Promise<PaginatedResult<StudentBillItem>> =>
    billsApi.list(query),

  getById: (id: string): Promise<StudentBillItem> => billsApi.getById(id),

  issue: (payload: IssueBillPayload): Promise<StudentBillItem> =>
    billsApi.issue(payload),

  bulkSpp: (payload: BulkSppPayload): Promise<BulkSppResult> =>
    billsApi.bulkSpp(payload),

  adjust: (id: string, payload: AdjustBillPayload): Promise<StudentBillItem> =>
    billsApi.adjust(id, payload),

  void: (id: string, payload: VoidBillPayload): Promise<StudentBillItem> =>
    billsApi.void(id, payload),
}
