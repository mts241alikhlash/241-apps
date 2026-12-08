import { ApiProperty } from '@nestjs/swagger'
import type { DashboardSummary } from '../../../domain/dashboard.types.js'

export class DashboardSummaryResponseDto {
  @ApiProperty({ example: 2026 }) year!: number
  @ApiProperty() outgoingIssuedCount!: number
  @ApiProperty() outgoingDraftCount!: number
  @ApiProperty() outgoingReservedCount!: number
  @ApiProperty() incomingCount!: number
  @ApiProperty() pendingDispositionCount!: number

  static fromDomain(summary: DashboardSummary): DashboardSummaryResponseDto {
    const dto = new DashboardSummaryResponseDto()
    dto.year = summary.year
    dto.outgoingIssuedCount = summary.outgoingIssuedCount
    dto.outgoingDraftCount = summary.outgoingDraftCount
    dto.outgoingReservedCount = summary.outgoingReservedCount
    dto.incomingCount = summary.incomingCount
    dto.pendingDispositionCount = summary.pendingDispositionCount
    return dto
  }
}
