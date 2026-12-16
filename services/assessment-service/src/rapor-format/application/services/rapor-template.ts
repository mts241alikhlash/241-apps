import { numberToIndonesianWords } from './number-to-indonesian-words.js'
import { arrangeNilaiSubjects } from './nilai-structure.js'
import { MADRASAH_COVER_LOGO } from '../../constants/madrasah-cover-logo.js'
import { MADRASAH_IDENTITY } from '../../constants/madrasah-identity.js'
import type { Signer } from '../../../homeroom/application/services/resolve-signers.js'
import type {
  RaporPrintData,
  PrintedStudent,
} from '../../domain/rapor-format.types.js'

function escapeHtml(value: string | number | null | undefined): string {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
}

function dash(value: string | number | null | undefined): string {
  return value === null || value === undefined || value === ''
    ? '-'
    : escapeHtml(value)
}

const formatPrintDate = (value: string): string =>
  new Intl.DateTimeFormat('id-ID', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(new Date(value))

function pageFooter(
  student: PrintedStudent,
  page: number,
  watermark = true,
): string {
  const mark =
    student.isDraft && watermark ? '<div class="draft-mark">DRAF</div>' : ''
  return `${mark}<footer class="nilai-footer">
        <span>${escapeHtml(student.classCode)} _ ${escapeHtml(student.studentName)} _ ${escapeHtml(student.studentNisn ?? student.studentNis)}</span>
        <span>Halaman <b>${page}</b></span>
      </footer>`
}

function signBlock(_student: PrintedStudent, data: RaporPrintData): string {
  const { settings } = data
  const place = escapeHtml(settings.printPlace ?? '……………')
  const date = settings.printDate
    ? formatPrintDate(settings.printDate)
    : '……………………'
  const principal = data.signers.principal
  return `<table class="sign two">
        <tr>
          <td class="left"><span class="sign-box">&nbsp;<br>Orang Tua/Wali Santri<br><br><br><br><br><span class="sign-line"></span></span></td>
          <td class="right"><span class="sign-box">${place}, ${date}<br>Wali Kelas<br><br><br><br><br><b>${escapeHtml(data.signers.homeroom.name)}</b><br>${numberLine(data.signers.homeroom)}</span></td>
        </tr>
      </table>
      <table class="sign one">
        <tr>
          <td class="center"><span class="sign-box">Mengetahui,<br>Kepala Madrasah<br><br><br><br><br><b>${principal.name ? escapeHtml(principal.name) : '&nbsp;'}</b><br>${numberLine(principal)}</span></td>
        </tr>
      </table>`
}

const scoreTable = (
  rows: string,
  student: PrintedStudent,
  withTotal: boolean,
): string => `<table class="scores rapor">
        <colgroup><col style="width:6%"><col style="width:38%"><col style="width:10%"><col></colgroup>
        <thead>
          <tr><th colspan="2">Mata Pelajaran</th><th class="score-col">Nilai Akhir</th><th>Capaian Kompetensi</th></tr>
        </thead>
        ${rows}
        ${
          withTotal
            ? `<tfoot>
          <tr><td colspan="2" class="right"><b>Jumlah</b></td><td colspan="2" class="summary-val"><b>${Math.round(student.total)}</b></td></tr>
          <tr><td colspan="2" class="right"><b>Rata-rata</b></td><td colspan="2" class="summary-val"><b>${student.average === null ? '-' : student.average.toFixed(2)}</b></td></tr>
          <tr><td colspan="2" class="right"><b>Peringkat</b></td><td colspan="2" class="summary-val"><b>${student.rank === null ? '-' : `${student.rank} dari ${student.classSize} siswa`}</b></td></tr>
        </tfoot>`
            : ''
        }
      </table>`

function raporPageOne(student: PrintedStudent, data: RaporPrintData): string {
  const bodies = scoreUnits(student)
    .map((unit) => `<tbody class="unit">${renderUnit(unit, 'rapor')}</tbody>`)
    .join('')
  return `
    <section class="page nilai p1">
      ${kopBlock(student, data)}
      <h2 class="nilai-title">CAPAIAN HASIL BELAJAR</h2>
      ${scoreTable(bodies, student, true)}
      ${pageFooter(student, 1)}
    </section>`
}

const CONDUCT_WORDS: Record<string, string> = {
  A: 'Sangat baik',
  B: 'Baik',
  C: 'Cukup',
  D: 'Perlu bimbingan',
}

const capitalize = (text: string) =>
  text.charAt(0).toUpperCase() + text.slice(1)

function raporPageTwo(student: PrintedStudent, data: RaporPrintData): string {
  const continued = scoreTable('', student, false).replace(
    '<table class="scores rapor">',
    '<table class="scores rapor cont" hidden>',
  )
  const extracurriculars = student.extracurriculars.length
    ? student.extracurriculars
        .map(
          (item, index) =>
            `<tr><td class="center">${index + 1}</td><td>${escapeHtml(item.name)}</td><td class="center">${item.predicate ? escapeHtml(CONDUCT_WORDS[item.predicate] ?? item.predicate) : '-'}</td><td>${item.description ? escapeHtml(item.description) : '-'}</td></tr>`,
        )
        .join('')
    : `<tr><td colspan="4" class="center"><i>Tidak ada data</i></td></tr>`
  const cocurriculars = student.cocurriculars?.length
    ? student.cocurriculars
        .map(
          (item, index) =>
            `<tr><td class="center">${index + 1}</td><td>${escapeHtml(item.dimension)}</td><td class="center">${escapeHtml(capitalize(item.predicate))}</td><td>${escapeHtml(`Ananda ${item.predicate} dalam kegiatan: ${item.description}`)}</td></tr>`,
        )
        .join('')
    : student.cocurricularNote
      ? `<tr><td class="center">1</td><td colspan="3">${escapeHtml(student.cocurricularNote)}</td></tr>`
      : `<tr><td colspan="4" class="center"><i>Tidak ada data</i></td></tr>`
  const personality = student.personality
    .map(
      (item, index) =>
        `<tr><td class="center">${index + 1}</td><td>${escapeHtml(item.aspect)}</td><td class="center">${dash(item.letter)}</td><td>${item.letter ? `${CONDUCT_WORDS[item.letter]} dalam ${escapeHtml(item.description)}` : '-'}</td></tr>`,
    )
    .join('')
  const achievements = student.achievements?.length
    ? student.achievements
        .map(
          (item, index) =>
            `<tr><td class="center">${index + 1}</td><td>${escapeHtml(item.name)}</td><td class="center">${dash(item.level)}</td><td class="center">${dash(item.rank)}</td><td class="center">${dash(item.field)}</td></tr>`,
        )
        .join('')
    : `<tr><td colspan="5" class="center"><i>Tidak ada data</i></td></tr>`
  return `
    <section class="page nilai p2">
      <div class="blk">${continued}</div>
      <div class="blk"><h3>Kepribadian</h3>
      <table class="scores plain">
        <colgroup><col style="width:6%"><col style="width:38%"><col style="width:10%"><col></colgroup>
        <thead><tr><th class="no-col">No</th><th>Aspek</th><th class="score-col">Predikat</th><th>Keterangan</th></tr></thead>
        <tbody>${personality}</tbody>
      </table></div>
      <div class="blk"><h3>Kokurikuler</h3>
      <table class="scores plain">
        <colgroup><col style="width:6%"><col style="width:30%"><col style="width:18%"><col></colgroup>
        <thead><tr><th class="no-col">No</th><th>Dimensi</th><th class="score-col">Nilai</th><th>Keterangan</th></tr></thead>
        <tbody>${cocurriculars}</tbody>
      </table></div>
      <div class="blk"><h3>Ekstrakurikuler</h3>
      <table class="scores plain">
        <colgroup><col style="width:6%"><col style="width:30%"><col style="width:18%"><col></colgroup>
        <thead><tr><th class="no-col">No</th><th>Kegiatan Ekstrakurikuler</th><th class="score-col">Nilai</th><th>Keterangan</th></tr></thead>
        <tbody>${extracurriculars}</tbody>
      </table></div>
      <div class="blk"><h3>Prestasi</h3>
      <table class="scores plain">
        <colgroup><col style="width:6%"><col style="width:30%"><col style="width:24%"><col style="width:14%"><col></colgroup>
        <thead><tr><th class="no-col">No</th><th>Jenis Prestasi</th><th>Tingkat</th><th>Juara</th><th>Bidang</th></tr></thead>
        <tbody>${achievements}</tbody>
      </table></div>
      <div class="blk"><h3>Ketidakhadiran</h3>
      <table class="scores plain">
        <colgroup><col><col><col></colgroup>
        <thead><tr><th>Sakit</th><th>Izin</th><th>Alpa</th></tr></thead>
        <tbody><tr><td class="center">${student.absence.sickDays} Hari</td><td class="center">${student.absence.excusedDays} Hari</td><td class="center">${student.absence.absentDays} Hari</td></tr></tbody>
      </table></div>
      <div class="blk"><h3>Catatan Wali Kelas</h3>
      <div class="note">${dash(student.homeroomNote)}</div></div>
      <div class="blk"><h3>Tanggapan Orang Tua/Wali</h3>
      <div class="note">&nbsp;<br><br></div></div>
      ${student.promotion ? `<div class="blk"><p class="promotion">Keterangan Kenaikan Kelas: ${escapeHtml(student.promotion)}</p></div>` : ''}
      <div class="blk">${signBlock(student, data)}</div>
      ${pageFooter(student, 2)}
    </section>`
}

function detailPage(student: PrintedStudent, data: RaporPrintData): string {
  return raporPageOne(student, data) + raporPageTwo(student, data)
}

type ScoreVariant = 'nilai' | 'rapor'

const scoreCells = (
  score: number | null,
  description: string | null,
  variant: ScoreVariant,
): string =>
  score === null
    ? '<td></td><td></td>'
    : variant === 'rapor'
      ? `<td class="center">${Math.round(score)}</td><td class="cap">${description ? escapeHtml(description) : ''}</td>`
      : `<td class="center">${Math.round(score)}</td><td>${escapeHtml(numberToIndonesianWords(Math.round(score)))}</td>`

type NilaiItem = ReturnType<typeof arrangeNilaiSubjects<NilaiInput>>[number]

interface NilaiInput {
  subjectId: string
  name: string
  score: number | null
  description: string | null
}

interface ScoreUnit {
  number: number
  label: string | null
  children: NilaiItem[]
  continued: boolean
  offset: number
}

function scoreUnits(student: PrintedStudent): ScoreUnit[] {
  const entries = arrangeNilaiSubjects<NilaiInput>([
    ...student.subjects.map(({ subject }) => ({
      subjectId: subject.subjectId,
      name: subject.name,
      score: subject.score,
      description: subject.predicateLabel,
    })),
    ...student.unscoredSubjects.map((subject) => ({
      ...subject,
      score: null as number | null,
      description: null as string | null,
    })),
  ])
  const units: ScoreUnit[] = []
  for (let index = 0; index < entries.length; index += 1) {
    const entry = entries[index]
    let end = index
    if (entry.parentLabel !== null) {
      while (
        end + 1 < entries.length &&
        entries[end + 1].parentLabel === entry.parentLabel
      ) {
        end += 1
      }
    }
    units.push({
      number: entry.number,
      label: entry.parentLabel,
      children: entries.slice(index, end + 1),
      continued: false,
      offset: 0,
    })
    index = end
  }
  return units
}

function renderUnit(unit: ScoreUnit, variant: ScoreVariant): string {
  const cells = (item: NilaiItem): string =>
    scoreCells(item.subject.score, item.subject.description, variant)
  if (unit.label === null) {
    const [item] = unit.children
    return `<tr><td class="center">${unit.number}</td><td>${escapeHtml(item.subject.name)}</td>${cells(item)}</tr>`
  }
  const rows = unit.continued
    ? []
    : [
        `<tr><td class="center merged" rowspan="${unit.children.length + 1}">${unit.number}</td><td>${escapeHtml(unit.label)}</td><td></td><td></td></tr>`,
      ]
  unit.children.forEach((item, position) => {
    const letter = String.fromCharCode(97 + unit.offset + position)
    const lead =
      unit.continued && position === 0
        ? `<td class="center merged" rowspan="${unit.children.length}"></td>`
        : ''
    rows.push(
      `<tr>${lead}<td class="indent"><div class="ln"><span class="lt">${letter}.</span><span>${escapeHtml(item.subject.name)}</span></div></td>${cells(item)}</tr>`,
    )
  })
  return rows.join('')
}

const scoreRows = (
  student: PrintedStudent,
  variant: ScoreVariant = 'nilai',
): string =>
  scoreUnits(student)
    .map((unit) => renderUnit(unit, variant))
    .join('')

const numberLine = (signer: Signer): string => {
  const num = signer.number?.trim()
  return num ? `NIP. ${escapeHtml(num)}` : 'NIP'
}

function schoolNameLines(name: string | null): string[] {
  if (!name) return []
  return name
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => line !== '')
}

