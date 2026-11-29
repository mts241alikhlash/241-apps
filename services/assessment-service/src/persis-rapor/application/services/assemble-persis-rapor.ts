import { denseRank } from '../../../homeroom/application/use-cases/get-legger/get-legger.use-case.js'
import {
  PERSONALITY_ASPECTS,
  type PersisRaporSettings,
  type PersisRaporStudentInput,
  type PrintedStudent,
  type PrintedSubject,
} from '../../domain/persis-rapor.types.js'
import {
  type SubjectPlacement,
  arrangeSubjects,
} from './arrange-persis-subjects.js'
import { numberToIndonesianWords } from './number-to-indonesian-words.js'
import { bandForScore } from './persis-scale.js'

export interface AssembleContext {
  className: string
  semesterLabel: string
  academicYearName: string
  isEvenSemester: boolean
  layouts: Map<string, SubjectPlacement>
  settings: PersisRaporSettings
}

function round2(value: number): number {
  return Math.round(value * 100) / 100
}

export function assemblePersisRapor(
  students: PersisRaporStudentInput[],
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
      const band = bandForScore(
        subject.scoreValue,
        context.settings.subjectScale,
      )
      return {
        subjectId: subject.subjectId,
        name: subject.name,
        code: subject.code,
        score: subject.scoreValue,
        letter: band.letter,
        predicateLabel: band.label,
        words: numberToIndonesianWords(subject.scoreValue),
        classAverage: classAverages.get(subject.subjectId) ?? null,
      }
    })

    const { absence, record } = student
    return {
      enrollmentId: student.enrollmentId,
      studentName: student.studentName,
      studentNis: student.studentNis,
      className: context.className,
      semesterLabel: context.semesterLabel,
      academicYearName: context.academicYearName,
      groups: arrangeSubjects(subjects, context.layouts),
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
      })),
      personality: PERSONALITY_ASPECTS.map(({ field, aspect }) => ({
        aspect,
        letter: record[
          field
        ] as PrintedStudent['personality'][number]['letter'],
      })),
      absence,
      homeroomNote: record.homeroomNote,
      promotion: promotionLine(record, context.isEvenSemester),
    }
  })
}

function classAveragesBySubject(
  students: PersisRaporStudentInput[],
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
  record: PersisRaporStudentInput['record'],
  isEvenSemester: boolean,
): string | null {
  if (!isEvenSemester || record.promotionStatus === null) return null
  const target = record.promotionTarget ?? '-'
  return record.promotionStatus === 'PROMOTED'
    ? `Naik ke kelas ${target}`
    : `Tinggal di kelas ${target}`
}
