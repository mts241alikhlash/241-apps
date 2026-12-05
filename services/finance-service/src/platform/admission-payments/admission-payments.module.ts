import { Global, Module } from '@nestjs/common'
import { IAdmissionPaymentsPort } from './admission-payments.port.js'
import { HttpAdmissionPaymentsAdapter } from './http-admission-payments.adapter.js'

@Global()
@Module({
  providers: [
    {
      provide: IAdmissionPaymentsPort,
      useClass: HttpAdmissionPaymentsAdapter,
    },
  ],
  exports: [IAdmissionPaymentsPort],
})
export class AdmissionPaymentsModule {}
