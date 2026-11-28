import { Injectable } from '@nestjs/common'
import { PdfService } from '../../../report-card/application/services/pdf.service.js'
import { buildPersisRaporHtml } from '../services/persis-rapor-template.js'
import { BuildPersisRaporDataUseCase } from './build-persis-rapor-data.use-case.js'
import type { HomeroomCaller } from '../../../homeroom/application/services/homeroom-access.service.js'

@Injectable()
export class ExportPersisRaporPdfUseCase {
  constructor(
    private readonly buildData: BuildPersisRaporDataUseCase,
    private readonly pdf: PdfService,
  ) {}

  async execute(
    caller: HomeroomCaller,
    classroomId: string,
    semesterId?: string,
    enrollmentId?: string,
  ): Promise<Buffer> {
    const data = await this.buildData.execute(
      caller,
      classroomId,
      semesterId,
      enrollmentId,
    )
    return this.pdf.generatePdf(buildPersisRaporHtml(data))
  }
}