function kopBlock(
  student: PrintedStudent,
  data: RaporPrintData,
  withLabels = true,
): string {
  const identity = MADRASAH_IDENTITY
  const schoolHtml = schoolNameLines(data.school.name)
    .map(
      (line) => `<div class="school">${escapeHtml(line.toUpperCase())}</div>`,
    )
    .join('')
  return `
    <div class="kopblock">
      <header class="kop">
        <img src="${identity.logo}" alt="">
        <div>
          ${schoolHtml}
          ${data.school.addressLines.map((line) => `<div class="address">${escapeHtml(line)}</div>`).join('')}
        </div>
      </header>
      ${
        withLabels
          ? `<table class="identity">
        <tr><td class="label">Nama</td><td>:</td><td>${escapeHtml(student.studentName)}</td>
            <td class="label2">Kelas</td><td>:</td><td>${escapeHtml(student.classCode)}</td></tr>
        <tr><td class="label">NIS</td><td>:</td><td>${dash(student.studentNis)}</td>
            <td class="label2">Semester</td><td>:</td><td>${escapeHtml(student.semesterName)}</td></tr>
        <tr><td class="label">NISN</td><td>:</td><td>${dash(student.studentNisn)}</td>
            <td class="label2">Tahun Ajaran</td><td>:</td><td>${escapeHtml(student.academicYearName)}</td></tr>
      </table>`
          : ''
      }
    </div>`
}

