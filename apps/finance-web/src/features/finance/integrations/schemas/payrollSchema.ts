import { z } from 'zod'

export interface PayrollAllocationDraft {
  fundId: string
  amount: number
}

export function createPayrollPostSchema(options: {
  targetAbsDelta: number
  isNegativeDelta: boolean
}) {
  return z
    .object({
      cashAccountId: z.string().min(1, 'Akun kas wajib dipilih'),
      transactionDate: z.string().min(1, 'Tanggal posting wajib diisi'),
      recoveryAccountCode: z.string().optional(),
      allocations: z
        .array(
          z.object({
            fundId: z.string().min(1, 'Pos dana wajib dipilih'),
            amount: z
              .number('Nominal wajib diisi')
              .int('Nominal harus bilangan bulat Rupiah')
              .positive('Nominal alokasi harus lebih dari 0'),
          }),
        )
        .min(1, 'Minimal satu alokasi pos diperlukan'),
    })
    .superRefine((val, ctx) => {
      const seenFunds = new Set<string>()
      let sum = 0
      val.allocations.forEach((line, index) => {
        sum += line.amount
        if (seenFunds.has(line.fundId)) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            path: ['allocations', index, 'fundId'],
            message: 'Pos dana tidak boleh duplikat pada alokasi gaji',
          })
        }
        seenFunds.add(line.fundId)
      })
      if (sum !== options.targetAbsDelta) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['allocations'],
          message: 'Total alokasi pos harus sama persis dengan selisih bersih',
        })
      }
      if (options.isNegativeDelta && !val.recoveryAccountCode?.trim()) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['recoveryAccountCode'],
          message: 'Akun pemulihan wajib dipilih untuk koreksi turun gaji',
        })
      }
    })
}
