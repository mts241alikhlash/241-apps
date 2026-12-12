import { Injectable } from '@nestjs/common'
import { IAssessmentItemRepository } from '../../../assessment/domain/repositories/assessment-item.repository.js'
import { IAssessmentWeightRepository } from '../../../assessment/domain/repositories/assessment-weight.repository.js'
import { IGradingScopeReadPort } from '../../../assessment/domain/repositories/grading-scope-read.port.js'
import { IStudentScoreRepository } from '../../../assessment/domain/repositories/student-score.repository.js'
import { IAcademicLookupPort } from '../../../platform/academic-lookup/academic-lookup.port.js'
import { IEmployeeIdentityReadPort } from '../../../platform/employee-identity/employee-identity.port.js'
import { IEnrollmentLookupPort } from '../../../platform/enrollment-lookup/enrollment-lookup.port.js'
import { detectRdmKind, matchStudents } from '../../domain/rdm-rules.js'
import { IRdmSettingRepository } from '../../domain/rdm-setting.js'
import {
  patchRdmTemplate,
  readRdmTemplateRows,
} from '../../infrastructure/rdm-template-patcher.js'
import { assertTeaches } from '../assert-teaches.js'
import { eligibleRdmItems, planRdmSheets } from '../plan-rdm-sheets.js'
import {
  buildClassSubjectWarning,
  loadRoster,
  loadScoresByItem,
  resolveAssignmentMeta,
  typeWeightedSumatif,
} from '../rdm-assignment.helper.js'
import type {
  FillRdmTemplateInput,
  FillRdmTemplateResult,
} from '../rdm.types.js'

function buildOutputFileName(originalFileName: string): string {
  const baseName = originalFileName.replace(/\.xlsx$/i, '')
  return `${baseName} - terisi.xlsx`
}

@Injectable()
export class FillRdmTemplateUseCase {
  constructor(
    private readonly rdmSettingRepository: IRdmSettingRepository,
    private readonly assessmentItemRepository: IAssessmentItemRepository,
    private readonly assessmentWeightRepository: IAssessmentWeightRepository,
    private readonly studentScoreRepository: IStudentScoreRepository,
    private readonly employeeIdentity: IEmployeeIdentityReadPort,
    private readonly gradingScope: IGradingScopeReadPort,
    private readonly enrollmentLookup: IEnrollmentLookupPort,
    private readonly academicLookup: IAcademicLookupPort,
  ) {}

  async execute(input: FillRdmTemplateInput): Promise<FillRdmTemplateResult> {
    await assertTeaches(input.userId, input.teachingAssignmentId, {
      employeeIdentity: this.employeeIdentity,
      gradingScope: this.gradingScope,
    })

    const template = await readRdmTemplateRows(input.file)
    const kind = detectRdmKind(template.sheetNames)

    const [setting, allItems] = await Promise.all([
      this.rdmSettingRepository.get(),
      this.assessmentItemRepository.findAllByTeachingAssignment(
        input.teachingAssignmentId,
      ),
    ])
    const sumatifTypes = setting.sumatifTypes.map((type) => `${type}`)
    const sasType = `${setting.sasType}`
    const eligibleItems = eligibleRdmItems(
      kind,
      allItems,
      sumatifTypes,
      sasType,
    )
    const typeWeights =
      kind === 'sumatif'
        ? await typeWeightedSumatif(
            this.assessmentWeightRepository,
            input.teachingAssignmentId,
          )
        : null

    const meta = await resolveAssignmentMeta(
      this.academicLookup,
      input.teachingAssignmentId,
      allItems,
    )
    const roster = await loadRoster(
      this.enrollmentLookup,
      meta.classroomId,
      meta.semesterId,
    )
    const matchResult = matchStudents(template.rows, roster)
    const scoreMap = await loadScoresByItem(
      this.studentScoreRepository,
      eligibleItems.map((item) => item.id),
      [...new Set(matchResult.matched.values())],
    )

    const sheets = planRdmSheets({
      kind,
      items: allItems,
      sumatifTypes,
      sasType,
      scoreMap,
      students: [...matchResult.matched.entries()],
      typeWeights,
      templateSheetCount: template.sheetNames.length,
      itemIds: typeWeights ? undefined : input.itemIds,
    })
    const patchedBuffer = await patchRdmTemplate(input.file, sheets)
    const sentIds = new Set(sheets.flatMap((sheet) => sheet.itemIds))

    return {
      fileName: buildOutputFileName(input.originalFileName),
      fileBase64: patchedBuffer.toString('base64'),
      summary: {
        kind,
        classSubjectWarning: buildClassSubjectWarning(template.e2, meta),
        sheets: sheets.map((sheet) => ({
          sheetName: sheet.sheetName,
          itemId: sheet.itemId,
          itemName: sheet.name,
          written: sheet.scores.size,
        })),
        unmatchedRows: matchResult.unmatchedRows,
        ambiguousRows: matchResult.ambiguousRows,
        missingStudents: matchResult.missing.map((student) => student.name),
        itemsNotSent: eligibleItems
          .filter((item) => !sentIds.has(item.id))
          .sort((a, b) => a.name.localeCompare(b.name))
          .map((item) => ({ id: item.id, name: item.name })),
      },
    }
  }
}
