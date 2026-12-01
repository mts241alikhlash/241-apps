import { Module } from '@nestjs/common'
import { ExtracurricularScoreUseCases } from './application/extracurricular.use-cases.js'
import { ExtracurricularScoreController } from './presentation/http/extracurricular.controller.js'

@Module({
  controllers: [ExtracurricularScoreController],
  providers: [ExtracurricularScoreUseCases],
})
export class ExtracurricularModule {}
