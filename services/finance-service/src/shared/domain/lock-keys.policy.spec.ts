import {
  buildLedgerLockKeys,
  cashAccountLockKey,
  fundLockKey,
  periodLockKey,
  sortLockKeys,
} from './lock-keys.policy.js'

describe('lock-keys.policy', () => {
  it('deduplicates and sorts lock keys deterministically', () => {
    expect(sortLockKeys(['z', 'a', 'm', 'a'])).toEqual(['a', 'm', 'z'])
  })

  it('produces identical lock ordering regardless of input order', () => {
    const forward = buildLedgerLockKeys({
      period: { year: 2026, month: 8 },
      cashAccountIds: ['cash-b', 'cash-a', 'cash-b'],
      fundIds: ['fund-2', 'fund-1'],
      extraKeys: ['seq:KM:202608'],
    })

    const reversed = buildLedgerLockKeys({
      period: { year: 2026, month: 8 },
      cashAccountIds: ['cash-a', 'cash-b'],
      fundIds: ['fund-1', 'fund-2', 'fund-1'],
      extraKeys: ['seq:KM:202608'],
    })

    expect(forward).toEqual(reversed)
    expect(forward).toEqual([
      cashAccountLockKey('cash-a'),
      cashAccountLockKey('cash-b'),
      fundLockKey('fund-1'),
      fundLockKey('fund-2'),
      periodLockKey(2026, 8),
      'seq:KM:202608',
    ])
  })
})
