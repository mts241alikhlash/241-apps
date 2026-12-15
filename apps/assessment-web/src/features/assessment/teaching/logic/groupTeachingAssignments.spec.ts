import { describe, expect, it } from 'vitest'
import type { TeachingAssignment } from '@/features/lookup/teaching-assignment'
import {
  classroomLabel,
  groupTeachingAssignmentsBySubject,
  teacherNameOf,
} from './groupTeachingAssignments'

function makeAssignment(
  overrides: Partial<TeachingAssignment> & { id: string },
): TeachingAssignment {
  return {
    employeeId: 'e1',
    classroomId: 'c1',
    subjectId: 's1',
    semesterId: 'sem1',
    ...overrides,
  }
}

describe('groupTeachingAssignmentsBySubject', () => {
  it('groups by subject and sorts subjects alphabetically and classes by grade then code', () => {
    const groups = groupTeachingAssignmentsBySubject([
      makeAssignment({
        id: 'ta-9a',
        subjectId: 's-math',
        subject: { id: 's-math', name: 'Matematika', code: 'MTK' },
        classroom: {
          id: 'c9a',
          name: '9A',
          code: '9A',
          grade: { id: 'g9', level: 9, name: 'Kelas 9' },
        },
      }),
      makeAssignment({
        id: 'ta-7b',
        subjectId: 's-math',
        subject: { id: 's-math', name: 'Matematika', code: 'MTK' },
        classroom: {
          id: 'c7b',
          name: '7B',
          code: '7B',
          grade: { id: 'g7', level: 7, name: 'Kelas 7' },
        },
      }),
      makeAssignment({
        id: 'ta-7a',
        subjectId: 's-arab',
        subject: { id: 's-arab', name: 'Bahasa Arab', code: 'BAR' },
        classroom: {
          id: 'c7a',
          name: '7A',
          code: '7A',
          grade: { id: 'g7', level: 7, name: 'Kelas 7' },
        },
        employee: {
          id: 'e1',
          user: { profile: { name: 'Ust. Ahmad' } },
        },
      }),
    ])

    expect(groups.map((g) => g.subjectName)).toEqual([
      'Bahasa Arab',
      'Matematika',
    ])
    expect(groups[1]?.assignments.map(classroomLabel)).toEqual(['7B', '9A'])
    expect(teacherNameOf(groups[0].assignments[0])).toBe('Ust. Ahmad')
  })
})
