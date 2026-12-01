import type { IAcademicLookupPort } from '../../../../platform/academic-lookup/academic-lookup.port.js'
import type { IEnrollmentLookupPort } from '../../../../platform/enrollment-lookup/enrollment-lookup.port.js'
import type { ReportCardRow } from './prisma-report-card.includes.js'
import { decorateReportCards } from './prisma-report-card.refs.js'

describe('decorateReportCards', () => {
  it('carries the grade name of the classroom', async () => {
    const [card] = await decorateReportCards(
      [{ enrollmentId: 'e1' } as unknown as ReportCardRow],
      {
        listByIds: vi
          .fn()
          .mockResolvedValue([
            { id: 'e1', classroomId: 'c1', semesterId: 's1' },
          ]),
      } as unknown as IEnrollmentLookupPort,
      {
        listClassrooms: vi
          .fn()
          .mockResolvedValue([
            { id: 'c1', code: 'VII-A', name: null, gradeName: 'Kelas 7' },
          ]),
        listSemesters: vi.fn().mockResolvedValue([]),
      } as unknown as IAcademicLookupPort,
    )

    expect(card.enrollment?.classroom).toEqual({
      name: null,
      code: 'VII-A',
      gradeName: 'Kelas 7',
    })
  })
})
