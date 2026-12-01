import { Module } from '@nestjs/common'
import { ExtracurricularUseCases } from './application/extracurricular.use-cases.js'
import { ExtracurricularInternalController } from './presentation/http/extracurricular-internal.controller.js'
import { ExtracurricularController } from './presentation/http/extracurricular.controller.js'

@Module({
  controllers: [ExtracurricularInternalController, ExtracurricularController],
  providers: [ExtracurricularUseCases],
})
export class ExtracurricularModule {}
