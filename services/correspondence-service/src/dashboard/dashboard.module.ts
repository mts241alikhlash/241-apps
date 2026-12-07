import { Module } from '@nestjs/common'
import { SchoolTimeModule } from '@mts241alikhlash/nest-core/time'
import { OutgoingLetterModule } from '../outgoing-letter/outgoing-letter.module.js'
import { GetDashboardUseCase } from './application/use-cases/get-dashboard/get-dashboard.use-case.js'
import { DashboardController } from './presentation/http/dashboard.controller.js'

@Module({
  imports: [SchoolTimeModule, OutgoingLetterModule],
  controllers: [DashboardController],
  providers: [GetDashboardUseCase],
})
export class DashboardModule {}
