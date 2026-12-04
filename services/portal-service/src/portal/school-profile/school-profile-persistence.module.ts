import { Module } from '@nestjs/common'
import { ISchoolProfileRepository } from './domain/repositories/school-profile-repository.interface.js'
import { PrismaSchoolProfileRepository } from './infrastructure/persistence/prisma-school-profile.repository.js'

@Module({
  providers: [
    {
      provide: ISchoolProfileRepository,
      useClass: PrismaSchoolProfileRepository,
    },
  ],
  exports: [ISchoolProfileRepository],
})
export class SchoolProfilePersistenceModule {}
