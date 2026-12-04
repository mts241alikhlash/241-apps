import { Module } from '@nestjs/common'
import {
  HttpAuditLogAdapter,
  IAuditLogPort,
} from '@mts241alikhlash/nest-core/audit-log'
import { AccountModule } from '../account/account.module.js'
import { FundModule } from '../fund/fund.module.js'
import { LedgerModule } from '../ledger/ledger.module.js'
import { GetJournalUseCase } from './application/use-cases/get-journal/get-journal.use-case.js'
import { ListJournalsUseCase } from './application/use-cases/list-journals/list-journals.use-case.js'
import { PostManualJournalUseCase } from './application/use-cases/post-manual-journal/post-manual-journal.use-case.js'
import { PostOpeningBalanceUseCase } from './application/use-cases/post-opening-balance/post-opening-balance.use-case.js'
import { ReverseJournalUseCase } from './application/use-cases/reverse-journal/reverse-journal.use-case.js'
import { IJournalRepository } from './domain/repositories/journal.repository.js'
import { PrismaJournalRepository } from './infrastructure/persistence/prisma/prisma-journal.repository.js'
import { JournalController } from './presentation/http/journal.controller.js'

@Module({
  imports: [LedgerModule, AccountModule, FundModule],
  controllers: [JournalController],
  providers: [
    { provide: IJournalRepository, useClass: PrismaJournalRepository },
    { provide: IAuditLogPort, useClass: HttpAuditLogAdapter },
    ListJournalsUseCase,
    GetJournalUseCase,
    PostManualJournalUseCase,
    PostOpeningBalanceUseCase,
    ReverseJournalUseCase,
  ],
  exports: [IJournalRepository],
})
export class JournalModule {}
