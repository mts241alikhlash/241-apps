import { Global, Module } from '@nestjs/common'
import { HttpPayrollRunsAdapter } from './http-payroll-runs.adapter.js'
import { IPayrollRunsPort } from './payroll-runs.port.js'

@Global()
@Module({
  providers: [{ provide: IPayrollRunsPort, useClass: HttpPayrollRunsAdapter }],
  exports: [IPayrollRunsPort],
})
export class PayrollRunsModule {}