function nilaiPage(student: PrintedStudent, data: RaporPrintData): string {
  const { settings } = data
  const place = escapeHtml(settings.printPlace ?? '……………')
  const date = settings.printDate
    ? formatPrintDate(settings.printDate)
    : '……………………'
  const rows = scoreUnits(student).reduce(
    (sum, unit) => sum + unit.children.length + (unit.label === null ? 0 : 1),
    0,
  )
  const extra = Math.max(0, rows - 28)
  const pad = Math.max(0.6, 3.2 - extra * 0.4)
  const lift = Math.min(0.9, pad)
  const top = (pad + lift).toFixed(2)
  const bottom = (pad - lift).toFixed(2)
  return `
    <section class="page nilai" style="--row-top: ${top}px; --row-bottom: ${bottom}px">
      ${kopBlock(student, data)}
      <h2 class="nilai-title">CAPAIAN HASIL BELAJAR</h2>
      <table class="scores nilai-table">
        <colgroup><col style="width:6%"><col style="width:42%"><col style="width:14%"><col></colgroup>
        <thead>
          <tr><th colspan="2" rowspan="2">Mata Pelajaran</th><th colspan="2">Nilai Akhir</th></tr>
          <tr><th class="score-col">Angka</th><th class="words-col">Huruf</th></tr>
        </thead>
        <tbody>${scoreRows(student)}</tbody>
        <tfoot>
          <tr><td colspan="2" class="right"><b>Jumlah</b></td><td colspan="2" class="center"><b>${Math.round(student.total)}</b></td></tr>
          <tr><td colspan="2" class="right"><b>Rata-rata</b></td><td colspan="2" class="center"><b>${student.average === null ? '-' : student.average.toFixed(2)}</b></td></tr>
          <tr><td colspan="2" class="right"><b>Peringkat</b></td><td colspan="2" class="center"><b>${student.rank === null ? '-' : `${student.rank} dari ${student.classSize} siswa`}</b></td></tr>
        </tfoot>
      </table>
      <table class="sign">
        <tr>
          <td class="left"><span class="sign-box">Mengetahui,<br>Kepala Madrasah<br><br><br><br><br><b>${data.signers.principal.name ? escapeHtml(data.signers.principal.name) : '&nbsp;'}</b><br>${numberLine(data.signers.principal)}</span></td>
          <td></td>
          <td class="right"><span class="sign-box">${place}, ${date}<br>Wali Kelas<br><br><br><br><br><b>${escapeHtml(data.signers.homeroom.name)}</b><br>${numberLine(data.signers.homeroom)}</span></td>
        </tr>
      </table>
      ${pageFooter(student, 1)}
    </section>`
}

