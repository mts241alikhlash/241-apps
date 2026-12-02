import { Global, Module } from '@nestjs/common'
import { HttpStudentBiodataAdapter } from './http-student-biodata.adapter.js'
import { IStudentBiodataPort } from './student-biodata.port.js'

@Global()
@Module({
  providers: [
    { provide: IStudentBiodataPort, useClass: HttpStudentBiodataAdapter },
  ],
  exports: [IStudentBiodataPort],
})
export class StudentBiodataModule {}
