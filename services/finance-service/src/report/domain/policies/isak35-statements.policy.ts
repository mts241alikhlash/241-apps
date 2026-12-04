import type {
  AccountType,
  FundRestriction,
  JournalSourceType,
  NormalBalance,
} from '../../../shared/domain/enums.js'
import type {
  ActivityLineRow,
  ActivityReport,
  BalanceSheetAccountRow,
  BalanceSheetReport,
  TriColumnCents,
} from '../entities/report.entity.js'

export interface RawRestrictedAccountAggregate {
  accountId: string
  accountCode: string
  accountName: string
  accountType: AccountType
  normalBalance: NormalBalance
  restriction: FundRestriction
  debitCents: bigint
  creditCents: bigint
}

export interface RawActivityAggregate extends RawRestrictedAccountAggregate {
  effectiveSourceType: JournalSourceType
}

function zeroTri(): TriColumnCents {
  return { unrestrictedCents: 0n, restrictedCents: 0n, totalCents: 0n }
}

function addTri(a: TriColumnCents, b: TriColumnCents): TriColumnCents {
  return {
    unrestrictedCents: a.unrestrictedCents + b.unrestrictedCents,
    restrictedCents: a.restrictedCents + b.restrictedCents,
    totalCents: a.totalCents + b.totalCents,
  }
}

function subTri(a: TriColumnCents, b: TriColumnCents): TriColumnCents {
  return {
    unrestrictedCents: a.unrestrictedCents - b.unrestrictedCents,
    restrictedCents: a.restrictedCents - b.restrictedCents,
    totalCents: a.totalCents - b.totalCents,
  }
}

function accumulateAccountRow(
  map: Map<string, ActivityLineRow>,
  agg: {
    accountId: string
    accountCode: string
    accountName: string
    restriction: FundRestriction
  },
  amountCents: bigint,
): void {
  const existing = map.get(agg.accountId) ?? {
    accountId: agg.accountId,
    accountCode: agg.accountCode,
    accountName: agg.accountName,
    unrestrictedCents: 0n,
    restrictedCents: 0n,
    totalCents: 0n,
  }
  if (agg.restriction === 'RESTRICTED') {
    existing.restrictedCents += amountCents
  } else {
    existing.unrestrictedCents += amountCents
  }
  existing.totalCents = existing.unrestrictedCents + existing.restrictedCents
  map.set(agg.accountId, existing)
}

function sortedAccountRows<T extends { accountCode: string }>(
  map: Map<string, T>,
): T[] {
  return [...map.values()].sort((left, right) =>
    left.accountCode.localeCompare(right.accountCode),
  )
}

function sumTriRows(rows: readonly TriColumnCents[]): TriColumnCents {
  return rows.reduce((acc, row) => addTri(acc, row), zeroTri())
}

export function buildActivityReport(input: {
  fromDate: Date
  toDate: Date
  beginningNetAssets: { unrestrictedCents: bigint; restrictedCents: bigint }
  aggregates: readonly RawActivityAggregate[]
}): ActivityReport {
  const revenueMap = new Map<string, ActivityLineRow>()
  const contraRevenueMap = new Map<string, ActivityLineRow>()
  const expenseMap = new Map<string, ActivityLineRow>()
  let netAssetReclassification = zeroTri()
  let netAssetOtherChanges = zeroTri()

  for (const agg of input.aggregates) {
    if (agg.accountType === 'REVENUE' && agg.normalBalance === 'CREDIT') {
      accumulateAccountRow(revenueMap, agg, agg.creditCents - agg.debitCents)
    } else if (agg.accountType === 'REVENUE' && agg.normalBalance === 'DEBIT') {
      accumulateAccountRow(
        contraRevenueMap,
        agg,
        agg.debitCents - agg.creditCents,
      )
    } else if (agg.accountType === 'EXPENSE') {
      accumulateAccountRow(expenseMap, agg, agg.debitCents - agg.creditCents)
    } else if (agg.accountType === 'NET_ASSET') {
      const delta = agg.creditCents - agg.debitCents
      const tri: TriColumnCents =
        agg.restriction === 'RESTRICTED'
          ? { unrestrictedCents: 0n, restrictedCents: delta, totalCents: delta }
          : { unrestrictedCents: delta, restrictedCents: 0n, totalCents: delta }
      if (agg.effectiveSourceType === 'FUND_TRANSFER') {
        netAssetReclassification = addTri(netAssetReclassification, tri)
      } else {
        netAssetOtherChanges = addTri(netAssetOtherChanges, tri)
      }
    }
  }

  const revenues = sortedAccountRows(revenueMap)
  const contraRevenues = sortedAccountRows(contraRevenueMap)
  const expenses = sortedAccountRows(expenseMap)

  const totalRevenue = sumTriRows(revenues)
  const totalContraRevenue = sumTriRows(contraRevenues)
  const netRevenue = subTri(totalRevenue, totalContraRevenue)
  const totalExpense = sumTriRows(expenses)
  const surplusDeficit = subTri(netRevenue, totalExpense)
  const changeInNetAssets = addTri(
    addTri(surplusDeficit, netAssetReclassification),
    netAssetOtherChanges,
  )

  const beginningNetAssets: TriColumnCents = {
    unrestrictedCents: input.beginningNetAssets.unrestrictedCents,
    restrictedCents: input.beginningNetAssets.restrictedCents,
    totalCents:
      input.beginningNetAssets.unrestrictedCents +
      input.beginningNetAssets.restrictedCents,
  }

  return {
    fromDate: input.fromDate,
    toDate: input.toDate,
    revenues,
    contraRevenues,
    expenses,
    totalRevenue,
    totalContraRevenue,
    netRevenue,
    totalExpense,
    surplusDeficit,
    netAssetReclassification,
    netAssetOtherChanges,
    changeInNetAssets,
    beginningNetAssets,
    endingNetAssets: addTri(beginningNetAssets, changeInNetAssets),
  }
}

