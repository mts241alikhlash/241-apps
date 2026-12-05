import { Global, Module } from '@nestjs/common'
import { IAdmissionLookupPort } from './admission-lookup.port.js'
import { HttpAdmissionLookupAdapter } from './http-admission-lookup.adapter.js'

@Global()
@Module({
  providers: [
    { provide: IAdmissionLookupPort, useClass: HttpAdmissionLookupAdapter },
  ],
  exports: [IAdmissionLookupPort],
})
export class AdmissionLookupModule {}
