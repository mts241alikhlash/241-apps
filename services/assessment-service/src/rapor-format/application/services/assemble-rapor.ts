import { denseRank } from '../../../homeroom/application/use-cases/get-legger/get-legger.use-case.js'
import {
  EMPTY_BIODATA,
  PERSONALITY_ASPECTS,
  type RaporFormatSettings,
  type RaporStudentInput,
  type PrintedStudent,
  type PrintedSubject,
  type UnscoredSubject,
} from '../../domain/rapor-format.types.js'
import {
  type SubjectPlacement,
  arrangeSubjects,
} from './arrange-rapor-subjects.js'
import { numberToIndonesianWords } from './number-to-indonesian-words.js'
import { bandForScore } from './rapor-scale.js'

export interface AssembleContext {
  className: string
  classCode: string
  phase: string | null
  semesterLabel: string
  semesterName: string
  academicYearName: string
  isEvenSemester: boolean
  layouts: Map<string, SubjectPlacement>
  gradeSubjects: UnscoredSubject[]
  settings: RaporFormatSettings
}

function round2(value: number): number {
  return Math.round(value * 100) / 100
}

export function assembleRapor(
  students: RaporStudentInput[],
  context: AssembleContext,
): PrintedStudent[] {
  const classAverages = classAveragesBySubject(students)
  const averages = students.map((student) =>
    student.subjects.length === 0
      ? null
      : round2(
          student.subjects.reduce((sum, s) => sum + s.scoreValue, 0) /
            student.subjects.length,
        ),
  )
  const ranks = denseRank(averages)

  return students.map((student, index) => {
    const subjects: PrintedSubject[] = student.subjects.map((subject) => {
      return {
        subjectId: subject.subjectId,
        name: subject.name,
        code: subject.code,
        score: subject.scoreValue,
        letter: subject.predicate,
        predicateLabel: subject.description,
        words: numberToIndonesianWords(subject.scoreValue),
        classAverage: classAverages.get(subject.subjectId) ?? null,
      }
    })

    const { absence, record } = student
    return {
      isDraft: true,
      enrollmentId: student.enrollmentId,
      studentName: student.studentName,
      studentNis: student.studentNis,
      studentNisn: student.studentNisn,
      className: context.className,
      classCode: context.classCode,
      phase: context.phase,
      semesterLabel: context.semesterLabel,
      semesterName: context.semesterName,
      academicYearName: context.academicYearName,
      subjects: arrangeSubjects(subjects, context.layouts),
      unscoredSubjects: context.gradeSubjects.filter(
        (gradeSubject) =>
          !subjects.some((s) => s.subjectId === gradeSubject.subjectId),
      ),
      total: round2(subjects.reduce((sum, s) => sum + s.score, 0)),
      average: averages[index],
      rank: ranks[index] ?? null,
      classSize: students.length,
      extracurriculars: record.extracurriculars.map((item) => ({
        name: item.name,
        predicate:
          item.score !== null
            ? bandForScore(item.score, context.settings.conductScale).label
            : item.grade,
        description: item.description ?? null,
      })),
      personality: PERSONALITY_ASPECTS.map(
        ({ field, aspect, description }) => ({
          aspect,
          description,
          letter: record[
            field
          ] as PrintedStudent['personality'][number]['letter'],
        }),
      ),
      absence,
      homeroomNote: record.homeroomNote,
      cocurricularNote: record.cocurricularNote ?? null,
      cocurriculars: student.cocurriculars ?? [],
      achievements: student.achievements ?? [],
      rekap: student.rekap ?? {},
      biodata: student.biodata ?? EMPTY_BIODATA,
      promotion: promotionLine(record, context.isEvenSemester),
    }
  })
}

function classAveragesBySubject(
  students: RaporStudentInput[],
): Map<string, number> {
  const totals = new Map<string, { sum: number; count: number }>()
  for (const student of students) {
    for (const subject of student.subjects) {
      const entry = totals.get(subject.subjectId) ?? { sum: 0, count: 0 }
      entry.sum += subject.scoreValue
      entry.count += 1
      totals.set(subject.subjectId, entry)
    }
  }
  return new Map(
    [...totals].map(([subjectId, { sum, count }]) => [
      subjectId,
      round2(sum / count),
    ]),
  )
}

function promotionLine(
  record: RaporStudentInput['record'],
  isEvenSemester: boolean,
): string | null {
  if (!isEvenSemester || record.promotionStatus === null) return null
  const target = record.promotionTarget ?? '-'
  return record.promotionStatus === 'PROMOTED'
    ? `Naik ke kelas ${target}`
    : `Tinggal di kelas ${target}`
}
