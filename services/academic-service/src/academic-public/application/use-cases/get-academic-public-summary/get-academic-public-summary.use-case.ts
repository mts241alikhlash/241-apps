import { Injectable } from '@nestjs/common'
import { classroomDisplayName } from '../../../../shared/utils/classroom-display-name.helper.js'
import {
  DEFAULT_SUBJECT_GROUP_LABEL,
  IAcademicPublicSummaryPort,
  type AcademicPublicExtracurricular,
  type AcademicPublicGrade,
  type AcademicPublicSubject,
  type AcademicPublicSubjectGroup,
  type AcademicPublicSummary,
  type RawActiveClassroom,
  type RawActiveCurriculum,
  type RawActiveExtracurricular,
  type RawActiveSubject,
  type RawCurriculumSubject,
  type RawGradeAcademicYear,
  type RawGradeCurriculum,
  type RawGradeSubjectLayout,
} from '../../../domain/repositories/academic-public-summary.port.js'

@Injectable()
export class GetAcademicPublicSummaryUseCase {
  constructor(private readonly summaryPort: IAcademicPublicSummaryPort) {}

  async execute(): Promise<AcademicPublicSummary> {
    const raw = await this.summaryPort.getRawSummary()
    const extracurriculars = formatExtracurriculars(raw.extracurriculars)

    if (!raw.academicYear) {
      return {
        academicYear: null,
        curricula: [],
        primaryCurriculumName: null,
        classroomCount: 0,
        classrooms: [],
        subjectCount: 0,
        grades: [],
        extracurriculars,
      }
    }

    const activeSubjectsById = buildActiveSubjectMap(raw.activeSubjects)
    const sortedGradeYears = [...raw.gradeAcademicYears].sort(
      (a, b) => a.grade.level - b.grade.level,
    )
    const layoutsByGradeId = groupLayoutsByGradeId(raw.gradeSubjectLayouts)
    const curricula = resolveCurricula(sortedGradeYears, raw.activeCurricula)
    const classrooms = formatClassrooms(raw.classrooms)
    const displayedSubjectIds = new Set<string>()

    const grades: AcademicPublicGrade[] = sortedGradeYears.map((row) => {
      const { curriculumName, activeCurriculumSubjects } =
        resolveGradeCurriculum(row.curriculum)
      const subjectGroups = buildSubjectGroups(
        layoutsByGradeId.get(row.grade.id) ?? [],
        activeSubjectsById,
        activeCurriculumSubjects,
        displayedSubjectIds,
      )
      return {
        id: row.grade.id,
        name: row.grade.name,
        level: row.grade.level,
        curriculumName,
        subjectGroups,
      }
    })

    return {
      academicYear: { name: raw.academicYear.name },
      curricula,
      primaryCurriculumName: curricula[0] ?? null,
      classroomCount: classrooms.length,
      classrooms,
      subjectCount: displayedSubjectIds.size,
      grades,
      extracurriculars,
    }
  }
}

function buildActiveSubjectMap(
  subjects: RawActiveSubject[],
): Map<string, RawActiveSubject> {
  const map = new Map<string, RawActiveSubject>()
  for (const subject of subjects) {
    if (subject.deletedAt == null) {
      map.set(subject.id, subject)
    }
  }
  return map
}

function groupLayoutsByGradeId(
  layouts: RawGradeSubjectLayout[],
): Map<string, RawGradeSubjectLayout[]> {
  const byGrade = new Map<string, RawGradeSubjectLayout[]>()
  for (const layout of layouts) {
    const existing = byGrade.get(layout.gradeId)
    if (existing) {
      existing.push(layout)
    } else {
      byGrade.set(layout.gradeId, [layout])
    }
  }
  for (const rows of byGrade.values()) {
    rows.sort((a, b) => a.sortOrder - b.sortOrder)
  }
  return byGrade
}

