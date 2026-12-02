import { Module } from '@nestjs/common'
import { CocurricularUseCases } from './application/cocurricular.use-cases.js'
import { CocurricularController } from './presentation/http/cocurricular.controller.js'

@Module({
  controllers: [CocurricularController],
  providers: [CocurricularUseCases],
  exports: [CocurricularUseCases],
})
export class CocurricularModule {}
