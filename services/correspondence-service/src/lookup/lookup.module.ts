import { Module } from '@nestjs/common'
import { AcademicLookupModule } from '../platform/academic-lookup/academic-lookup.module.js'
import { HrDirectoryModule } from '../platform/hr-directory/hr-directory.module.js'
import { ProfileBatchModule } from '../platform/profile-batch/profile-batch.module.js'
import { SchoolProfileModule } from '../platform/school-profile/school-profile.module.js'
import { StudentDirectoryModule } from '../platform/student-directory/student-directory.module.js'
import { GetLookupContextUseCase } from './application/use-cases/get-context/get-context.use-case.js'
import { SearchEmployeesUseCase } from './application/use-cases/search-employees/search-employees.use-case.js'
import { SearchStudentsUseCase } from './application/use-cases/search-students/search-students.use-case.js'
import { LookupController } from './presentation/http/lookup.controller.js'

@Module({
  imports: [
    SchoolProfileModule,
    ProfileBatchModule,
    AcademicLookupModule,
    HrDirectoryModule,
    StudentDirectoryModule,
  ],
  controllers: [LookupController],
  providers: [
    GetLookupContextUseCase,
    SearchStudentsUseCase,
    SearchEmployeesUseCase,
  ],
})
export class LookupModule {}
