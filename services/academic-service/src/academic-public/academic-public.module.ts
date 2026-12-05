import { Module } from '@nestjs/common'
import { GetAcademicPublicSummaryUseCase } from './application/use-cases/get-academic-public-summary/get-academic-public-summary.use-case.js'
import { IAcademicPublicSummaryPort } from './domain/repositories/academic-public-summary.port.js'
import { PrismaAcademicPublicSummaryReadPort } from './infrastructure/persistence/prisma/prisma-academic-public-summary.read-port.js'
import { AcademicPublicInternalController } from './presentation/http/academic-public-internal.controller.js'

@Module({
  controllers: [AcademicPublicInternalController],
  providers: [
    {
      provide: IAcademicPublicSummaryPort,
      useClass: PrismaAcademicPublicSummaryReadPort,
    },
    GetAcademicPublicSummaryUseCase,
  ],
})
export class AcademicPublicModule {}
