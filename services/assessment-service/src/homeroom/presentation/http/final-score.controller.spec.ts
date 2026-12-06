import 'reflect-metadata'
import { PERMISSIONS_KEY } from '@mts241alikhlash/nest-core/access-control'
import type { FinalScoresUseCase } from '../../application/use-cases/final-scores/final-scores.use-case.js'
import { FinalScoreController } from './final-score.controller.js'

describe('FinalScoreController', () => {
  it('guards saveManual with student-scores.update', () => {
    expect(
      Reflect.getMetadata(
        PERMISSIONS_KEY,
        (FinalScoreController.prototype as unknown as Record<string, object>)
          .saveManual,
      ),
    ).toEqual(['student-scores.update'])
  })

  it('guards submit with student-scores.update', () => {
    expect(
      Reflect.getMetadata(
        PERMISSIONS_KEY,
        (FinalScoreController.prototype as unknown as Record<string, object>)
          .submit,
      ),
    ).toEqual(['student-scores.update'])
  })

  it.each(['classrooms', 'forClassroom'])(
    'guards %s with student-scores.read',
    (method) => {
      expect(
        Reflect.getMetadata(
          PERMISSIONS_KEY,
          (FinalScoreController.prototype as unknown as Record<string, object>)[
            method
          ],
        ),
      ).toEqual(['student-scores.read'])
    },
  )

  it('passes the caller and the asked term to the use case', async () => {
    const forClassroom = vi.fn().mockResolvedValue({
      classroomId: 'cls-1',
      semesterId: 'sem-1',
      subjects: [],
    })
    const controller = new FinalScoreController(
      { forClassroom } as unknown as FinalScoresUseCase,
      {} as never,
      {} as never,
      {} as never,
    )
    const user = { id: 'u1', permissions: [] }

    const res = await controller.forClassroom(user, 'cls-1', {
      semesterId: 'sem-1',
    })

    expect(forClassroom).toHaveBeenCalledWith(user, 'cls-1', 'sem-1')
    expect(res.data.classroomId).toBe('cls-1')
  })
})
