import { BadRequestException, ForbiddenException } from '@nestjs/common'
import { AssessmentType } from '@mts241alikhlash/nest-core/domain'
import { ExamItemImportUseCase } from './exam-item-import.use-case.js'

const TA = 'ta-1'
const actor = { userId: 'user-1', manageAll: false }

const exam = (
  enrollmentId: string,
  score: number,
  examType: string | null = null,
) => ({
  enrollmentId,
  studentName: enrollmentId,
  score,
  examType,
})

function setup(
  options: {
    rows?: ReturnType<typeof exam>[]
    roster?: string[]
    items?: { id: string; name: string; type: AssessmentType }[]
    teaches?: boolean
  } = {},
) {
  const examScores = {
    findForClassSubject: vi.fn().mockResolvedValue(options.rows ?? []),
    listTitlesForClassSubject: vi.fn(),
  }
  const items = {
    findAllByTeachingAssignment: vi.fn().mockResolvedValue(options.items ?? []),
    create: vi.fn().mockResolvedValue({ id: 'item-new' }),
  }
  const academicLookup = {
    listTeachingAssignments: vi.fn().mockResolvedValue([
      {
        id: TA,
        classroomId: 'cls-1',
        subjectId: 'sub-1',
        semesterId: 'sem-1',
      },
    ]),
  }
  const enrollmentLookup = {
    listByClassroom: vi
      .fn()
      .mockResolvedValue((options.roster ?? []).map((id) => ({ id }))),
  }
  const employeeIdentity = {
    findEmployeeIdByUserId: vi.fn().mockResolvedValue('emp-1'),
  }
  const gradingScope = {
    teachesTeachingAssignment: vi
      .fn()
      .mockResolvedValue(options.teaches ?? true),
  }
  const bulkUpsert = { execute: vi.fn().mockResolvedValue({}) }

  const useCase = new ExamItemImportUseCase(
    examScores as never,
    items as never,
    academicLookup as never,
    enrollmentLookup as never,
    employeeIdentity as never,
    gradingScope as never,
    bulkUpsert as never,
  )
  return { useCase, items, bulkUpsert }
}

describe('ExamItemImportUseCase', () => {
  it('splits the exam rows into matched and unmatched by class roster', async () => {
    const { useCase } = setup({
      rows: [exam('enr-1', 80), exam('enr-2', 60)],
      roster: ['enr-1'],
    })

    const preview = await useCase.preview(TA, 'ASAS Matematika', actor)

    expect(preview.matched).toEqual([
      { enrollmentId: 'enr-1', studentName: 'enr-1', score: 80 },
    ])
    expect(preview.unmatched).toEqual([
      { enrollmentId: 'enr-2', studentName: 'enr-2', score: 60 },
    ])
    expect(preview.itemExists).toBe(false)
  })

  it('creates a FINAL item named after the exam and writes only the matched scores', async () => {
    const { useCase, items, bulkUpsert } = setup({
      rows: [exam('enr-1', 80), exam('enr-2', 60)],
      roster: ['enr-1'],
    })

    const result = await useCase.apply(TA, 'ASAS Matematika', actor)

    expect(items.create).toHaveBeenCalledWith(
      expect.objectContaining({
        name: 'ASAS Matematika',
        type: AssessmentType.FINAL,
        teachingAssignmentId: TA,
      }),
    )
    expect(bulkUpsert.execute).toHaveBeenCalledWith({
      assessmentItemId: 'item-new',
      records: [{ enrollmentId: 'enr-1', score: 80 }],
    })
    expect(result).toEqual({
      assessmentItemId: 'item-new',
      examTitle: 'ASAS Matematika',
      applied: 1,
      unmatched: 1,
    })
  })

  it('creates a MIDTERM item when the scores come from an ASTS period', async () => {
    const { useCase, items } = setup({
      rows: [exam('enr-1', 80, 'MIDTERM')],
      roster: ['enr-1'],
    })

    await useCase.apply(TA, 'ASAS Matematika', actor)

    expect(items.create).toHaveBeenCalledWith(
      expect.objectContaining({ type: AssessmentType.MIDTERM }),
    )
  })

  it('reuses the FINAL item of the same name on a second apply', async () => {
    const { useCase, items } = setup({
      rows: [exam('enr-1', 80)],
      roster: ['enr-1'],
      items: [
        {
          id: 'item-existing',
          name: 'ASAS Matematika',
          type: AssessmentType.FINAL,
        },
      ],
    })

    const result = await useCase.apply(TA, 'ASAS Matematika', actor)

    expect(items.create).not.toHaveBeenCalled()
    expect(result.assessmentItemId).toBe('item-existing')
  })

  it('refuses when the name is taken by an item of another type', async () => {
    const { useCase, bulkUpsert } = setup({
      rows: [exam('enr-1', 80)],
      roster: ['enr-1'],
      items: [
        {
          id: 'item-tugas',
          name: 'ASAS Matematika',
          type: AssessmentType.ASSIGNMENT,
        },
      ],
    })

    await expect(useCase.apply(TA, 'ASAS Matematika', actor)).rejects.toThrow(
      BadRequestException,
    )
    expect(bulkUpsert.execute).not.toHaveBeenCalled()
  })

  it('refuses a teacher who does not teach the assignment', async () => {
    const { useCase } = setup({
      rows: [exam('enr-1', 80)],
      roster: ['enr-1'],
      teaches: false,
    })

    await expect(useCase.apply(TA, 'ASAS', actor)).rejects.toThrow(
      ForbiddenException,
    )
  })

  it('lets a manager of all scores import into any class', async () => {
    const { useCase } = setup({
      rows: [exam('enr-1', 80)],
      roster: ['enr-1'],
      teaches: false,
    })

    await expect(
      useCase.apply(TA, 'ASAS', { userId: 'user-1', manageAll: true }),
    ).resolves.toMatchObject({ applied: 1 })
  })
})
