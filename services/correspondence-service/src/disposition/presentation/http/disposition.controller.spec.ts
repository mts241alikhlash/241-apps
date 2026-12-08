import type { CreateDispositionUseCase } from '../../application/use-cases/create-disposition/create-disposition.use-case.js'
import type { DeleteDispositionUseCase } from '../../application/use-cases/delete-disposition/delete-disposition.use-case.js'
import type { UpdateDispositionUseCase } from '../../application/use-cases/update-disposition/update-disposition.use-case.js'
import type { LetterDispositionRecord } from '../../domain/entities/letter-disposition.entity.js'
import { DispositionController } from './disposition.controller.js'

const ACTOR = { id: '11111111-1111-4111-8111-111111111111' }
const LETTER_ID = '66666666-6666-4666-8666-666666666666'
const DISPOSITION_ID = '77777777-7777-4777-8777-777777777777'
const ASSIGNEE_ID = '22222222-2222-4222-8222-222222222222'
const NOW = new Date('2026-12-07T00:00:00.000Z')

const SAMPLE_DISPOSITION: LetterDispositionRecord = {
  id: DISPOSITION_ID,
  incomingLetterId: LETTER_ID,
  assigneeUserId: ASSIGNEE_ID,
  assigneeNameSnapshot: 'Ahmad',
  assigneePositionSnapshot: 'Wakamad',
  instruction: 'Hadiri rapat',
  dueDate: NOW,
  status: 'PENDING',
  completionNote: null,
  assignedById: ACTOR.id,
  updatedById: null,
  completedAt: null,
  createdAt: NOW,
  updatedAt: NOW,
  deletedAt: null,
}

describe('DispositionController', () => {
  it('delegates create, update, and soft delete and omits deletedAt from DTOs', async () => {
    const createExecute = vi.fn().mockResolvedValue(SAMPLE_DISPOSITION)
    const updateExecute = vi.fn().mockResolvedValue({
      ...SAMPLE_DISPOSITION,
      status: 'DONE' as const,
      completedAt: NOW,
      updatedById: ACTOR.id,
    })
    const deleteExecute = vi.fn().mockResolvedValue(undefined)

    const controller = new DispositionController(
      { execute: createExecute } as unknown as CreateDispositionUseCase,
      { execute: updateExecute } as unknown as UpdateDispositionUseCase,
      { execute: deleteExecute } as unknown as DeleteDispositionUseCase,
    )

    const created = await controller.create(ACTOR, LETTER_ID, {
      assigneeUserId: ASSIGNEE_ID,
      instruction: 'Hadiri rapat',
      dueDate: '2026-12-07',
    })
    expect(created.id).toBe(DISPOSITION_ID)
    expect(created).not.toHaveProperty('deletedAt')
    expect(createExecute).toHaveBeenCalledWith(
      expect.objectContaining({
        incomingLetterId: LETTER_ID,
        actorId: ACTOR.id,
        assigneeUserId: ASSIGNEE_ID,
      }),
    )

    const updated = await controller.update(ACTOR, DISPOSITION_ID, {
      status: 'DONE',
      completionNote: 'Selesai',
    })
    expect(updated.status).toBe('DONE')
    expect(updated).not.toHaveProperty('deletedAt')
    expect(updateExecute).toHaveBeenCalledWith(
      expect.objectContaining({
        id: DISPOSITION_ID,
        actorId: ACTOR.id,
        status: 'DONE',
      }),
    )

    await expect(
      controller.remove(ACTOR, DISPOSITION_ID),
    ).resolves.toBeUndefined()
    expect(deleteExecute).toHaveBeenCalledWith(DISPOSITION_ID, ACTOR.id)
  })
})
