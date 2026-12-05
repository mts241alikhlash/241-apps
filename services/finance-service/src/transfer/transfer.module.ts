import { Module } from '@nestjs/common'
import {
  HttpAuditLogAdapter,
  IAuditLogPort,
} from '@mts241alikhlash/nest-core/audit-log'
import { AccountModule } from '../account/account.module.js'
import { CashAccountModule } from '../cash-account/cash-account.module.js'
import { FundModule } from '../fund/fund.module.js'
import { LedgerModule } from '../ledger/ledger.module.js'
import { CreateCashTransferUseCase } from './application/use-cases/create-cash-transfer/create-cash-transfer.use-case.js'
import { CreateFundTransferUseCase } from './application/use-cases/create-fund-transfer/create-fund-transfer.use-case.js'
import { ListCashTransfersUseCase } from './application/use-cases/list-cash-transfers/list-cash-transfers.use-case.js'
import { ListFundTransfersUseCase } from './application/use-cases/list-fund-transfers/list-fund-transfers.use-case.js'
import { VoidCashTransferUseCase } from './application/use-cases/void-cash-transfer/void-cash-transfer.use-case.js'
import { VoidFundTransferUseCase } from './application/use-cases/void-fund-transfer/void-fund-transfer.use-case.js'
import { ICashTransferRepository } from './domain/repositories/cash-transfer.repository.js'
import { IFundTransferRepository } from './domain/repositories/fund-transfer.repository.js'
import { PrismaCashTransferRepository } from './infrastructure/persistence/prisma/prisma-cash-transfer.repository.js'
import { PrismaFundTransferRepository } from './infrastructure/persistence/prisma/prisma-fund-transfer.repository.js'
import { CashTransferController } from './presentation/http/cash-transfer.controller.js'
import { FundTransferController } from './presentation/http/fund-transfer.controller.js'

@Module({
  imports: [LedgerModule, AccountModule, CashAccountModule, FundModule],
  controllers: [CashTransferController, FundTransferController],
  providers: [
    {
      provide: ICashTransferRepository,
      useClass: PrismaCashTransferRepository,
    },
    {
      provide: IFundTransferRepository,
      useClass: PrismaFundTransferRepository,
    },
    { provide: IAuditLogPort, useClass: HttpAuditLogAdapter },
    ListCashTransfersUseCase,
    CreateCashTransferUseCase,
    VoidCashTransferUseCase,
    ListFundTransfersUseCase,
    CreateFundTransferUseCase,
    VoidFundTransferUseCase,
  ],
  exports: [ICashTransferRepository, IFundTransferRepository],
})
export class TransferModule {}
