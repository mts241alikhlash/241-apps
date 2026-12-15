import { Global, Module } from '@nestjs/common'
import { ClassroomLockService } from './classroom-lock.service.js'

@Global()
@Module({
  providers: [ClassroomLockService],
  exports: [ClassroomLockService],
})
export class ClassroomLockModule {}
