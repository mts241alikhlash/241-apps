import { Module } from '@nestjs/common'
import { HttpProfileBatchAdapter } from './http-profile-batch.adapter.js'
import { IProfileBatchPort } from './profile-batch.port.js'

@Module({
  providers: [
    { provide: IProfileBatchPort, useClass: HttpProfileBatchAdapter },
  ],
  exports: [IProfileBatchPort],
})
export class ProfileBatchModule {}
