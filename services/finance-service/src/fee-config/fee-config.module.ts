import { Module } from '@nestjs/common'
import {
  HttpAuditLogAdapter,
  IAuditLogPort,
} from '@mts241alikhlash/nest-core/audit-log'
import { AccountModule } from '../account/account.module.js'
import { FundModule } from '../fund/fund.module.js'
import { AdmissionLookupModule } from '../platform/admission-lookup/admission-lookup.module.js'
import { CreateConcessionUseCase } from './application/use-cases/create-concession/create-concession.use-case.js'
import { CreateFeePackageUseCase } from './application/use-cases/create-fee-package/create-fee-package.use-case.js'
import { CreateFeeTypeUseCase } from './application/use-cases/create-fee-type/create-fee-type.use-case.js'
import { ListConcessionsUseCase } from './application/use-cases/list-concessions/list-concessions.use-case.js'
import { ListFeePackagesUseCase } from './application/use-cases/list-fee-packages/list-fee-packages.use-case.js'
import { ListFeeTypesUseCase } from './application/use-cases/list-fee-types/list-fee-types.use-case.js'
import { UpdateConcessionUseCase } from './application/use-cases/update-concession/update-concession.use-case.js'
import { UpdateFeePackageUseCase } from './application/use-cases/update-fee-package/update-fee-package.use-case.js'
import { UpdateFeeTypeUseCase } from './application/use-cases/update-fee-type/update-fee-type.use-case.js'
import { IFeeConfigRepository } from './domain/repositories/fee-config.repository.js'
import { PrismaFeeConfigRepository } from './infrastructure/persistence/prisma/prisma-fee-config.repository.js'
import { FeePackageController } from './presentation/http/fee-package.controller.js'
import { FeeTypeController } from './presentation/http/fee-type.controller.js'
import { StudentFeeConcessionController } from './presentation/http/student-fee-concession.controller.js'

@Module({
  imports: [FundModule, AccountModule, AdmissionLookupModule],
  controllers: [
    FeeTypeController,
    FeePackageController,
    StudentFeeConcessionController,
  ],
  providers: [
    { provide: IFeeConfigRepository, useClass: PrismaFeeConfigRepository },
    { provide: IAuditLogPort, useClass: HttpAuditLogAdapter },
    ListFeeTypesUseCase,
    CreateFeeTypeUseCase,
    UpdateFeeTypeUseCase,
    ListFeePackagesUseCase,
    CreateFeePackageUseCase,
    UpdateFeePackageUseCase,
    ListConcessionsUseCase,
    CreateConcessionUseCase,
    UpdateConcessionUseCase,
  ],
  exports: [IFeeConfigRepository],
})
export class FeeConfigModule {}
