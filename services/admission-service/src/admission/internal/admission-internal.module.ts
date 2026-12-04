import { Module } from '@nestjs/common'
import { ApplicationModule } from '../application/application.module.js'
import { AdmissionInternalController } from './admission-internal.controller.js'

@Module({
  imports: [ApplicationModule],
  controllers: [AdmissionInternalController],
})
export class AdmissionInternalModule {}
