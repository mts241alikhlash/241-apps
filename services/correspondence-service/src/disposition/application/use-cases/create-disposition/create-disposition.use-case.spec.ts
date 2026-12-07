import { BadRequestException, NotFoundException } from '@nestjs/common'
import type { CreateAuditLogUseCase } from '@mts241alikhlash/nest-core/audit-log'
import type { SchoolTimeService } from '@mts241alikhlash/nest-core/time'
import type { IncomingLetterRecord } from '../../../../incoming-letter/domain/entities/incoming-letter.entity.js'
import type { IIncomingLetterRepository } from '../../../../incoming-letter/domain/repositories/incoming-letter.repository.js'
import type { LetterDispositionRecord } from '../../../domain/entities/letter-disposition.entity.js'
import type { ILetterDispositionRepository } from '../../../domain/repositories/letter-disposition.repository.js'
import { CreateDispositionUseCase } from './create-disposition.use-case.js'

const NOW = new Date('2026-12-07T00:00:00.000Z')
const DUE_DATE = new Date('2026-12-10T00:00:00.000Z')
const LETTER_ID = '66666666-6666-4666-8666-666666666666'
const ASSIGNEE_ID = '22222222-2222-4222-8222-222222222222'
const ACTOR_ID = '11111111-1111-4111-8111-111111111111'

const SAMPLE_LETTER: IncomingLetterRecord = {
  id: LETTER_ID,
  agendaYear: 2026,
  agendaNumber: 1,
  originLetterNumber: '001/EXT/2026',
  letterDate: NOW,
  receivedDate: NOW,
  senderName: 'Dinas Pendidikan',
  subject: 'Undangan Rapat',
  urgency: 'NORMAL',
  summary: null,
  fileStorageKey: null,
  fileOriginalName: null,
  fileMimeType: null,
  fileSizeBytes: null,
  createdById: ACTOR_ID,
  updatedById: null,
  createdAt: NOW,
  updatedAt: NOW,
  deletedAt: null,
  dispositions: [],
}

function makeCreatedDisposition(
  overrides?: Partial<LetterDispositionRecord>,
): LetterDispositionRecord {
  return {
    id: '77777777-7777-4777-8777-777777777777',
    incomingLetterId: LETTER_ID,
    assigneeUserId: ASSIGNEE_ID,
    assigneeNameSnapshot: 'Ahmad Fauzi',
    assigneePositionSnapshot: 'Wakamad Kurikulum',
    instruction: 'Hadiri rapat kurikulum',
    dueDate: DUE_DATE,
    status: 'PENDING',
    completionNote: null,
    assignedById: ACTOR_ID,
    updatedById: null,
    completedAt: null,
    createdAt: NOW,
    updatedAt: NOW,
    deletedAt: null,
    ...overrides,
  }
}