const REKAP_LEVELS = [
  [7, 'VII'],
  [8, 'VIII'],
  [9, 'IX'],
] as const

function rekapCells(student: PrintedStudent, subjectId: string): string {
  const scores = student.rekap?.[subjectId] ?? {}
  const cells = REKAP_LEVELS.flatMap(([level]) =>
    (['ganjil', 'genap'] as const).map((kind) => scores[`${level}-${kind}`]),
  )
  const filled = cells.filter((value): value is number => value !== undefined)
  const average = filled.length
    ? Math.round(filled.reduce((sum, value) => sum + value, 0) / filled.length)
    : null
  const body = cells
    .map(
      (value) =>
        `<td class="center">${value === undefined ? '' : Math.round(value)}</td>`,
    )
    .join('')
  return `${body}<td class="center">${average ?? ''}</td>`
}

function rekapTotal(student: PrintedStudent): number {
  return Object.values(student.rekap ?? {}).reduce((sum, scores) => {
    const values = Object.values(scores)
    return sum + Math.round(values.reduce((a, b) => a + b, 0) / values.length)
  }, 0)
}

function rekapRows(student: PrintedStudent): string {
  return scoreUnits(student)
    .map((unit) => {
      if (unit.label === null) {
        const [item] = unit.children
        return `<tr><td class="center">${unit.number}</td><td>${escapeHtml(item.subject.name)}</td>${rekapCells(student, item.subject.subjectId)}</tr>`
      }
      const rows = [
        `<tr><td class="center merged" rowspan="${unit.children.length + 1}">${unit.number}</td><td>${escapeHtml(unit.label)}</td><td></td><td></td><td></td><td></td><td></td><td></td><td></td></tr>`,
      ]
      unit.children.forEach((item, position) => {
        const letter = String.fromCharCode(97 + position)
        rows.push(
          `<tr><td class="indent"><div class="ln"><span class="lt">${letter}.</span><span>${escapeHtml(item.subject.name)}</span></div></td>${rekapCells(student, item.subject.subjectId)}</tr>`,
        )
      })
      return rows.join('')
    })
    .join('')
}

function rekapPage(student: PrintedStudent, data: RaporPrintData): string {
  const { settings } = data
  const place = escapeHtml(settings.printPlace ?? '……………')
  const date = settings.printDate
    ? formatPrintDate(settings.printDate)
    : '……………………'
  const principal = data.signers.principal
  const levelHeads = REKAP_LEVELS.map(
    ([, label]) => `<th colspan="2">${label}</th>`,
  ).join('')
  const termHeads = REKAP_LEVELS.map(
    () => '<th>Ganjil</th><th>Genap</th>',
  ).join('')
  return `
    <section class="page nilai">
      ${kopBlock(student, data)}
      <h2 class="nilai-title">REKAP HASIL BELAJAR</h2>
      <table class="scores rapor">
        <colgroup><col style="width:6%"><col style="width:42%"><col span="6" style="width:7%"><col style="width:10%"></colgroup>
        <thead>
          <tr><th rowspan="2" colspan="2">Mata Pelajaran</th>${levelHeads}<th rowspan="2">Rata-rata</th></tr>
          <tr>${termHeads}</tr>
        </thead>
        <tbody>${rekapRows(student)}</tbody>
        <tfoot><tr><td colspan="8" class="right"><b>Jumlah</b></td><td class="center"><b>${rekapTotal(student)}</b></td></tr></tfoot>
      </table>
      <table class="sign two">
        <tr>
          <td></td>
          <td class="left"><span class="sign-box">${place}, ${date}<br>Kepala Madrasah<br><br><br><br><br><b>${principal.name ? escapeHtml(principal.name) : '&nbsp;'}</b><br>${numberLine(principal)}</span></td>
        </tr>
      </table>
      ${pageFooter(student, 1, false)}
    </section>`
}

