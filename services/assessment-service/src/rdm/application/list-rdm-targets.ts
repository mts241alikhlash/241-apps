import type {
  IAcademicLookupPort,
  TeachingAssignmentDetail,
} from '../../platform/academic-lookup/academic-lookup.port.js'
import type { IRdmPushRepository } from '../domain/rdm-push.repository.js'

export async function listRdmTargets(
  pushes: IRdmPushRepository,
  academic: IAcademicLookupPort,
  semesterId: string,
): Promise<TeachingAssignmentDetail[]> {
  const ids = await pushes.candidateTeachingAssignmentIds()
  if (ids.length === 0) return []
  const label = (detail: TeachingAssignmentDetail) =>
    `${detail.classroomName ?? detail.classroomCode} ${detail.subjectName}`
  return (await academic.listTeachingAssignments(ids))
    .filter((detail) => detail.semesterId === semesterId)
    .sort((a, b) => label(a).localeCompare(label(b), 'id'))
}
