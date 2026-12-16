import { buildRaporHtml } from './rapor-template.js'
import type { RaporPrintData } from '../../domain/rapor-format.types.js'
import { DEFAULT_CONDUCT_SCALE } from '../../constants/rapor-format.constants.js'

const data: RaporPrintData = {
  school: {
    name: 'MTs Persis 241 Al-Ikhlash',
    addressLines: ['Jl. Contoh No. 1'],
  },
  classroomId: 'cls-7a',
  semesterId: 'sem-2',
  isEvenSemester: true,
  settings: {
    printPlace: 'Bandung',
    printDate: '2026-12-19',
    conductScale: DEFAULT_CONDUCT_SCALE,
  },
  signers: {
    principal: { name: 'Pak Kepala', numberLabel: 'NIP', number: '1970' },
    homeroom: { name: 'Bu Wali', numberLabel: 'NIP', number: null },
  },
  students: [
    {
      isDraft: false,
      unscoredSubjects: [],
      enrollmentId: 'enr-ali',
      studentName: 'Ali <b>',
      studentNis: 'NIS-1',
      studentNisn: '0143909888',
      className: 'VII (Tujuh)',
      classCode: 'VII.A',
      phase: 'D',
      semesterLabel: '2 (Genap)',
      semesterName: 'Genap',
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
      achievements: [],
      promotion: 'Naik ke kelas VIII',
    },
  ],
}

