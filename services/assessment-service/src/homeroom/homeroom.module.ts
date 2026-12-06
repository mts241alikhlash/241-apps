import { Module } from '@nestjs/common'
import { AssessmentModule } from '../assessment/assessment.module.js'
import { AttendanceModule } from '../attendance/attendance.module.js'
import { IHomeroomRecordRepository } from './domain/repositories/homeroom-record.repository.js'
import { PrismaHomeroomRecordRepository } from './infrastructure/persistence/prisma/prisma-homeroom-record.repository.js'
import { HomeroomAccessService } from './application/services/homeroom-access.service.js'
import { GetHomeroomDataUseCase } from './application/use-cases/get-homeroom-data/get-homeroom-data.use-case.js'
import { SaveHomeroomDataUseCase } from './application/use-cases/save-homeroom-data/save-homeroom-data.use-case.js'
import { GetLeggerUseCase } from './application/use-cases/get-legger/get-legger.use-case.js'
import { ExportLeggerPdfUseCase } from './application/use-cases/export-legger-pdf/export-legger-pdf.use-case.js'
import { PdfService } from '../report-card/application/services/pdf.service.js'
import { ListHomeroomClassroomsUseCase } from './application/use-cases/list-homeroom-classrooms/list-homeroom-classrooms.use-case.js'
import { FinalScoresUseCase } from './application/use-cases/final-scores/final-scores.use-case.js'
import { ExportFinalScorePdfUseCase } from './application/use-cases/export-final-score-pdf/export-final-score-pdf.use-case.js'
import { SaveManualScoresUseCase } from './application/use-cases/save-manual-scores/save-manual-scores.use-case.js'
import { SubmitScoresUseCase } from './application/use-cases/submit-scores/submit-scores.use-case.js'
import { FinalScoreController } from './presentation/http/final-score.controller.js'
import { HomeroomController } from './presentation/http/homeroom.controller.js'

@Module({
  imports: [AssessmentModule, AttendanceModule],
  controllers: [HomeroomController, FinalScoreController],
  providers: [
    {
      provide: IHomeroomRecordRepository,
      useClass: PrismaHomeroomRecordRepository,
    },
    HomeroomAccessService,
    GetHomeroomDataUseCase,
    SaveHomeroomDataUseCase,
    GetLeggerUseCase,
    ExportLeggerPdfUseCase,
    PdfService,
    ListHomeroomClassroomsUseCase,
    FinalScoresUseCase,
    SaveManualScoresUseCase,
    SubmitScoresUseCase,
    ExportFinalScorePdfUseCase,
  ],
})
export class HomeroomModule {}
