import { Injectable } from '@nestjs/common'
import { PdfService } from '../../../report-card/application/services/pdf.service.js'
import { buildRaporHtml } from '../services/rapor-template.js'
import { BuildRaporDataUseCase } from './build-rapor-data.use-case.js'
import type { HomeroomCaller } from '../../../homeroom/application/services/homeroom-access.service.js'

@Injectable()
export class ExportRaporPdfUseCase {
  constructor(
    private readonly buildData: BuildRaporDataUseCase,
    private readonly pdf: PdfService,
  ) {}

  async execute(
    caller: HomeroomCaller,
    classroomId: string,
    semesterId?: string,
    enrollmentId?: string,
    part: 'nilai' | 'rapor' | 'rekap' | 'identitas' | 'sampul' = 'rapor',
  ): Promise<Buffer> {
    const data = await this.buildData.execute(
      caller,
      classroomId,
      semesterId,
      enrollmentId,
      part,
    )
    return this.pdf.generatePdf(buildRaporHtml(data, part), {
      cssPageSize: true,
    })
  }
}
