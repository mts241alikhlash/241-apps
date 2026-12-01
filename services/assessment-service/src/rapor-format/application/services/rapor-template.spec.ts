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
    printPlace: 'Bandung',
    printDate: '2026-12-19',
    subjectScale: DEFAULT_SUBJECT_SCALE,
    conductScale: DEFAULT_CONDUCT_SCALE,
  },
  signers: {
    principal: { name: 'Pak Kepala', numberLabel: 'NIP', number: '1970' },
    homeroom: { name: 'Bu Wali', numberLabel: 'NUPTK', number: '55' },
  },
  students: [
    {
      enrollmentId: 'enr-ali',
      studentName: 'Ali <b>',
      studentNis: 'NIS-1',
      className: 'VII (Tujuh)',
      semesterLabel: '2 (Genap)',
      academicYearName: '2026/2027',
      subjects: [
        {
          number: 1,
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
      total: 78,
      average: 78,
      rank: 1,
      classSize: 2,
      extracurriculars: [],
      personality: [
        {
          aspect: 'Kerajinan',
          description: 'Keaktifan <belajar>',
          letter: 'A',
        },
      ],
      absence: { sickDays: 0, excusedDays: 1, absentDays: 0 },
      homeroomNote: null,
      cocurricularNote: null,
      parentNote: null,
      achievements: [],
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
    expect(html).toContain('class="parent">Al-Quran</td>')
    expect(html).not.toContain('Bidang Kajian')
  })

  it('prints the Nilai Angka as a whole number, rounded half up, like its spelled form', () => {
    const subject = data.students[0].subjects[0].subject
    const html = buildRaporHtml({
      ...data,
      students: [
        {
          ...data.students[0],
          subjects: [
            {
              ...data.students[0].subjects[0],
              subject: {
                ...subject,
                score: 77.5,
                words: 'tujuh puluh delapan',
              },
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

  it('prints the achievements of the term, escaped', () => {
    const html = buildRaporHtml({
      ...data,
      students: [
        {
          ...data.students[0],
          achievements: [{ name: 'Juara <MTQ>', note: 'Juara 1 · Kabupaten' }],
        },
      ],
    })

    expect(html).toContain('<h3>Prestasi</h3>')
    expect(html).toContain('<td>Juara &lt;MTQ&gt;</td>')
    expect(html).toContain('<td>Juara 1 · Kabupaten</td>')
  })

  it('leaves room for the parent response after the homeroom note', () => {
    const html = buildRaporHtml({
      ...data,
      students: [{ ...data.students[0], parentNote: 'Terima <kasih>' }],
    })

    expect(html).toContain('<h3>Tanggapan Orang Tua/Wali</h3>')
    expect(html).toContain('Terima &lt;kasih&gt;')
    expect(html.indexOf('<h3>Tanggapan Orang Tua/Wali</h3>')).toBeGreaterThan(
      html.indexOf('<h3>Catatan Wali Kelas</h3>'),
    )
  })

  it('explains each personality aspect', () => {
    const html = buildRaporHtml(data)

    expect(html).toContain('<th>Aspek</th><th>Keterangan</th><th>Predikat</th>')
    expect(html).toContain('<td>Keaktifan &lt;belajar&gt;</td>')
  })

  it('signs as kepala madrasah and wali kelas with the print place and date', () => {
    const html = buildRaporHtml(data)

    expect(html).toContain('Kepala Madrasah<br>NIP: 1970')
    expect(html).toContain('Wali Kelas<br>NUPTK: 55')
    expect(html).toContain('<b>Pak Kepala</b>')
    expect(html).toContain('Bandung, 19 Desember 2026')
    expect(html).not.toContain('Mudir')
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
