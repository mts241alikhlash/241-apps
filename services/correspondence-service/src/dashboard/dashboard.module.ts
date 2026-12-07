import { Module } from '@nestjs/common'
import { SchoolTimeModule } from '@mts241alikhlash/nest-core/time'
import { DispositionModule } from '../disposition/disposition.module.js'
import { IncomingLetterModule } from '../incoming-letter/incoming-letter.module.js'
import { OutgoingLetterModule } from '../outgoing-letter/outgoing-letter.module.js'
import { GetDashboardUseCase } from './application/use-cases/get-dashboard/get-dashboard.use-case.js'
import { DashboardController } from './presentation/http/dashboard.controller.js'

@Module({
  imports: [
    SchoolTimeModule,
    OutgoingLetterModule,
    IncomingLetterModule,
    DispositionModule,
  ],
  controllers: [DashboardController],
  providers: [GetDashboardUseCase],
})
export class DashboardModule {}
