import {
  parseRupiahToCents,
  sumCents,
} from '../../../shared/domain/money.policy.js'
import type {
  PayrollRunKindFilter,
  PayrollRunRef,
} from '../../../platform/payroll-runs/payroll-runs.port.js'
import type {
  PayrollRunQueueItem,
  PostedIntegrationJournalRef,
} from '../entities/integration.entity.js'

export const PAYROLL_SOURCE_REF_PREFIX = 'PAYROLL_RUN:'
const PAYROLL_KIND_RANK: Record<PayrollRunKindFilter, number> = {
  ORIGINAL: 0,
  ADJUSTMENT: 1,
}

export function comparePayrollRunOrder(
  a: Pick<PayrollRunRef, 'kind' | 'sequence'>,
  b: Pick<PayrollRunRef, 'kind' | 'sequence'>,
): number {
  const kindDiff = PAYROLL_KIND_RANK[a.kind] - PAYROLL_KIND_RANK[b.kind]
  if (kindDiff !== 0) return kindDiff
  return a.sequence - b.sequence
}

export function payrollSourceRef(runId: string): string {
  return `${PAYROLL_SOURCE_REF_PREFIX}${runId}`
}

export function payrollPeriodAdvisoryLockKey(
  year: number,
  month: number,
): string {
  return `payroll:${year}:${month}`
}

export function formatPayrollPeriodLabel(year: number, month: number): string {
  return `${year}-${String(month).padStart(2, '0')}`
}

export function buildPayrollRunQueue(
  runs: readonly PayrollRunRef[],
  postedBySourceRef: ReadonlyMap<string, PostedIntegrationJournalRef>,
): PayrollRunQueueItem[] {
  const byPeriod = new Map<string, PayrollRunRef[]>()
  for (const run of runs) {
    const key = formatPayrollPeriodLabel(run.year, run.month)
    const bucket = byPeriod.get(key)
    if (bucket) {
      bucket.push(run)
    } else {
      byPeriod.set(key, [run])
    }
  }

  const items: PayrollRunQueueItem[] = []
  for (const periodRuns of byPeriod.values()) {
    const highestRun = periodRuns.reduce((best, candidate) =>
      comparePayrollRunOrder(candidate, best) > 0 ? candidate : best,
    )
    const postedNetCents = sumCents(
      periodRuns
        .map((run) => postedBySourceRef.get(payrollSourceRef(run.id)))
        .filter((entry): entry is PostedIntegrationJournalRef => Boolean(entry))
        .map((entry) => entry.cashNetOutflowCents),
    )

    for (const run of periodRuns) {
      const runNetCents = parseRupiahToCents(run.totals.net)
      const imported = postedBySourceRef.get(payrollSourceRef(run.id))
      items.push({
        id: run.id,
        year: run.year,
        month: run.month,
        kind: run.kind,
        sequence: run.sequence,
        status: run.status,
        note: run.note,
        approvedAt: run.approvedAt,
        createdAt: run.createdAt,
        totals: run.totals,
        postedNetCents,
        deltaNetCents: runNetCents - postedNetCents,
        superseded: comparePayrollRunOrder(highestRun, run) > 0,
        importedJournalId: imported?.id ?? null,
        importedEntryNumber: imported?.entryNumber ?? null,
      })
    }
  }

  return items.sort((a, b) => {
    if (a.year !== b.year) return b.year - a.year
    if (a.month !== b.month) return b.month - a.month
    return comparePayrollRunOrder(b, a)
  })
}