function identitasPage(student: PrintedStudent, data: RaporPrintData): string {
  const { settings } = data
  const bio = student.biodata
  const place = escapeHtml(settings.printPlace ?? '……………')
  const date = bio?.admittedAt
    ? formatPrintDate(bio.admittedAt)
    : settings.printDate
      ? formatPrintDate(settings.printDate)
      : '……………………'
  const principal = data.signers.principal
  const text = (value: string | number | null | undefined): string =>
    value === null || value === undefined || value === ''
      ? ''
      : escapeHtml(String(value))
  const birth = bio?.birthPlace
    ? `${bio.birthPlace}${bio.birthDate ? `, ${formatPrintDate(bio.birthDate)}` : ''}`
    : bio?.birthDate
      ? formatPrintDate(bio.birthDate)
      : null
  const row = (
    _no: string,
    label: string,
    value: string,
    sub = false,
    heading = false,
  ): string =>
    `<tr><td class="lbl${sub ? ' sub' : ''}">${label}</td><td class="col">${heading ? '' : ':'}</td><td>${value}</td></tr>`
  const rows = [
    row('1.', 'Nama Peserta Didik', text(student.studentName)),
    row('2.', 'NIS', text(student.studentNis)),
    row('3.', 'NISN', text(student.studentNisn)),
    row('4.', 'Tempat, Tanggal Lahir', text(birth)),
    row('5.', 'Jenis Kelamin', text(bio?.gender)),
    row('6.', 'Agama', text(bio?.religion)),
    row('7.', 'Status dalam Keluarga', text(bio?.familyStatus)),
    row('8.', 'Anak ke', text(bio?.childOrder)),
    row('9.', 'Alamat Peserta Didik', text(bio?.address)),
    row('10.', 'Nomor Telepon Rumah/HP', text(bio?.phone)),
    row('12.', 'Diterima di sekolah ini', '', false, true),
    row('', 'a. Di kelas', text(bio?.admittedGrade), true),
    row(
      '',
      'b. Pada tanggal',
      text(bio?.admittedAt ? formatPrintDate(bio.admittedAt) : null),
      true,
    ),
    row('13.', 'Nama Orang Tua', '', false, true),
    row('', 'a. Ayah', text(bio?.fatherName), true),
    row('', 'b. Ibu', text(bio?.motherName), true),
    row('14.', 'Alamat Orang Tua', text(bio?.parentAddress)),
    row('15.', 'Pekerjaan Orang Tua', '', false, true),
    row('', 'a. Ayah', text(bio?.fatherJob), true),
    row('', 'b. Ibu', text(bio?.motherJob), true),
    row('16.', 'Nama Wali Siswa', text(bio?.guardianName)),
    row('', 'Pekerjaan Wali', text(bio?.guardianJob), true),
    row('', 'Alamat Wali Siswa', text(bio?.guardianAddress), true),
  ].join('')
  return `
    <section class="page nilai bio-page">
      ${kopBlock(student, data, false)}
      <h2 class="nilai-title">IDENTITAS PESERTA DIDIK</h2>
      <table class="bio">
        <colgroup><col style="width:34%"><col style="width:3%"><col></colgroup>
        <tbody>${rows}</tbody>
      </table>
      <div class="bio-sign">
        <div class="photo">Foto<br>3x4</div>
        <div class="bio-sign-text">
          <div>${place}, ${date}</div>
          <div>Kepala Madrasah</div>
          <div class="bio-gap"></div>
          <div><b>${principal.name ? escapeHtml(principal.name) : '&nbsp;'}</b></div>
          <div>${numberLine(principal)}</div>
        </div>
      </div>
      ${pageFooter(student, 1, false)}
    </section>`
}

