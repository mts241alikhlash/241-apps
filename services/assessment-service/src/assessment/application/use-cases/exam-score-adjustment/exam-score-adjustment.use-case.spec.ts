import { BadRequestException, ForbiddenException } from '@nestjs/common'
import { describe, expect, it, vi } from 'vitest'
import { ExamScoreAdjustmentUseCase } from './exam-score-adjustment.use-case.js'

const scope = {
  classroomId: 'c-1',
  subjectId: 's-1',
  semesterId: 'sem-1',
  examTitle: 'ASAS Fiqih VII',
  eventName: 'ASAS Ganjil 2026/2027',
  examType: 'FINAL',
}

function build(
  options: { teaches?: boolean; items?: unknown[]; stored?: unknown[] } = {},
) {
  const items = {
    findAllByTeachingAssignment: vi.fn().mockResolvedValue(options.items ?? []),
    create: vi.fn().mockResolvedValue({ id: 'item-new' }),
    update: vi.fn().mockResolvedValue(undefined),
  }
  const scores = {
    listAdjustments: vi
      .fn()
      .mockResolvedValue([
        { enrollmentId: 'e-1', originalScore: 60, adjustedScore: 80 },
      ]),
    saveAdjustments: vi.fn().mockResolvedValue(undefined),
  }
  const useCase = new ExamScoreAdjustmentUseCase(
    { findTeachingAssignmentId: vi.fn().mockResolvedValue('ta-1') } as never,
    { findEmployeeIdByUserId: vi.fn().mockResolvedValue('emp-1') } as never,
    {
      teachesTeachingAssignment: vi
        .fn()
        .mockResolvedValue(options.teaches ?? true),
    } as never,
    {
      listByClassroom: vi.fn().mockResolvedValue([
        { id: 'e-1', studentId: 'st-1' },
        { id: 'e-2', studentId: 'st-2' },
      ]),
    } as never,
    items as never,
    scores as never,
    {
      findForClassSubject: vi.fn().mockResolvedValue(options.stored ?? []),
    } as never,
    { ensureClassroomUnlocked: vi.fn().mockResolvedValue(undefined) } as never,
  )
  return { useCase, items, scores }
}

const teacher = { id: 'u-1', permissions: [] }

describe('ExamScoreAdjustmentUseCase', () => {
  it('saves adjusted scores on the item named after the exam period, creating it when missing', async () => {
    const { useCase, items, scores } = build()

    await useCase.save(teacher, scope, [
      { studentId: 'st-2', adjustedScore: 78 },
      { studentId: 'st-1', adjustedScore: null },
    ])

    expect(items.create).toHaveBeenCalledWith(
      expect.objectContaining({
        teachingAssignmentId: 'ta-1',
        name: 'ASAS Ganjil 2026/2027',
        type: 'FINAL',
      }),
    )
    expect(scores.saveAdjustments).toHaveBeenCalledWith(
      'item-new',
      [
        { enrollmentId: 'e-2', adjustedScore: 78 },
        { enrollmentId: 'e-1', adjustedScore: null },
      ],
      'u-1',
    )
  })

  it('reuses the item exam-service already filled', async () => {
    const { useCase, items, scores } = build({
      items: [
        { id: 'item-asas', name: 'asas ganjil 2026/2027', type: 'FINAL' },
      ],
    })

    await useCase.save(teacher, scope, [
      { studentId: 'st-1', adjustedScore: 90 },
    ])

    expect(items.create).not.toHaveBeenCalled()
    expect(scores.saveAdjustments).toHaveBeenCalledWith(
      'item-asas',
      [{ enrollmentId: 'e-1', adjustedScore: 90 }],
      'u-1',
    )
  })

  it('follows the period name assessment stored, not the one an old page sends', async () => {
    const { useCase, items, scores } = build({
      stored: [
        { eventName: 'Asesmen Sumatif Akhir Semester', examType: 'FINAL' },
      ],
      items: [
        {
          id: 'item-asas',
          name: 'Asesmen Sumatif Akhir Semester',
          type: 'FINAL',
        },
      ],
    })

    await useCase.save(teacher, scope, [
      { studentId: 'st-1', adjustedScore: 65 },
    ])

    expect(items.create).not.toHaveBeenCalled()
    expect(scores.saveAdjustments).toHaveBeenCalledWith(
      'item-asas',
      [{ enrollmentId: 'e-1', adjustedScore: 65 }],
      'u-1',
    )
  })

  it('finds the item by the stored period id after the period is renamed', async () => {
    const { useCase, items, scores } = build({
      stored: [
        {
          eventId: 'ev-1',
          eventName: 'Asesmen Sumatif Akhir Semester',
          examType: 'FINAL',
        },
      ],
      items: [
        {
          id: 'item-asas',
          name: 'Ujian Akhir Semester Ganjil 2026/2027',
          type: 'FINAL',
          examEventId: 'ev-1',
        },
      ],
    })

    await useCase.save(teacher, scope, [
      { studentId: 'st-1', adjustedScore: 70 },
    ])

    expect(items.create).not.toHaveBeenCalled()
    expect(scores.saveAdjustments).toHaveBeenCalledWith(
      'item-asas',
      [{ enrollmentId: 'e-1', adjustedScore: 70 }],
      'u-1',
    )
  })

  it('creates a missing item already linked to the stored period id', async () => {
    const { useCase, items } = build({
      stored: [
        {
          eventId: 'ev-1',
          eventName: 'Asesmen Sumatif Akhir Semester',
          examType: 'FINAL',
        },
      ],
    })

    await useCase.save(teacher, scope, [
      { studentId: 'st-1', adjustedScore: 70 },
    ])

    expect(items.create).toHaveBeenCalledWith(
      expect.objectContaining({
        name: 'Asesmen Sumatif Akhir Semester',
        type: 'FINAL',
        examEventId: 'ev-1',
      }),
    )
  })

  it('refuses a teacher of another class unless they manage every score', async () => {
    const { useCase, scores } = build({ teaches: false })

    await expect(
      useCase.save(teacher, scope, [{ studentId: 'st-1', adjustedScore: 90 }]),
    ).rejects.toBeInstanceOf(ForbiddenException)

    await useCase.save(
      { id: 'u-2', permissions: ['student-scores.manage'] },
      scope,
      [{ studentId: 'st-1', adjustedScore: 90 }],
    )
    expect(scores.saveAdjustments).toHaveBeenCalledOnce()
  })

  it('refuses a student outside the class', async () => {
    const { useCase } = build()

    await expect(
      useCase.save(teacher, scope, [{ studentId: 'st-9', adjustedScore: 90 }]),
    ).rejects.toBeInstanceOf(BadRequestException)
  })

  it('lists every student of the class with the original and adjusted score', async () => {
    const { useCase } = build({
      teaches: false,
      items: [
        { id: 'item-asas', name: 'ASAS Ganjil 2026/2027', type: 'FINAL' },
      ],
    })

    const result = await useCase.list(
      { id: 'u-3', permissions: ['exam-scores.read-all'] },
      scope,
    )

    expect(result).toEqual({
      canEdit: false,
      rows: [
        {
          enrollmentId: 'e-1',
          studentId: 'st-1',
          originalScore: 60,
          adjustedScore: 80,
        },
        {
          enrollmentId: 'e-2',
          studentId: 'st-2',
          originalScore: null,
          adjustedScore: null,
        },
      ],
    })
  })
})
