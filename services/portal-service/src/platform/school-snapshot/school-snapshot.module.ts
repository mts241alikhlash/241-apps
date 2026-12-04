import { Global, Module } from '@nestjs/common'
import { HttpSchoolSnapshotAdapter } from './http-school-snapshot.adapter.js'
import { ISchoolSnapshotPort } from './school-snapshot.port.js'

@Global()
@Module({
  providers: [
    { provide: ISchoolSnapshotPort, useClass: HttpSchoolSnapshotAdapter },
  ],
  exports: [ISchoolSnapshotPort],
})
export class SchoolSnapshotModule {}
