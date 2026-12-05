import { Global, Module } from '@nestjs/common'
import { HttpStudentLookupAdapter } from './http-student-lookup.adapter.js'
import { IStudentLookupPort } from './student-lookup.port.js'

@Global()
@Module({
  providers: [
    { provide: IStudentLookupPort, useClass: HttpStudentLookupAdapter },
  ],
  exports: [IStudentLookupPort],
})
export class StudentLookupModule {}
