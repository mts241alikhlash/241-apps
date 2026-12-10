import { KOP_SURAT_IMG } from '../../../shared/print/kop-surat.js'
import type { Legger } from '../use-cases/get-legger/get-legger.use-case.js'

export interface LeggerPrintHeader {
  className: string
  semesterName: string
  academicYearName: string
}

function decimal(value: number | null | undefined): string {
  return value === null || value === undefined ? '-' : value.toFixed(2)
}

function whole(value: number | null | undefined): string {
  return value === null || value === undefined ? '-' : String(value)
}

function escapeHtml(value: string | number | null | undefined): string {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
}

function infoCell(label: string, value: string): string {
  return `<td class="l">${label}</td><td class="s">:</td><td>${escapeHtml(value)}</td>`
}

const MAX_SUBJECT_COLUMNS = 16

function splitSubjects<T>(items: T[]): T[][] {
  if (items.length === 0) return [[]]
  const parts = Math.ceil(items.length / MAX_SUBJECT_COLUMNS)
  const size = Math.ceil(items.length / parts)
  return Array.from({ length: parts }, (_, index) =>
    items.slice(index * size, (index + 1) * size),
  )
}

function leggerBlock(
  header: LeggerPrintHeader,
  legger: Legger,
  subjects: Legger['subjects'],
  position: number,
  total: number,
): string {
  const last = position === total - 1
  const subjectHeads = subjects
    .map((s) => `<th class="v"><span>${escapeHtml(s.name)}</span></th>`)
    .join('')
  const summaryHeads = last
    ? `<th class="v"><span>Jumlah</span></th><th class="v"><span>Rata-rata</span></th><th class="v"><span>Peringkat</span></th><th class="v"><span>Sakit</span></th><th class="v"><span>Izin</span></th><th class="v"><span>Alpa</span></th>`
    : ''
  const rows = legger.students
    .map(
      (student, index) => `<tr>
        <td class="c">${index + 1}</td>
        <td class="name">${escapeHtml(student.studentName)}</td>
        ${subjects
          .map(
            (s) => `<td class="c">${whole(student.scores[s.subjectId])}</td>`,
          )
          .join('')}
        ${
          last
            ? `<td class="c b">${whole(student.total)}</td>
        <td class="c b">${decimal(student.average)}</td>
        <td class="c b">${escapeHtml(student.rank ?? '-')}</td>
        <td class="c">${escapeHtml(student.absence.sickDays)}</td>
        <td class="c">${escapeHtml(student.absence.excusedDays)}</td>
        <td class="c">${escapeHtml(student.absence.absentDays)}</td>`
            : ''
        }
      </tr>`,
    )
    .join('')
  return `<section class="block">
  <header class="head">
  ${KOP_SURAT_IMG}
  <div class="headtext">
  <h1>LEGGER NILAI</h1>
  <table class="info">
    <tr>${infoCell('Kelas', header.className)}${infoCell('Tahun Ajaran', header.academicYearName)}</tr>
    <tr>${
      total > 1
        ? `${infoCell('Bagian', `${position + 1} dari ${total}`)}${infoCell('Semester', header.semesterName)}`
        : `${infoCell('Semester', header.semesterName)}<td></td><td></td><td></td>`
    }</tr>
  </table>
  </div>
  </header>
  <table class="data">
    <thead><tr><th>No</th><th>Nama</th>${subjectHeads}${summaryHeads}</tr></thead>
    <tbody>${rows}</tbody>
  </table>
</section>`
}

export function buildLeggerHtml(
  header: LeggerPrintHeader,
  legger: Legger,
): string {
  const parts = splitSubjects(legger.subjects)
  const blocks = parts
    .map((subjects, index) =>
      leggerBlock(header, legger, subjects, index, parts.length),
    )
    .join('')

  return `<!doctype html>
<html lang="id">
<head>
  <meta charset="utf-8">
  <title>Legger Nilai</title>
  <style>
    @page { size: A4 landscape; margin: 8mm; }
    body { font-family: 'P052', 'Book Antiqua', Palatino, serif; font-size: 8.5pt; margin: 0; color: #000; }
    .head { display: flex; align-items: center; gap: 6mm; margin: 0 0 2mm; }
    .kop { display: block; height: 20mm; width: auto; flex: none; }
    .headtext { flex: 1; }
    h1 { font-size: 12pt; margin: 0 0 1px; text-align: center; }
    .info { table-layout: fixed; margin: 2px 0 6px; font-size: 9pt; }
    .info td { border: 0; padding: 1px 3px; }
    .info .l { width: 28mm; }
    .info .s { width: 3mm; padding: 1px 0; text-align: center; }
    .info td:nth-child(4) { width: 22mm; }
    .info td:nth-child(6) { width: 20mm; }
    .block { page-break-after: always; }
    .block:last-child { page-break-after: auto; }
    table { width: 100%; }
    table.data { box-sizing: border-box; width: calc(100% - 0.4mm); border-collapse: separate; border-spacing: 0; border-top: 0.35mm solid #000; border-left: 0.35mm solid #000; }
    thead { display: table-header-group; }
    tr { break-inside: avoid; }
    .data th, .data td { border-right: 0.35mm solid #000; border-bottom: 0.35mm solid #000; padding: 0.4px 4px; }
    .data th { background: #e6e6e6; font-weight: bold; text-align: center; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
    .data th.v { height: 92px; padding: 2px 1px; }
    .data th.v span { display: inline-block; writing-mode: vertical-rl; transform: rotate(180deg); height: 92px; white-space: normal; line-height: 1.1; text-align: center; }
    .data td.c { text-align: center; }
    .data td.name { white-space: nowrap; }
    .b { font-weight: bold; }
  </style>
</head>
<body>${blocks}</body>
</html>`
}
