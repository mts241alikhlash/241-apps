import { Injectable, Logger } from '@nestjs/common'
import { IHrDirectoryPort } from '../../../../platform/hr-directory/hr-directory.port.js'
import { IProfileBatchPort } from '../../../../platform/profile-batch/profile-batch.port.js'
import {
  DEFAULT_LOOKUP_LIMIT,
  type EmployeeLookupItem,
  type EmployeeLookupResult,
  type SearchLookupInput,
} from '../../../domain/lookup.types.js'

@Injectable()
export class SearchEmployeesUseCase {
  private readonly logger = new Logger(SearchEmployeesUseCase.name)

  constructor(
    private readonly hrDirectory: IHrDirectoryPort,
    private readonly profileBatch: IProfileBatchPort,
  ) {}

  async execute(input: SearchLookupInput): Promise<EmployeeLookupResult> {
    const limit = input.limit ?? DEFAULT_LOOKUP_LIMIT
    const term = input.search?.trim().toLowerCase() ?? ''

    try {
      const employees = await this.hrDirectory.listDirectory()
      if (employees.length === 0) {
        return { items: [], degraded: false }
      }

      const profiles = await this.profileBatch.findByUserIds(
        employees.map((e) => e.userId),
      )
      const profileByUserId = new Map(profiles.map((p) => [p.userId, p]))

      let items: EmployeeLookupItem[] = employees.map((employee) => ({
        id: employee.id,
        userId: employee.userId,
        name: profileByUserId.get(employee.userId)?.name ?? '',
        nip: employee.nip,
        positions: employee.positions,
      }))

      if (term) {
        items = items.filter(
          (item) =>
            item.name.toLowerCase().includes(term) ||
            (item.nip?.toLowerCase().includes(term) ?? false) ||
            item.positions.some((position) =>
              position.toLowerCase().includes(term),
            ),
        )
      }

      items.sort((a, b) => a.name.localeCompare(b.name))
      return {
        items: items.slice(0, limit),
        degraded: false,
      }
    } catch (error: unknown) {
      this.logger.warn(`Employee lookup degraded: ${String(error)}`)
      return { items: [], degraded: true }
    }
  }
}