function sampulPage(student: PrintedStudent, data: RaporPrintData): string {
  const field = (label: string, value: string): string =>
    `<div class="sampul-field"><div class="sampul-label">${label}</div><div class="sampul-value">${value}</div></div>`
  return `
    <section class="page nilai sampul">
      <div class="sampul-frame">
        <div class="sampul-inner">
          <div class="sampul-head">
            <div class="sampul-title">LAPORAN HASIL BELAJAR</div>
            <div class="sampul-sub">PESERTA DIDIK</div>
            <div class="sampul-rule"><span></span></div>
          </div>
          <img class="sampul-logo" src="${MADRASAH_COVER_LOGO}" alt="">
          <div class="sampul-student">
            <div class="sampul-label">Nama Peserta Didik</div>
            <div class="sampul-name">${escapeHtml(student.studentName.toUpperCase())}</div>
            <div class="sampul-ids">
              ${field('NIS', dash(student.studentNis))}
              ${field('NISN', dash(student.studentNisn))}
            </div>
          </div>
          <div class="sampul-school">
            <div class="sampul-rule sampul-rule-bottom"><span></span></div>
            ${schoolNameLines(data.school.name)
              .map(
                (line) =>
                  `<div class="sampul-school-name">${escapeHtml(line.toUpperCase())}</div>`,
              )
              .join('')}
            ${data.school.addressLines.map((line) => `<div class="sampul-address">${escapeHtml(line)}</div>`).join('')}
          </div>
        </div>
      </div>
    </section>`
}

function studentPage(
  student: PrintedStudent,
  data: RaporPrintData,
  part: 'nilai' | 'rapor' | 'rekap' | 'identitas' | 'sampul',
): string {
  if (part === 'sampul') return sampulPage(student, data)
  if (part === 'identitas') return identitasPage(student, data)
  if (part === 'nilai') return nilaiPage(student, data)
  if (part === 'rekap') return rekapPage(student, data)
  return detailPage(student, data)
}

