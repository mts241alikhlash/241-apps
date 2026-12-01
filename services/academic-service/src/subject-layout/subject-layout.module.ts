import { Module } from '@nestjs/common'
import { SubjectLayoutUseCases } from './application/subject-layout.use-cases.js'
import { SubjectLayoutInternalController } from './presentation/http/subject-layout-internal.controller.js'
import { SubjectLayoutController } from './presentation/http/subject-layout.controller.js'

@Module({
  controllers: [SubjectLayoutInternalController, SubjectLayoutController],
  providers: [SubjectLayoutUseCases],
})
export class SubjectLayoutModule {}
