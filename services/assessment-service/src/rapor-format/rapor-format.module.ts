import { Module } from '@nestjs/common'
import { AssessmentModule } from '../assessment/assessment.module.js'
import { AttendanceModule } from '../attendance/attendance.module.js'
import { HomeroomAccessService } from '../homeroom/application/services/homeroom-access.service.js'
import { IHomeroomRecordRepository } from '../homeroom/domain/repositories/homeroom-record.repository.js'
import { PrismaHomeroomRecordRepository } from '../homeroom/infrastructure/persistence/prisma/prisma-homeroom-record.repository.js'
import { PdfService } from '../report-card/application/services/pdf.service.js'
import { IRaporFormatRepository } from './domain/repositories/rapor-format.repository.js'
import { PrismaRaporFormatRepository } from './infrastructure/persistence/prisma/prisma-rapor-format.repository.js'
import {
  GetRaporFormatSettingsUseCase,
  GetSubjectLayoutUseCase,
  SaveRaporFormatSettingsUseCase,
  SaveSubjectLayoutUseCase,
} from './application/use-cases/rapor-settings.use-case.js'
import { BuildRaporDataUseCase } from './application/use-cases/build-rapor-data.use-case.js'
import { ExportRaporPdfUseCase } from './application/use-cases/export-rapor-pdf.use-case.js'
import { RaporFormatController } from './presentation/http/rapor-format.controller.js'

@Module({
  imports: [AssessmentModule, AttendanceModule],
  controllers: [RaporFormatController],
  providers: [
    { provide: IRaporFormatRepository, useClass: PrismaRaporFormatRepository },
    {
      provide: IHomeroomRecordRepository,
      useClass: PrismaHomeroomRecordRepository,
    },
    HomeroomAccessService,
    GetRaporFormatSettingsUseCase,
    SaveRaporFormatSettingsUseCase,
    GetSubjectLayoutUseCase,
    SaveSubjectLayoutUseCase,
    BuildRaporDataUseCase,
    PdfService,
    ExportRaporPdfUseCase,
  ],
  exports: [IRaporFormatRepository, GetRaporFormatSettingsUseCase],
})
export class RaporFormatModule {}