export function buildRaporHtml(
  data: RaporPrintData,
  part: 'nilai' | 'rapor' | 'rekap' | 'identitas' | 'sampul' = 'rapor',
): string {
  const pages = data.students
    .map((student) => studentPage(student, data, part))
    .join('')
  return `<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <title>Laporan Hasil Pendidikan Santri</title>
  <style>
    :root { --rapor-font: 'P052', 'Book Antiqua', 'Palatino Linotype', Palatino, P052, 'URW Palladio L', serif; }
    @page { size: A4; margin: 8mm 12mm; }
    body { font-family: var(--rapor-font); font-size: 11pt; line-height: 1.3; color: #000; margin: 0; width: 186mm; }
    tr, .note, .grid.small { break-inside: avoid; }
    thead { display: table-header-group; }
    h3 { break-after: avoid; }
    .page { page-break-after: always; }
    .nilai { display: flow-root; position: relative; height: 280mm; font-family: var(--rapor-font); font-size: 9pt; line-height: 1.25; }
    .kopblock { font-family: var(--rapor-font); font-size: 9pt; line-height: 1.25; }
    .kopblock * { font-family: var(--rapor-font); }
    .kop, .kop * { font-family: var(--rapor-font); }
    .kop { display: flex; align-items: center; gap: 12px; padding-bottom: 6px; border-bottom: 3px double #000; margin-bottom: 4px; }
    .kop img { height: 20mm; width: auto; margin-left: 6mm; display: block; }
    .kop > div { flex: 1; text-align: center; padding-right: 22.5mm; }
    .school { font-weight: bold; font-size: 14.5pt; line-height: 1.15; }
    .address { font-style: italic; font-size: 9pt; line-height: 1.25; }
    .school + .address { margin-top: 2px; }
    .identity { border-bottom: 3px double #000; margin-bottom: 8px; }
    .identity td { padding: 2px 3px; vertical-align: top; }
    .identity { table-layout: fixed; }
    .identity .label { width: 24mm; }
    .identity .label2 { width: 24mm; }
    .identity td:nth-child(2), .identity td:nth-child(5) { width: 3mm; padding-left: 0; padding-right: 0; text-align: center; }
    .identity td:nth-child(3) { width: 50%; }
    .nilai-title { text-align: center; font-size: 11pt; margin: 6px 0; }
    .scores { box-sizing: border-box; width: calc(100% - 0.4mm); border-collapse: separate; border-spacing: 0; }
    .scores th, .scores td { border-right: 0.35mm solid #000; border-bottom: 0.35mm solid #000; padding: var(--row-top, 4.1px) 5px var(--row-bottom, 2.3px); }
    .scores thead tr:first-child th { border-top: 0.35mm solid #000; }
    .scores thead tr:first-child th:first-child, .scores tbody tr td:first-child:not(.indent), .scores tfoot tr td:first-child { border-left: 0.35mm solid #000; }
    .scores th { text-align: center; font-weight: normal; background: #f0f0f0; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
    .scores tfoot td { background: #f7f7f7; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
    .scores .score-col { width: 10%; }
    .scores .words-col { width: 24%; }
    .scores td.center:first-child { width: 6%; }
    .scores .merged { vertical-align: top; }
    .scores .indent { padding-left: 6px; }
    .scores .ln { display: flex; }
    .scores .lt { flex: none; width: 5mm; }
    .scores.rapor, .scores.nilai-table { table-layout: fixed; }
    .scores.rapor th, .scores.rapor td { padding: 2.4px 4px 0.6px; }
    .scores.rapor tfoot td.summary-val { padding-left: 7.5mm; }
    .scores .cap { text-align: left; }
    .scores .no-col { width: 6%; }
    .scores.plain { margin-bottom: 4px; table-layout: fixed; }
    .scores .indent2 { padding-left: 18px; }
    .sign-date { text-align: right; margin: 10px 0 0; }
    .sign { margin-top: 10px; }
    .sign td { width: 40%; vertical-align: top; }
    .sign td:nth-child(2) { width: 20%; }
    .sign.three td, .sign.three td:nth-child(2) { width: 33.33%; }
    .sign.two td, .sign.two td:nth-child(2) { width: 50%; }
    .sign.one { margin-top: 10px; }
    .sign.one td { width: 100%; text-align: center; }
    .sign-box { display: inline-block; text-align: left; }
    .sign-line { display: inline-block; width: 55mm; border-bottom: 0.35mm solid #000; }
    .sign .left { text-align: center; padding-left: 0; }
    .sign .right { text-align: center; padding-left: 0; }
    .draft-mark { position: absolute; top: 38%; left: 0; right: 0; text-align: center; font-size: 150pt; font-weight: bold; letter-spacing: 12px; color: rgba(200, 0, 0, 0.13); transform: rotate(-30deg); pointer-events: none; z-index: 5; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
    .nilai-footer { position: absolute; left: 0; right: 0; bottom: 0; display: flex; justify-content: space-between; font-size: 7pt; }
    .page:last-child { page-break-after: auto; }
    .title { text-align: center; font-size: 13pt; margin: 0 0 10px; }
    h3 { font-size: 10pt; margin: 12px 0 5px; }
    .blk { display: flow-root; }
    .sampul-frame { box-sizing: border-box; height: 273mm; margin-top: 4mm; border: 0.9mm solid #1d3a7a; padding: 1.6mm; }
    .sampul-inner { box-sizing: border-box; height: 100%; border: 0.5mm solid #a89a62; display: flex; flex-direction: column; align-items: center; justify-content: space-between; padding: 22mm 16mm 18mm; text-align: center; }
    .sampul-title { font-size: 26pt; font-weight: bold; letter-spacing: 1.5px; color: #1d3a7a; }
    .sampul-sub { font-size: 15pt; letter-spacing: 6px; margin-top: 4px; color: #a89a62; font-weight: bold; }
    .sampul-rule { margin: 10px auto 0; width: 70mm; border-top: 0.45mm solid #a89a62; position: relative; height: 0; }
    .sampul-rule span { position: absolute; left: 50%; top: -1.6mm; width: 3mm; height: 3mm; margin-left: -1.5mm; background: #1d3a7a; border: 0.35mm solid #a89a62; transform: rotate(45deg); }
    .sampul-rule-bottom { margin: 0 auto 7mm; }
    .sampul-logo { height: 84mm; width: auto; }
    .sampul-student { width: 100%; }
    .sampul-label { font-size: 9pt; letter-spacing: 1px; text-transform: uppercase; color: #a89a62; font-weight: bold; }
    .sampul-name { font-size: 20pt; font-weight: bold; margin: 5px auto 10px; padding: 10.5px 8mm 3.5px; border-top: 0.5mm solid #a89a62; border-bottom: 0.5mm solid #a89a62; color: #1d3a7a; display: inline-block; min-width: 110mm; }
    .sampul-ids { display: flex; justify-content: center; width: 110mm; margin: 0 auto; }
    .sampul-ids .sampul-field { flex: 1; padding: 1.83mm 0 0.17mm; }
    .sampul-ids .sampul-field + .sampul-field { border-left: 0.45mm solid #a89a62; }
    .sampul-ids .sampul-value { font-size: 14pt; letter-spacing: 2px; margin-top: 4px; color: #1d3a7a; }
    .sampul-field { text-align: center; }
    .sampul-value { font-size: 13pt; font-weight: bold; margin-top: 2px; }
    .sampul-school { width: 100%; }
    .sampul-school-name { font-size: 11pt; font-weight: bold; letter-spacing: 1px; color: #1d3a7a; line-height: 1.4; }
    .sampul-address { font-size: 9.5pt; letter-spacing: 0.4px; color: #1d3a7a; line-height: 1.45; }
    .bio-page { font-size: 10pt; line-height: 1.3; }
    .bio-page .nilai-title { font-size: 11pt; margin: 10px 0 8px; }
    .bio { table-layout: fixed; width: calc(100% - 8mm); margin-left: 8mm; border-collapse: collapse; }
    .bio td { padding: 3px 0; vertical-align: top; text-align: left; }
    .bio td.col { text-align: center; }
    .bio td.lbl.sub { padding-left: 6mm; }
    .bio-sign { display: flex; align-items: flex-start; gap: 16mm; margin-top: 14mm; padding-left: 44mm; }
    .photo { width: 28mm; height: 38mm; border: 0.35mm solid #000; display: flex; align-items: center; justify-content: center; text-align: center; font-size: 8pt; }
    .bio-sign-text { margin-left: 0; }
    .bio-gap { height: 22mm; }
    table { width: 100%; border-collapse: collapse; }
    .header td { padding: 2px 4px; }
    .grid th, .grid td { border: 1px solid #000; padding: 4px; vertical-align: top; }
    .grid th { background: #eee; text-align: center; }
    .grid.small td, .grid.small th { padding: 3px; }
    .grid.narrow { width: 50%; }
    .parent { font-weight: bold; }
    .center { text-align: center; }
    .right { text-align: right; }
    .bold { font-weight: bold; }
    .note { border: 0.35mm solid #000; box-sizing: border-box; width: calc(100% - 0.4mm); padding: 6px; min-height: 40px; }
    .signatures td { width: 33%; text-align: center; padding-top: 10px; vertical-align: top; }
    .place { text-align: right; margin-top: 10px; }
  </style>
</head>
<body>${pages}<script>
document.querySelectorAll('.p1').forEach(function (p1) {
  var p2 = p1.nextElementSibling
  var t1 = p1.querySelector('table.rapor')
  var t2 = p2 && p2.querySelector('table.cont')
  if (!t1 || !t2) return
  var footer = p1.querySelector('.nilai-footer')
  var limit = p1.getBoundingClientRect().bottom - (footer ? footer.offsetHeight : 0) - 16
  var over = function () { return t1.getBoundingClientRect().bottom > limit }
  if (!over()) return
  t2.hidden = false
  var tfoot = t1.tFoot
  if (tfoot) t2.appendChild(tfoot)
  var front = function () { return t2.tBodies[0] }
  var guard = 500
  while (over() && guard-- > 0) {
    var last = t1.tBodies[t1.tBodies.length - 1]
    if (!last) break
    var head = front()
    var continued = head && head.dataset.cont
    if (last.rows.length >= 3) {
      var tr = last.rows[last.rows.length - 1]
      last.rows[0].cells[0].rowSpan -= 1
      if (continued) {
        var lead = head.rows[0].cells[0]
        lead.rowSpan += 1
        head.insertBefore(tr, head.rows[0])
        tr.insertBefore(lead, tr.firstChild)
      } else {
        var body = document.createElement('tbody')
        body.className = 'unit'
        body.dataset.cont = '1'
        var cell = document.createElement('td')
        cell.className = 'center merged'
        tr.insertBefore(cell, tr.firstChild)
        body.appendChild(tr)
        t2.insertBefore(body, head || null)
      }
    } else if (continued && last.rows.length === 2) {
      var k = head.rows[0].cells[0].rowSpan
      head.rows[0].cells[0].remove()
      last.rows[0].cells[0].rowSpan = k + 2
      head.insertBefore(last.rows[1], head.rows[0])
      head.insertBefore(last.rows[0], head.rows[0])
      delete head.dataset.cont
      last.remove()
    } else {
      t2.insertBefore(last, head || null)
    }
  }
})
var paginate = function (sec) {
  var footer = sec.querySelector('.nilai-footer')
  if (!footer) return
  var limit = sec.getBoundingClientRect().bottom - footer.offsetHeight - 16
  var blocks = function () {
    return Array.prototype.filter.call(sec.querySelectorAll(':scope > .blk'), function (b) { return b.offsetHeight > 0 })
  }
  var next = null
  var splitRows = function (blk) {
    var table = blk.querySelector('table')
    if (!table || table.tBodies.length !== 1 || table.tBodies[0].rows.length < 2) return null
    var part = blk.cloneNode(false)
    var heading = blk.querySelector('h3')
    if (heading) part.appendChild(heading.cloneNode(true))
    var copy = table.cloneNode(false)
    Array.prototype.forEach.call(table.children, function (child) {
      if (child.tagName === 'COLGROUP' || child.tagName === 'THEAD') copy.appendChild(child.cloneNode(true))
    })
    var body = document.createElement('tbody')
    copy.appendChild(body)
    part.appendChild(copy)
    var rows = table.tBodies[0].rows
    while (rows.length > 1 && blk.getBoundingClientRect().bottom > limit) {
      body.insertBefore(rows[rows.length - 1], body.firstChild)
    }
    if (rows.length < 2) {
      while (body.rows.length) table.tBodies[0].appendChild(body.rows[0])
      return null
    }
    return body.rows.length ? part : null
  }
  for (var guard = 0; guard < 200; guard++) {
    var list = blocks()
    if (!list.length) break
    var last = list[list.length - 1]
    if (last.getBoundingClientRect().bottom <= limit) break
    if (!next) {
      next = sec.cloneNode(false)
      next.classList.remove('p1')
      next.classList.remove('p2')
      var mark = sec.querySelector('.draft-mark')
      if (mark) next.appendChild(mark.cloneNode(true))
      var extra = footer.cloneNode(true)
      extra.querySelector('b').textContent = String(Number(footer.querySelector('b').textContent) + 1)
      next.appendChild(extra)
      sec.parentNode.insertBefore(next, sec.nextSibling)
    }
    var part = last.getBoundingClientRect().top < limit ? splitRows(last) : null
    if (part) {
      next.insertBefore(part, next.firstChild)
      continue
    }
    if (list.length === 1) break
    next.insertBefore(last, next.firstChild)
  }
  if (next) {
    next.classList.add('p2')
    paginate(next)
    next.classList.remove('p2')
  }
}
document.querySelectorAll('.p2').forEach(paginate)
</script></body>
</html>`
}
