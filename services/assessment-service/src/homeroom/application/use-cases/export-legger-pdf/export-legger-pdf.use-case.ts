import { Injectable, NotFoundException } from '@nestjs/common'
import { IAcademicLookupPort } from '../../../../platform/academic-lookup/academic-lookup.port.js'
import { PdfService } from '../../../../report-card/application/services/pdf.service.js'
import { buildLeggerHtml } from '../../services/legger-template.js'
import type { HomeroomCaller } from '../../services/homeroom-access.service.js'
import { GetLeggerUseCase } from '../get-legger/get-legger.use-case.js'

@Injectable()
export class ExportLeggerPdfUseCase {
  constructor(
    private readonly getLegger: GetLeggerUseCase,
    private readonly academic: IAcademicLookupPort,
    private readonly pdf: PdfService,
  ) {}

  async execute(
    caller: HomeroomCaller,
    classroomId: string,
    semesterId?: string,
  ): Promise<Buffer> {
    const legger = await this.getLegger.execute(caller, classroomId, semesterId)
    const [classroom] = await this.academic.listClassrooms([classroomId])
    if (!classroom) throw new NotFoundException('Kelas tidak ditemukan')
    const semester = await this.academic.findSemester(legger.semesterId)
    return this.pdf.generatePdf(
      buildLeggerHtml(
        {
          className: classroom.name ?? classroom.code ?? '-',
          semesterName: semester?.typeName ?? '-',
          academicYearName: semester?.academicYearName ?? '-',
        },
        legger,
      ),
      { cssPageSize: true },
    )
  }
}
