import { BadRequestException, ConflictException } from '@nestjs/common'
import type { IAuditLogPort } from '@mts241alikhlash/nest-core/audit-log'
import type {
  ILedgerPort,
  LedgerTx,
} from '../../../../ledger/domain/ledger.port.js'
import type {
  CashierDepositRecord,
  DepositCandidateSourceRecord,
} from '../../../domain/entities/cashier-deposit.entity.js'
import type {
  CreateCashierDepositRepoInput,
  ICashierDepositRepository,
} from '../../../domain/repositories/cashier-deposit.repository.js'
import { CreateCashierDepositUseCase } from './create-cashier-deposit.use-case.js'

const NOW = new Date('2026-12-07T00:00:00.000Z')

function makeCandidate(
  overrides: Partial<DepositCandidateSourceRecord> = {},
): DepositCandidateSourceRecord {
  return {
    sourceType: 'BILL_PAYMENT',
    sourceId: 'pay-1',
    documentNumber: 'KWT-202612-0001',
    sourceStatus: 'POSTED',
    cashAccountType: 'CASH',
    paymentMethod: 'CASH',
    savingsType: null,
    cashDirection: null,
    amountCents: 150_000_00n,
    activeDepositId: null,
    ...overrides,
  }
}

function createHarness(candidates: DepositCandidateSourceRecord[]) {
  const tx = { $executeRaw: vi.fn() } as unknown as LedgerTx
  const ledger: ILedgerPort = {
    withTransaction: vi.fn((fn) => fn(tx)),
    postJournal: vi.fn(),
    reverseJournal: vi.fn(),
    assertOpenPeriod: vi.fn(),
    getBalancesSnapshot: vi.fn(),
    nextDocumentNumber: vi.fn().mockResolvedValue('STR-202612-0001'),
  }
  const repo: ICashierDepositRepository = {
    findUnremittedCashReceipts: vi.fn(),
    findPaginated: vi.fn(),
    findById: vi.fn(),
    findByIdForUpdate: vi.fn(),
    lockCandidateSources: vi.fn().mockResolvedValue(candidates),
    createDraft: vi.fn(
      (input: CreateCashierDepositRepoInput): Promise<CashierDepositRecord> =>
        Promise.resolve({
          id: input.id,
          depositNumber: input.depositNumber,
          depositDate: input.depositDate,
          submittedBy: input.submittedBy,
          submittedAt: null,
          receivedBy: null,
          receivedAt: null,
          totalAmountCents: input.totalAmountCents,
          status: 'DRAFT',
          note: input.note,
          rejectionReason: null,
          createdAt: NOW,
          updatedAt: NOW,
          items: input.items.map((item) => ({
            id: item.id,
            depositId: input.id,
            sourceType: item.sourceType,
            sourceId: item.sourceId,
            documentNumber:
              item.sourceType === 'BILL_PAYMENT'
                ? 'KWT-202612-0001'
                : item.sourceType === 'SAVINGS_DEPOSIT'
                  ? 'TAB-202612-0001'
                  : 'BKM-202612-0001',
            transactionDate: NOW,
            description: 'Penerimaan tunai',
            counterpartyUserId:
              item.sourceType === 'CASH_INFLOW' ? null : 'stu-1',
            counterpartyName: 'Ahmad',
            counterpartyCode: '241001',
            sourceStatus:
              item.sourceType === 'CASH_INFLOW' ? 'APPROVED' : 'POSTED',
            amountCents: item.amountCents,
            isActive: true,
            createdAt: NOW,
          })),
        }),
    ),
    updateDraft: vi.fn(),
    markSubmitted: vi.fn(),
    markReceived: vi.fn(),
    markRejected: vi.fn(),
  }
  const auditLog: IAuditLogPort = {
    create: vi.fn().mockResolvedValue(undefined),
  }
  return {
    useCase: new CreateCashierDepositUseCase(ledger, repo, auditLog),
    ledger,
    repo,
    auditLog,
  }
}

