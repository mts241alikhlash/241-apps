import { Module } from '@nestjs/common'
import { AssessmentModule } from '../assessment/assessment.module.js'
import { AttendanceModule } from '../attendance/attendance.module.js'
import { HomeroomAccessService } from '../homeroom/application/services/homeroom-access.service.js'
import { IHomeroomRecordRepository } from '../homeroom/domain/repositories/homeroom-record.repository.js'
import { PrismaHomeroomRecordRepository } from '../homeroom/infrastructure/persistence/prisma/prisma-homeroom-record.repository.js'
import { PdfService } from '../report-card/application/services/pdf.service.js'
import { IPersisRaporRepository } from './domain/repositories/persis-rapor.repository.js'
import { PrismaPersisRaporRepository } from './infrastructure/persistence/prisma/prisma-persis-rapor.repository.js'
import {
  GetPersisRaporSettingsUseCase,
  GetSubjectLayoutUseCase,
  SavePersisRaporSettingsUseCase,
  SaveSubjectLayoutUseCase,
} from './application/use-cases/persis-rapor-settings.use-case.js'
import { BuildPersisRaporDataUseCase } from './application/use-cases/build-persis-rapor-data.use-case.js'
import { ExportPersisRaporPdfUseCase } from './application/use-cases/export-persis-rapor-pdf.use-case.js'
import { PersisRaporController } from './presentation/http/persis-rapor.controller.js'

@Module({
  imports: [AssessmentModule, AttendanceModule],
  controllers: [PersisRaporController],
  providers: [
    { provide: IPersisRaporRepository, useClass: PrismaPersisRaporRepository },
    {
      provide: IHomeroomRecordRepository,
      useClass: PrismaHomeroomRecordRepository,
    },
    HomeroomAccessService,
    GetPersisRaporSettingsUseCase,
    SavePersisRaporSettingsUseCase,
    GetSubjectLayoutUseCase,
    SaveSubjectLayoutUseCase,
    BuildPersisRaporDataUseCase,
    PdfService,
    ExportPersisRaporPdfUseCase,
  ],
  exports: [IPersisRaporRepository, GetPersisRaporSettingsUseCase],
})
export class PersisRaporModule {}
