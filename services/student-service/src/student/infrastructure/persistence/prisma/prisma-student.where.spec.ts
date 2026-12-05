import { StudentStatusEnum } from '@mts241alikhlash/nest-core/domain'
import { buildStudentListWhere } from './prisma-student.where.js'

describe('buildStudentListWhere', () => {
  it('filters by gradeId when provided alongside status and classroomId', () => {
    expect(
      buildStudentListWhere({
        gradeId: 'grade-7',
        status: StudentStatusEnum.ACTIVE,
        classroomId: 'class-7a',
      }),
    ).toEqual({
      deletedAt: null,
      status: StudentStatusEnum.ACTIVE,
      gradeId: 'grade-7',
      enrollments: { some: { classroomId: 'class-7a', deletedAt: null } },
    })
  })

  it('omits gradeId when undefined', () => {
    expect(buildStudentListWhere({})).toEqual({
      deletedAt: null,
    })
  })
})