export function buildBalanceSheetReport(input: {
  asOfDate: Date
  aggregates: readonly RawRestrictedAccountAggregate[]
}): BalanceSheetReport {
  const assetMap = new Map<string, BalanceSheetAccountRow>()
  const liabilityMap = new Map<string, BalanceSheetAccountRow>()
  const netAssetMap = new Map<string, BalanceSheetAccountRow>()
  let accRevenue = zeroTri()
  let accContraRevenue = zeroTri()
  let accExpense = zeroTri()

  for (const agg of input.aggregates) {
    const dc = agg.debitCents - agg.creditCents
    const cd = agg.creditCents - agg.debitCents
    const makeTri = (val: bigint): TriColumnCents =>
      agg.restriction === 'RESTRICTED'
        ? { unrestrictedCents: 0n, restrictedCents: val, totalCents: val }
        : { unrestrictedCents: val, restrictedCents: 0n, totalCents: val }

    if (agg.accountType === 'ASSET') {
      accumulateAccountRow(assetMap, agg, dc)
    } else if (agg.accountType === 'LIABILITY') {
      accumulateAccountRow(liabilityMap, agg, cd)
    } else if (agg.accountType === 'NET_ASSET') {
      accumulateAccountRow(netAssetMap, agg, cd)
    } else if (
      agg.accountType === 'REVENUE' &&
      agg.normalBalance === 'CREDIT'
    ) {
      accRevenue = addTri(accRevenue, makeTri(cd))
    } else if (agg.accountType === 'REVENUE' && agg.normalBalance === 'DEBIT') {
      accContraRevenue = addTri(accContraRevenue, makeTri(dc))
    } else if (agg.accountType === 'EXPENSE') {
      accExpense = addTri(accExpense, makeTri(dc))
    }
  }

  const assetItems = sortedAccountRows(assetMap)
  const liabilityItems = sortedAccountRows(liabilityMap)
  const netAssetItems = sortedAccountRows(netAssetMap)

  const assets = sumTriRows(assetItems)
  const liabilities = sumTriRows(liabilityItems)
  const recordedNetAssets = sumTriRows(netAssetItems)
  const accumulatedSurplus = subTri(
    subTri(accRevenue, accContraRevenue),
    accExpense,
  )
  const netAssets = addTri(recordedNetAssets, accumulatedSurplus)
  const liabilitiesAndNetAssets = addTri(liabilities, netAssets)

  const isBalanced =
    assets.unrestrictedCents === liabilitiesAndNetAssets.unrestrictedCents &&
    assets.restrictedCents === liabilitiesAndNetAssets.restrictedCents &&
    assets.totalCents === liabilitiesAndNetAssets.totalCents

  return {
    asOfDate: input.asOfDate,
    assetItems,
    liabilityItems,
    netAssetItems,
    accumulatedSurplus,
    totals: {
      assets,
      liabilities,
      netAssets,
      liabilitiesAndNetAssets,
    },
    isBalanced,
  }
}
