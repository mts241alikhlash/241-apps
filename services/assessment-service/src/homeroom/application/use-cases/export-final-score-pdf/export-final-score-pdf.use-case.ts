import { Injectable, NotFoundException } from '@nestjs/common'
import { IAcademicLookupPort } from '../../../../platform/academic-lookup/academic-lookup.port.js'
import { PdfService } from '../../../../report-card/application/services/pdf.service.js'
import { buildFinalScoreHtml } from '../../services/final-score-template.js'
import type { HomeroomCaller } from '../../services/homeroom-access.service.js'
import { FinalScoresUseCase } from '../final-scores/final-scores.use-case.js'

@Injectable()
export class ExportFinalScorePdfUseCase {
  constructor(
    private readonly finalScores: FinalScoresUseCase,
    private readonly academic: IAcademicLookupPort,
    private readonly pdf: PdfService,
  ) {}

  async execute(
    caller: HomeroomCaller,
    classroomId: string,
    subjectId: string,
    semesterId?: string,
  ): Promise<Buffer> {
    const scores = await this.finalScores.forClassroom(
      caller,
      classroomId,
      semesterId,
    )
    const subject = scores.subjects.find((s) => s.subjectId === subjectId)
    if (!subject) throw new NotFoundException('Mata pelajaran tidak ditemukan')
    const [classroom] = await this.academic.listClassrooms([classroomId])
    if (!classroom) throw new NotFoundException('Kelas tidak ditemukan')
    const semester = await this.academic.findSemester(scores.semesterId)
    return this.pdf.generatePdf(
      buildFinalScoreHtml(
        {
          className: classroom.name ?? classroom.code ?? '-',
          semesterName: semester?.typeName ?? '-',
          academicYearName: semester?.academicYearName ?? '-',
        },
        subject,
      ),
      { cssPageSize: true },
    )
  }
}