function resolveGradeCurriculum(curriculum: RawGradeCurriculum | null): {
  curriculumName: string | null
  activeCurriculumSubjects: RawCurriculumSubject[]
} {
  if (!curriculum || !curriculum.isActive || curriculum.deletedAt != null) {
    return { curriculumName: null, activeCurriculumSubjects: [] }
  }
  const activeCurriculumSubjects = curriculum.curriculumSubjects.filter(
    (entry) => entry.deletedAt == null && entry.subject.deletedAt == null,
  )
  return { curriculumName: curriculum.name, activeCurriculumSubjects }
}

function buildSubjectGroups(
  layouts: RawGradeSubjectLayout[],
  activeSubjectsById: Map<string, RawActiveSubject>,
  activeCurriculumSubjects: RawCurriculumSubject[],
  displayedSubjectIds: Set<string>,
): AcademicPublicSubjectGroup[] {
  const activeLayouts = layouts.filter((layout) =>
    activeSubjectsById.has(layout.subjectId),
  )
  const curriculumSubjectIds = new Set(
    activeCurriculumSubjects.map((entry) => entry.subjectId),
  )
  const effectiveLayouts =
    curriculumSubjectIds.size > 0
      ? activeLayouts.filter((layout) =>
          curriculumSubjectIds.has(layout.subjectId),
        )
      : activeLayouts

  const groupsByLabel = new Map<string, AcademicPublicSubject[]>()
  const seenInGrade = new Set<string>()

  const pushSubject = (
    label: string,
    subjectId: string,
    subject: RawActiveSubject,
  ) => {
    if (seenInGrade.has(subjectId)) return
    seenInGrade.add(subjectId)
    displayedSubjectIds.add(subjectId)
    const entry: AcademicPublicSubject = {
      code: subject.code ?? null,
      name: subject.name,
    }
    const bucket = groupsByLabel.get(label)
    if (bucket) {
      bucket.push(entry)
    } else {
      groupsByLabel.set(label, [entry])
    }
  }

  for (const layout of effectiveLayouts) {
    const subject = activeSubjectsById.get(layout.subjectId)
    if (!subject) continue
    const label = layout.parentLabel?.trim() || DEFAULT_SUBJECT_GROUP_LABEL
    pushSubject(label, layout.subjectId, subject)
  }

  const unlaidOutSubjects = [...activeCurriculumSubjects].sort((a, b) =>
    a.subject.name.localeCompare(b.subject.name),
  )
  for (const entry of unlaidOutSubjects) {
    pushSubject(DEFAULT_SUBJECT_GROUP_LABEL, entry.subjectId, entry.subject)
  }

  return Array.from(groupsByLabel.entries()).map(([label, subjects]) => ({
    label,
    subjects,
  }))
}

function resolveCurricula(
  sortedGradeYears: RawGradeAcademicYear[],
  activeCurricula: RawActiveCurriculum[],
): string[] {
  const names: string[] = []
  const seen = new Set<string>()
  for (const row of sortedGradeYears) {
    if (
      !row.curriculum ||
      !row.curriculum.isActive ||
      row.curriculum.deletedAt != null
    ) {
      continue
    }
    if (!seen.has(row.curriculum.name)) {
      seen.add(row.curriculum.name)
      names.push(row.curriculum.name)
    }
  }
  if (names.length > 0) return names
  return [...new Set(activeCurricula.map((curriculum) => curriculum.name))]
}

function formatClassrooms(classrooms: RawActiveClassroom[]): string[] {
  return classrooms
    .map((classroom) => ({
      gradeLevel: classroom.gradeLevel,
      label:
        classroomDisplayName({
          code: classroom.code,
          name: classroom.name,
          grade: { name: classroom.gradeName },
        }) || classroom.code,
    }))
    .sort((a, b) => {
      const levelDiff = a.gradeLevel - b.gradeLevel
      return levelDiff !== 0 ? levelDiff : a.label.localeCompare(b.label)
    })
    .map((classroom) => classroom.label)
}

function formatExtracurriculars(
  extracurriculars: RawActiveExtracurricular[],
): AcademicPublicExtracurricular[] {
  return [...extracurriculars]
    .sort((a, b) => a.name.localeCompare(b.name))
    .map((item) => ({
      id: item.id,
      name: item.name,
      description: item.description ?? null,
    }))
}
