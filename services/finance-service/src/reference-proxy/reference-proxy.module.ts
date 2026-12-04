import { Module } from '@nestjs/common'
import { FinanceReferencesController } from './presentation/finance-references.controller.js'

@Module({
  controllers: [FinanceReferencesController],
})
export class ReferenceProxyModule {}