describe('buildRaporHtml', () => {
  it('prints the spelled score, the class average and the promotion line', () => {
    const nilai = buildRaporHtml(data, 'nilai')

    expect(nilai).toContain('<td>tujuh puluh delapan</td>')
    expect(nilai).toContain('<b>78.00</b>')
    expect(nilai).toContain('Kelas</td><td>:</td><td>VII.A')
    expect(nilai).toContain('<span class="lt">a.</span><span>Tafsir</span>')
    expect(nilai).not.toContain('Bidang Kajian')
    expect(buildRaporHtml(data)).toContain(
      'Keterangan Kenaikan Kelas: Naik ke kelas VIII',
    )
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

  it('prints each extracurricular with its score in words and description', () => {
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

    expect(html).toContain(
      '<th>Kegiatan Ekstrakurikuler</th><th class="score-col">Nilai</th><th>Keterangan</th>',
    )
    expect(html).toContain(
      '<td>Silat</td><td class="center">Sangat baik</td><td>Aktif &lt;berlatih&gt;</td>',
    )
    expect(html).toContain(
      '<td>Karate</td><td class="center">Baik</td><td>-</td>',
    )
  })

  it('prints the kokurikuler between personality and extracurriculars', () => {
    const html = buildRaporHtml({
      ...data,
      students: [
        {
          ...data.students[0],
          cocurriculars: [
            {
              dimension: 'Keimanan',
              level: 'SB',
              predicate: 'sangat baik',
              description: 'Aktif <projek>',
            },
          ],
        },
      ],
    })

    expect(html).toContain(
      '<td>Keimanan</td><td class="center">Sangat baik</td>',
    )
    expect(html).toContain('Aktif &lt;projek&gt;')
    expect(html.indexOf('<h3>Kepribadian</h3>')).toBeLessThan(
      html.indexOf('<h3>Kokurikuler</h3>'),
    )
    expect(html.indexOf('<h3>Kokurikuler</h3>')).toBeLessThan(
      html.indexOf('<h3>Ekstrakurikuler</h3>'),
    )
  })

  it('prints the achievements of the term, escaped', () => {
    const html = buildRaporHtml({
      ...data,
      students: [
        {
          ...data.students[0],
          achievements: [
            {
              name: 'Juara <MTQ>',
              level: 'Kabupaten',
              rank: 'Juara 1',
              field: 'Keagamaan',
            },
          ],
        },
      ],
    })

    expect(html).toContain('<h3>Prestasi</h3>')
    expect(html).toContain('<td>Juara &lt;MTQ&gt;</td>')
    expect(html).toContain('<td class="center">Juara 1</td>')
  })

  it('leaves a blank box for the parent response after the homeroom note', () => {
    const html = buildRaporHtml(data)

    expect(html).toContain('<h3>Tanggapan Orang Tua/Wali</h3>')
    expect(html.indexOf('<h3>Tanggapan Orang Tua/Wali</h3>')).toBeGreaterThan(
      html.indexOf('<h3>Catatan Wali Kelas</h3>'),
    )
  })

  it('explains each personality aspect', () => {
    const html = buildRaporHtml(data)

    expect(html).toContain(
      '<th>Aspek</th><th class="score-col">Predikat</th><th>Keterangan</th>',
    )
    expect(html).toContain('Keaktifan &lt;belajar&gt;')
  })

  it('leaves the previous school out of the identity page', () => {
    const html = buildRaporHtml(data, 'identitas')

    expect(html).toContain('IDENTITAS PESERTA DIDIK')
    expect(html).toContain('Diterima di sekolah ini')
    expect(html).not.toContain('Sekolah Asal')
  })

  it('signs as kepala madrasah and wali kelas with NIP only and prints blank NIP without dash', () => {
    const nilai = buildRaporHtml(data, 'nilai')

    expect(nilai).toContain(
      'Kepala Madrasah<br><br><br><br><br><b>Pak Kepala</b><br>NIP. 1970</span>',
    )
    expect(nilai).toContain(
      'Wali Kelas<br><br><br><br><br><b>Bu Wali</b><br>NIP</span>',
    )
    expect(nilai).toContain('Bandung, 19 Desember 2026')
    expect(nilai).not.toContain('Mudir')
    expect(nilai).not.toContain('NUPTK')

    const rapor = buildRaporHtml(data, 'rapor')
    expect(rapor).toContain('Orang Tua/Wali Santri')
    expect(rapor).toContain(
      'Wali Kelas<br><br><br><br><br><b>Bu Wali</b><br>NIP</span>',
    )
    expect(rapor).toContain(
      '<table class="sign one">\n        <tr>\n          <td class="center"><span class="sign-box">Mengetahui,<br>Kepala Madrasah<br><br><br><br><br><b>Pak Kepala</b><br>NIP. 1970</span></td>',
    )

    const blankPrincipal = buildRaporHtml(
      {
        ...data,
        signers: {
          ...data.signers,
          principal: { name: 'Pak Kepala', numberLabel: 'NIP', number: null },
        },
      },
      'rapor',
    )
    expect(blankPrincipal).toContain('<b>Pak Kepala</b><br>NIP</span>')
    expect(blankPrincipal).not.toContain('NIP. </span>')
    expect(blankPrincipal).not.toContain('NIP -')
  })

  it('escapes student names and leaves the promotion line out when there is none', () => {
    const html = buildRaporHtml({
      ...data,
      students: [{ ...data.students[0], promotion: null }],
    })

    expect(html).toContain('Ali &lt;b&gt;')
    expect(html).not.toContain('Keterangan Kenaikan Kelas')
  })

  it('sets an A4 page with narrow margins and keeps rows and small tables whole', () => {
    const html = buildRaporHtml(data)

    expect(html).toContain('@page { size: A4; margin: 8mm 12mm; }')
    expect(html).toContain('tr, .note, .grid.small { break-inside: avoid; }')
  })

  it('lays the body out at the printed A4 width so the page split measures what prints', () => {
    const html = buildRaporHtml(data)
    const sideMargin = Number(
      /@page \{ size: A4; margin: \d+mm (\d+)mm; \}/.exec(html)?.[1],
    )
    const bodyWidth = Number(/body \{[^}]*\bwidth: (\d+)mm;/.exec(html)?.[1])

    expect(bodyWidth).toBe(210 - 2 * sideMargin)
  })

  it('splits multiline school name across uniform kop header lines and prints school name bold on sampul', () => {
    const multiline: RaporPrintData = {
      ...data,
      school: {
        name: 'Madrasah Tsanawiyah\nPersis 241 Al-Ikhlash',
        addressLines: [
          'Kp. Sukamulya, RT. 002 RW. 008, Desa Bojongkunci',
          'Kecamatan Pameungpeuk, Kabupaten Bandung, Jawa Barat 40376',
        ],
      },
    }

    const rapor = buildRaporHtml(multiline, 'rapor')
    expect(rapor).toContain('<div class="school">MADRASAH TSANAWIYAH</div>')
    expect(rapor).toContain('<div class="school">PERSIS 241 AL-IKHLASH</div>')
    expect(rapor).not.toContain('school-lead')
    expect(rapor).toContain(
      '<div class="address">Kp. Sukamulya, RT. 002 RW. 008, Desa Bojongkunci</div>',
    )
    expect(rapor).toContain(
      '<div class="address">Kecamatan Pameungpeuk, Kabupaten Bandung, Jawa Barat 40376</div>',
    )
    expect(rapor).toContain('align-items: center;')

    const sampul = buildRaporHtml(multiline, 'sampul')
    expect(sampul).toContain(
      '<div class="sampul-school-name">MADRASAH TSANAWIYAH</div>',
    )
    expect(sampul).toContain(
      '<div class="sampul-school-name">PERSIS 241 AL-IKHLASH</div>',
    )
    expect(sampul).toContain(
      '<div class="sampul-address">Kp. Sukamulya, RT. 002 RW. 008, Desa Bojongkunci</div>',
    )
    expect(sampul).not.toContain('.sampul-address:first-of-type')
  })

  it('draws top and left borders directly on score table cells instead of the outer table box', () => {
    const html = buildRaporHtml(data, 'rapor')

    expect(html).toContain(
      '.scores thead tr:first-child th { border-top: 0.35mm solid #000; }',
    )
    expect(html).toContain(
      '.scores thead tr:first-child th:first-child, .scores tbody tr td:first-child:not(.indent), .scores tfoot tr td:first-child { border-left: 0.35mm solid #000; }',
    )
    expect(html).not.toMatch(/\.scores \{[^}]*border-top:/)
    expect(html).not.toMatch(/\.scores \{[^}]*border-left:/)
  })

  it('signs the identity page with the student admission date and falls back to printDate', () => {
    const withAdmission = buildRaporHtml(
      {
        ...data,
        students: [
          {
            ...data.students[0],
            biodata: {
              birthPlace: null,
              birthDate: null,
              gender: null,
              phone: null,
              religion: null,
              address: null,
              familyStatus: null,
              childOrder: null,
              previousSchool: null,
              admittedGrade: 'VII',
              admittedAt: '2026-07-13',
              fatherName: null,
              motherName: null,
              fatherJob: null,
              motherJob: null,
              parentAddress: null,
              guardianName: null,
              guardianJob: null,
              guardianAddress: null,
            },
          },
        ],
      },
      'identitas',
    )

    expect(withAdmission).toContain('<div>Bandung, 13 Juli 2026</div>')
    expect(withAdmission).not.toContain('<div>Bandung, 19 Desember 2026</div>')

    const withoutAdmission = buildRaporHtml(data, 'identitas')
    expect(withoutAdmission).toContain('<div>Bandung, 19 Desember 2026</div>')
  })

  it('prints Jumlah, Rata-rata, and Peringkat left-aligned in the rapor score footer', () => {
    const html = buildRaporHtml(data, 'rapor')

    expect(html).toContain(
      '<tr><td colspan="2" class="right"><b>Jumlah</b></td><td colspan="2" class="summary-val"><b>78</b></td></tr>',
    )
    expect(html).toContain(
      '<tr><td colspan="2" class="right"><b>Rata-rata</b></td><td colspan="2" class="summary-val"><b>78.00</b></td></tr>',
    )
    expect(html).toContain(
      '<tr><td colspan="2" class="right"><b>Peringkat</b></td><td colspan="2" class="summary-val"><b>1 dari 2 siswa</b></td></tr>',
    )
  })
})
