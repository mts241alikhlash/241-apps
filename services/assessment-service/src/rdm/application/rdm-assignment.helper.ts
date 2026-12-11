import { BadRequestException, NotFoundException } from '@nestjs/common'
import type { AssessmentItemWithDetails } from '../../assessment/domain/repositories/assessment-item.repository.js'
import type { IAssessmentWeightRepository } from '../../assessment/domain/repositories/assessment-weight.repository.js'
import type { IStudentScoreRepository } from '../../assessment/domain/repositories/student-score.repository.js'
import {
  isTypeWeighted,
  sumatifOf,
  toRdmItemValue,
  type SubjectGradeInput,
} from '../../report-card/application/services/calculate-subject-grades.js'
import type { IAcademicLookupPort } from '../../platform/academic-lookup/academic-lookup.port.js'
import type { IEnrollmentLookupPort } from '../../platform/enrollment-lookup/enrollment-lookup.port.js'
import type { RosterStudent } from '../domain/rdm-rules.js'

export interface AssignmentMeta {
  classroomId: string
  semesterId: string
  classroomCode: string
  classroomName: string | null
  subjectName: string
}

export async function resolveAssignmentMeta(
  academicLookup: IAcademicLookupPort,
  teachingAssignmentId: string,
  allItems: AssessmentItemWithDetails[],
): Promise<AssignmentMeta> {
  const ref = allItems.find(
    (item) => item.teachingAssignment !== undefined,
  )?.teachingAssignment
  if (ref?.classroom && ref.subject) {
    return {
      classroomId: ref.classroomId,
      semesterId: ref.semesterId,
      classroomCode: ref.classroom.code,
      classroomName: ref.classroom.name,
      subjectName: ref.subject.name,
    }
  }

  const [detail] = await academicLookup.listTeachingAssignments([
    teachingAssignmentId,
  ])
  if (!detail) {
    throw new NotFoundException('Penugasan mengajar tidak ditemukan')
  }
  return {
    classroomId: detail.classroomId,
    semesterId: detail.semesterId,
    classroomCode: detail.classroomCode,
    classroomName: detail.classroomName,
    subjectName: detail.subjectName,
  }
}

export async function loadRoster(
  enrollmentLookup: IEnrollmentLookupPort,
  classroomId: string,
  semesterId: string,
): Promise<RosterStudent[]> {
  const enrollments = await enrollmentLookup.search({
    classroomId,
    semesterId,
  })
  return enrollments
    .filter((enrollment) => enrollment.status === 'ACTIVE')
    .map((enrollment) => ({
      enrollmentId: enrollment.id,
      nis: enrollment.studentNis,
      nisn: enrollment.studentNisn,
      name: enrollment.studentName ?? '',
    }))
}

export async function loadScoresByItem(
  studentScoreRepository: IStudentScoreRepository,
  itemIds: string[],
  enrollmentIds: string[],
): Promise<Map<string, Map<string, number | null>>> {
  const rawScores = await studentScoreRepository.findScoresForItems(
    itemIds,
    enrollmentIds,
  )
  const scoreMap = new Map<string, Map<string, number | null>>()
  for (const row of rawScores) {
    let byEnrollment = scoreMap.get(row.assessmentItemId)
    if (!byEnrollment) {
      byEnrollment = new Map<string, number | null>()
      scoreMap.set(row.assessmentItemId, byEnrollment)
    }
    byEnrollment.set(row.enrollmentId, row.score)
  }
  return scoreMap
}

export function buildSasCountError(
  sasType: string,
  items: AssessmentItemWithDetails[],
): BadRequestException {
  const names =
    [...items]
      .sort((a, b) => a.name.localeCompare(b.name))
      .map((item) => item.name)
      .join(', ') || '-'
  return new BadRequestException(
    `Template SAS membutuhkan tepat satu penilaian jenis ${sasType}; ditemukan ${items.length}: ${names}`,
  )
}

export function buildClassSubjectWarning(
  e2: string | null,
  meta: AssignmentMeta,
): string | null {
  const actual = e2?.trim() ?? ''
  const classroomCode = meta.classroomCode.trim()
  const classroomName = meta.classroomName?.trim() ?? ''
  const subjectName = meta.subjectName.trim()

  const expectedByCode = `${classroomCode}/${subjectName}`
  const expectedByName = classroomName
    ? `${classroomName}/${subjectName}`
    : null

  const normalizedActual = actual.toLowerCase()
  if (
    normalizedActual === expectedByCode.toLowerCase() ||
    (expectedByName !== null &&
      normalizedActual === expectedByName.toLowerCase())
  ) {
    return null
  }

  const expectedLabel = classroomCode ? expectedByCode : (expectedByName ?? '')
  return `Kelas/mapel di file (${actual || '-'}) berbeda dengan kelas dan mapel yang dipilih (${expectedLabel})`
}

export const COMBINED_SUMATIF_NAME = 'Sumatif'

export async function typeWeightedSumatif(
  weights: IAssessmentWeightRepository,
  teachingAssignmentId: string,
): Promise<SubjectGradeInput['typeWeights'] | null> {
  const typeWeights: SubjectGradeInput['typeWeights'] = {}
  for (const row of await weights.findByTeachingAssignment(
    teachingAssignmentId,
  )) {
    typeWeights[row.type] = row.weight
  }
  return isTypeWeighted(typeWeights) ? typeWeights : null
}

export function combinedSumatifScores<K>(
  items: AssessmentItemWithDetails[],
  scoreMap: Map<string, Map<string, number | null>>,
  students: [K, string][],
  typeWeights: SubjectGradeInput['typeWeights'],
): Map<K, number> {
  const scorable = items.filter((item) => item.maxScore > 0)
  const result = new Map<K, number>()
  for (const [key, enrollmentId] of students) {
    const scoreOf = (item: AssessmentItemWithDetails) =>
      scoreMap.get(item.id)?.get(enrollmentId) ?? null
    if (scorable.every((item) => scoreOf(item) === null)) continue
    const value = sumatifOf(
      scorable,
      (item) => toRdmItemValue(scoreOf(item), item.maxScore),
      typeWeights,
    )
    if (value !== null) result.set(key, value)
  }
  return result
}
