import { Global, Module } from '@nestjs/common'
import { ISchoolProfilePort } from './school-profile.port.js'
import { HttpSchoolProfileAdapter } from './http-school-profile.adapter.js'

@Global()
@Module({
  providers: [
    { provide: ISchoolProfilePort, useClass: HttpSchoolProfileAdapter },
  ],
  exports: [ISchoolProfilePort],
})
export class SchoolProfileModule {}
