import { Module } from '@nestjs/common'
import { ApplicationModule } from '../application/application.module.js'
import { PaymentModule } from '../payment/payment.module.js'
import { AdmissionInternalController } from './admission-internal.controller.js'

@Module({
  imports: [ApplicationModule, PaymentModule],
  controllers: [AdmissionInternalController],
})
export class AdmissionInternalModule {}