describe('CreateCashierDepositUseCase', () => {
  it('creates DRAFT deposit combining BILL_PAYMENT, SAVINGS_DEPOSIT, and CASH_INFLOW and deduplicates items', async () => {
    const { useCase, ledger, repo } = createHarness([
      makeCandidate({
        sourceType: 'BILL_PAYMENT',
        sourceId: 'pay-1',
        documentNumber: 'KWT-202612-0001',
        amountCents: 150_000_00n,
      }),
      makeCandidate({
        sourceType: 'SAVINGS_DEPOSIT',
        sourceId: 'sav-1',
        documentNumber: 'TAB-202612-0001',
        sourceStatus: 'POSTED',
        cashAccountType: 'CASH',
        paymentMethod: null,
        savingsType: 'DEPOSIT',
        cashDirection: null,
        amountCents: 50_000_00n,
      }),
      makeCandidate({
        sourceType: 'CASH_INFLOW',
        sourceId: 'cash-1',
        documentNumber: 'BKM-202612-0001',
        sourceStatus: 'APPROVED',
        cashAccountType: 'CASH',
        paymentMethod: null,
        savingsType: null,
        cashDirection: 'INFLOW',
        amountCents: 200_000_00n,
      }),
    ])

    const created = await useCase.execute({
      depositDate: NOW,
      items: [
        { sourceType: 'BILL_PAYMENT', sourceId: 'pay-1' },
        { sourceType: 'BILL_PAYMENT', sourceId: 'pay-1' },
        { sourceType: 'SAVINGS_DEPOSIT', sourceId: 'sav-1' },
        { sourceType: 'CASH_INFLOW', sourceId: 'cash-1' },
      ],
      note: 'Setoran harian gabungan',
      actorId: 'tu-1',
    })

    expect(created.depositNumber).toBe('STR-202612-0001')
    expect(created.status).toBe('DRAFT')
    expect(created.totalAmountCents).toBe(400_000_00n)
    expect(created.items).toHaveLength(3)
    expect(ledger.nextDocumentNumber).toHaveBeenCalledWith(
      expect.anything(),
      'STR',
      NOW,
    )
    expect(repo.createDraft).toHaveBeenCalledTimes(1)
  })

  it('rejects empty items with 400', async () => {
    const { useCase } = createHarness([])
    await expect(
      useCase.execute({
        depositDate: NOW,
        items: [],
        actorId: 'tu-1',
      }),
    ).rejects.toThrow(BadRequestException)
  })

  it('rejects invalid payment, bank/withdrawal savings, draft/outflow/bank cash tx, or already-deposited items with 409', async () => {
    const nonCashPayment = createHarness([
      makeCandidate({ sourceId: 'pay-1', paymentMethod: 'TRANSFER' }),
    ])
    await expect(
      nonCashPayment.useCase.execute({
        depositDate: NOW,
        items: [{ sourceType: 'BILL_PAYMENT', sourceId: 'pay-1' }],
        actorId: 'tu-1',
      }),
    ).rejects.toThrow(ConflictException)

    const bankCashMethodPayment = createHarness([
      makeCandidate({
        sourceId: 'pay-bank',
        paymentMethod: 'CASH',
        cashAccountType: 'BANK',
      }),
    ])
    await expect(
      bankCashMethodPayment.useCase.execute({
        depositDate: NOW,
        items: [{ sourceType: 'BILL_PAYMENT', sourceId: 'pay-bank' }],
        actorId: 'tu-1',
      }),
    ).rejects.toThrow(ConflictException)

    const bankSavings = createHarness([
      makeCandidate({
        sourceType: 'SAVINGS_DEPOSIT',
        sourceId: 'sav-1',
        documentNumber: 'TAB-202612-0002',
        cashAccountType: 'BANK',
        paymentMethod: null,
        savingsType: 'DEPOSIT',
      }),
    ])
    await expect(
      bankSavings.useCase.execute({
        depositDate: NOW,
        items: [{ sourceType: 'SAVINGS_DEPOSIT', sourceId: 'sav-1' }],
        actorId: 'tu-1',
      }),
    ).rejects.toThrow(ConflictException)

    const withdrawalSavings = createHarness([
      makeCandidate({
        sourceType: 'SAVINGS_DEPOSIT',
        sourceId: 'sav-2',
        documentNumber: 'TAB-202612-0003',
        cashAccountType: 'CASH',
        paymentMethod: null,
        savingsType: 'WITHDRAWAL',
      }),
    ])
    await expect(
      withdrawalSavings.useCase.execute({
        depositDate: NOW,
        items: [{ sourceType: 'SAVINGS_DEPOSIT', sourceId: 'sav-2' }],
        actorId: 'tu-1',
      }),
    ).rejects.toThrow(ConflictException)

    const outflowCashTx = createHarness([
      makeCandidate({
        sourceType: 'CASH_INFLOW',
        sourceId: 'cash-1',
        documentNumber: 'BKK-202612-0001',
        sourceStatus: 'APPROVED',
        cashAccountType: 'CASH',
        paymentMethod: null,
        cashDirection: 'OUTFLOW',
      }),
    ])
    await expect(
      outflowCashTx.useCase.execute({
        depositDate: NOW,
        items: [{ sourceType: 'CASH_INFLOW', sourceId: 'cash-1' }],
        actorId: 'tu-1',
      }),
    ).rejects.toThrow(ConflictException)

    const draftCashTx = createHarness([
      makeCandidate({
        sourceType: 'CASH_INFLOW',
        sourceId: 'cash-2',
        documentNumber: 'BKM-202612-0002',
        sourceStatus: 'DRAFT',
        cashAccountType: 'CASH',
        paymentMethod: null,
        cashDirection: 'INFLOW',
      }),
    ])
    await expect(
      draftCashTx.useCase.execute({
        depositDate: NOW,
        items: [{ sourceType: 'CASH_INFLOW', sourceId: 'cash-2' }],
        actorId: 'tu-1',
      }),
    ).rejects.toThrow(ConflictException)

    const alreadyIncluded = createHarness([
      makeCandidate({
        sourceType: 'SAVINGS_DEPOSIT',
        sourceId: 'sav-3',
        documentNumber: 'TAB-202612-0004',
        cashAccountType: 'CASH',
        paymentMethod: null,
        savingsType: 'DEPOSIT',
        activeDepositId: 'dep-other',
      }),
    ])
    await expect(
      alreadyIncluded.useCase.execute({
        depositDate: NOW,
        items: [{ sourceType: 'SAVINGS_DEPOSIT', sourceId: 'sav-3' }],
        actorId: 'tu-1',
      }),
    ).rejects.toThrow(ConflictException)
  })
})
