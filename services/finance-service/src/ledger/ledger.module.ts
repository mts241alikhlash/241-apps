import { Module } from '@nestjs/common'
import { ILedgerPort } from './domain/ledger.port.js'
import { PrismaLedgerAdapter } from './infrastructure/prisma-ledger.adapter.js'

@Module({
  providers: [{ provide: ILedgerPort, useClass: PrismaLedgerAdapter }],
  exports: [ILedgerPort],
})
export class LedgerModule {}
