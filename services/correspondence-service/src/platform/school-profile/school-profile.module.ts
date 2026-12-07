import { Module } from '@nestjs/common'
import { HttpSchoolProfileAdapter } from './http-school-profile.adapter.js'
import { ISchoolProfileLookupPort } from './school-profile.port.js'

@Module({
  providers: [
    { provide: ISchoolProfileLookupPort, useClass: HttpSchoolProfileAdapter },
  ],
  exports: [ISchoolProfileLookupPort],
})
export class SchoolProfileModule {}
