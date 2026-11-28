import { Test, TestingModule } from '@nestjs/testing'
import type { AuthenticatedUser } from '@mts241alikhlash/nest-core/types'
import { ExamItemImportUseCase } from '../../application/use-cases/exam-item-import/exam-item-import.use-case.js'
import { ExamItemImportController } from './exam-item-import.controller.js'

const user = {
  id: 'user-1',
  roles: ['TEACHER'],
  permissions: [],
} as unknown as AuthenticatedUser

describe('ExamItemImportController', () => {
  let controller: ExamItemImportController
  const useCase = {
    listTitles: vi.fn().mockResolvedValue(['ASAS']),
    preview: vi.fn().mockResolvedValue({}),
    apply: vi.fn().mockResolvedValue({}),
  }

  beforeEach(async () => {
    vi.clearAllMocks()
    const module: TestingModule = await Test.createTestingModule({
      controllers: [ExamItemImportController],
      providers: [{ provide: ExamItemImportUseCase, useValue: useCase }],
    }).compile()
    controller = module.get(ExamItemImportController)
  })

  it('lists titles for the caller as an actor', async () => {
    await expect(
      controller.titles({ teachingAssignmentId: 'ta-1' }, user),
    ).resolves.toEqual({ titles: ['ASAS'] })
    expect(useCase.listTitles).toHaveBeenCalledWith('ta-1', {
      userId: 'user-1',
      manageAll: false,
    })
  })

  it('previews and applies with the exam title and the actor', async () => {
    await controller.preview(
      { teachingAssignmentId: 'ta-1', examTitle: 'ASAS' },
      user,
    )
    await controller.apply(
      { teachingAssignmentId: 'ta-1', examTitle: 'ASAS' },
      user,
    )
    expect(useCase.preview).toHaveBeenCalledWith('ta-1', 'ASAS', {
      userId: 'user-1',
      manageAll: false,
    })
    expect(useCase.apply).toHaveBeenCalledWith('ta-1', 'ASAS', {
      userId: 'user-1',
      manageAll: false,
    })
  })
})