describe('CreateDispositionUseCase', () => {
  it('resolves assignee name and position from directory ports, creates disposition, and records audit log', async () => {
    const createRepo = vi.fn().mockResolvedValue(makeCreatedDisposition())
    const auditExecute = vi.fn().mockResolvedValue(undefined)

    const useCase = new CreateDispositionUseCase(
      {
        findById: vi.fn().mockResolvedValue(SAMPLE_LETTER),
      } as unknown as IIncomingLetterRepository,
      { create: createRepo } as unknown as ILetterDispositionRepository,
      {
        listDirectory: vi.fn().mockResolvedValue([
          {
            id: 'emp-1',
            userId: ASSIGNEE_ID,
            nip: '19800101',
            positions: ['Wakamad Kurikulum'],
          },
        ]),
      },
      {
        findByUserIds: vi.fn().mockResolvedValue([
          {
            userId: ASSIGNEE_ID,
            name: 'Ahmad Fauzi',
            gender: 'MALE',
            birthPlace: null,
            birthDate: null,
          },
        ]),
      },
      {
        today: vi.fn().mockReturnValue(DUE_DATE),
      } as unknown as SchoolTimeService,
      { execute: auditExecute } as unknown as CreateAuditLogUseCase,
    )

    const created = await useCase.execute({
      incomingLetterId: LETTER_ID,
      actorId: ACTOR_ID,
      assigneeUserId: ASSIGNEE_ID,
      instruction: '  Hadiri rapat kurikulum  ',
      dueDate: '2026-12-10',
    })

    expect(created.assigneeNameSnapshot).toBe('Ahmad Fauzi')
    expect(createRepo).toHaveBeenCalledWith({
      incomingLetterId: LETTER_ID,
      assigneeUserId: ASSIGNEE_ID,
      assigneeNameSnapshot: 'Ahmad Fauzi',
      assigneePositionSnapshot: 'Wakamad Kurikulum',
      instruction: 'Hadiri rapat kurikulum',
      dueDate: DUE_DATE,
      assignedById: ACTOR_ID,
      updatedById: null,
    })
    expect(auditExecute).toHaveBeenCalledWith(
      expect.objectContaining({
        userId: ACTOR_ID,
        action: 'correspondence-dispositions.create',
        resource: 'letter_disposition',
        resourceId: created.id,
      }),
    )
  })

  it('degrades gracefully to manual assigneeName and assigneePosition when directory lookups fail', async () => {
    const createRepo = vi.fn().mockResolvedValue(
      makeCreatedDisposition({
        assigneeNameSnapshot: 'Staf Manual',
        assigneePositionSnapshot: 'Operator',
        dueDate: null,
      }),
    )

    const useCase = new CreateDispositionUseCase(
      {
        findById: vi.fn().mockResolvedValue(SAMPLE_LETTER),
      } as unknown as IIncomingLetterRepository,
      { create: createRepo } as unknown as ILetterDispositionRepository,
      {
        listDirectory: vi.fn().mockRejectedValue(new Error('HR offline')),
      },
      {
        findByUserIds: vi.fn().mockRejectedValue(new Error('Identity offline')),
      },
      { today: vi.fn() } as unknown as SchoolTimeService,
      { execute: vi.fn() } as unknown as CreateAuditLogUseCase,
    )

    const created = await useCase.execute({
      incomingLetterId: LETTER_ID,
      actorId: ACTOR_ID,
      assigneeUserId: ASSIGNEE_ID,
      assigneeName: 'Staf Manual',
      assigneePosition: 'Operator',
      instruction: 'Tindak lanjuti',
      dueDate: null,
    })

    expect(created.assigneeNameSnapshot).toBe('Staf Manual')
    expect(createRepo).toHaveBeenCalledWith(
      expect.objectContaining({
        assigneeNameSnapshot: 'Staf Manual',
        assigneePositionSnapshot: 'Operator',
        dueDate: null,
      }),
    )
  })

  it('throws 404 when parent incoming letter is missing and 400 when neither directory nor manual assigneeName resolves', async () => {
    const missingLetterUseCase = new CreateDispositionUseCase(
      {
        findById: vi.fn().mockResolvedValue(null),
      } as unknown as IIncomingLetterRepository,
      { create: vi.fn() } as unknown as ILetterDispositionRepository,
      { listDirectory: vi.fn() },
      { findByUserIds: vi.fn() },
      { today: vi.fn() } as unknown as SchoolTimeService,
      { execute: vi.fn() } as unknown as CreateAuditLogUseCase,
    )

    await expect(
      missingLetterUseCase.execute({
        incomingLetterId: LETTER_ID,
        actorId: ACTOR_ID,
        assigneeUserId: ASSIGNEE_ID,
        instruction: 'Hadiri rapat',
      }),
    ).rejects.toBeInstanceOf(NotFoundException)

    const unresolvedAssigneeUseCase = new CreateDispositionUseCase(
      {
        findById: vi.fn().mockResolvedValue(SAMPLE_LETTER),
      } as unknown as IIncomingLetterRepository,
      { create: vi.fn() } as unknown as ILetterDispositionRepository,
      {
        listDirectory: vi.fn().mockResolvedValue([]),
      },
      {
        findByUserIds: vi.fn().mockResolvedValue([]),
      },
      { today: vi.fn() } as unknown as SchoolTimeService,
      { execute: vi.fn() } as unknown as CreateAuditLogUseCase,
    )

    await expect(
      unresolvedAssigneeUseCase.execute({
        incomingLetterId: LETTER_ID,
        actorId: ACTOR_ID,
        assigneeUserId: ASSIGNEE_ID,
        instruction: 'Hadiri rapat',
      }),
    ).rejects.toBeInstanceOf(BadRequestException)
  })
})
