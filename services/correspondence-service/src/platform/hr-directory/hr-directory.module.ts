import { Module } from '@nestjs/common'
import { IHrDirectoryPort } from './hr-directory.port.js'
import { HttpHrDirectoryAdapter } from './http-hr-directory.adapter.js'

@Module({
  providers: [{ provide: IHrDirectoryPort, useClass: HttpHrDirectoryAdapter }],
  exports: [IHrDirectoryPort],
})
export class HrDirectoryModule {}
