import { buildRaporHtml } from './rapor-template.js'
import type { RaporPrintData } from '../../domain/rapor-format.types.js'
import {
  DEFAULT_CONDUCT_SCALE,
  DEFAULT_SUBJECT_SCALE,
} from '../../constants/rapor-format.constants.js'

const data: RaporPrintData = {
  classroomId: 'cls-7a',
  semesterId: 'sem-2',
  isEvenSemester: true,
  settings: {
    schoolAddress: 'Jl. Contoh',
    principalName: 'Mudir Contoh',
    principalNiat: '001',
    homeroomName: null,
    homeroomNiat: null,
    subjectScale: DEFAULT_SUBJECT_SCALE,
    conductScale: DEFAULT_CONDUCT_SCALE,
  },
  students: [
    {
      enrollmentId: 'enr-ali',
      studentName: 'Ali <b>',
      studentNis: 'NIS-1',
      className: 'VII (Tujuh)',
      semesterLabel: '2 (Genap)',
      academicYearName: '2026/2027',
      groups: [
        {
          code: 'SHARIAH',
          heading: "A. Al-Ulum Asy-Syar'iyyah",
          entries: [
            {
              parentLabel: 'Al-Quran',
              letter: 'a',
              subject: {
                subjectId: 'tafsir',
                name: 'Tafsir',
                code: null,
                score: 78,
                letter: 'B',
                predicateLabel: 'Baik',
                words: 'tujuh puluh delapan',
                classAverage: 80,
              },
            },
          ],
        },
      ],
      total: 78,
      average: 78,
      rank: 1,
      classSize: 2,
      extracurriculars: [],
      personality: [{ aspect: 'Kerajinan', letter: 'A' }],
      absence: { sickDays: 0, excusedDays: 1, absentDays: 0 },
      homeroomNote: null,
      cocurricularNote: null,
      promotion: 'Naik ke kelas VIII',
    },
  ],
}

describe('buildRaporHtml', () => {
  it('prints the spelled score, the class average and the promotion line', () => {
    const html = buildRaporHtml(data)

    expect(html).toContain('tujuh puluh delapan')
    expect(html).toContain('80.00')
    expect(html).toContain('Naik ke kelas VIII')
    expect(html).toContain('Kelas</td><td>:</td><td>VII (Tujuh)')
    expect(html).toContain('a. Tafsir')
  })

  it('prints the Nilai Angka as a whole number, rounded half up, like its spelled form', () => {
    const subject = data.students[0].groups[0].entries[0].subject
    const html = buildRaporHtml({
      ...data,
      students: [
        {
          ...data.students[0],
          groups: [
            {
              ...data.students[0].groups[0],
              entries: [
                {
                  ...data.students[0].groups[0].entries[0],
                  subject: {
                    ...subject,
                    score: 77.5,
                    words: 'tujuh puluh delapan',
                  },
                },
              ],
            },
          ],
        },
      ],
    })

    expect(html).toContain('<td class="center">78</td>')
    expect(html).not.toContain('77.50')
  })

  it('prints each extracurricular with its predicate and description', () => {
    const html = buildRaporHtml({
      ...data,
      students: [
        {
          ...data.students[0],
          extracurriculars: [
            { name: 'Silat', predicate: 'A', description: 'Aktif <berlatih>' },
            { name: 'Karate', predicate: 'B', description: null },
          ],
        },
      ],
    })

    expect(html).toContain('<th>Predikat</th><th>Keterangan</th>')
    expect(html).toContain(
      '<td>Silat</td><td class="center">A</td><td>Aktif &lt;berlatih&gt;</td>',
    )
    expect(html).toContain('<td>Karate</td><td class="center">B</td><td>-</td>')
  })

  it('prints the kokurikuler description between subjects and extracurriculars', () => {
    const html = buildRaporHtml({
      ...data,
      students: [{ ...data.students[0], cocurricularNote: 'Aktif <projek>' }],
    })

    expect(html).toContain('<h3>Kokurikuler</h3>')
    expect(html).toContain('Aktif &lt;projek&gt;')
    expect(html.indexOf('<h3>Kokurikuler</h3>')).toBeLessThan(
      html.indexOf('<h3>Kegiatan Ekstrakurikuler</h3>'),
    )
  })

  it('escapes student names and leaves the promotion line out when there is none', () => {
    const html = buildRaporHtml({
      ...data,
      students: [{ ...data.students[0], promotion: null }],
    })

    expect(html).toContain('Ali &lt;b&gt;')
    expect(html).not.toContain('Keterangan Kenaikan Kelas')
  })
})
