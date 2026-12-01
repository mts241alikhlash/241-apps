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

function subjectRows(student: PrintedStudent): string {
  let previousParent: string | null = null
  return student.subjects
    .map((entry) => {
      const { subject } = entry
      const heading =
        entry.parentLabel !== null && entry.parentLabel !== previousParent
          ? `<tr><td class="center">${entry.number}</td><td colspan="4" class="parent">${escapeHtml(entry.parentLabel)}</td></tr>`
          : ''
      previousParent = entry.parentLabel
      const label = entry.letter
        ? `${entry.letter}. ${escapeHtml(subject.name)}`
        : escapeHtml(subject.name)
      return `${heading}<tr><td class="center">${entry.letter ? '' : entry.number}</td>
            <td>${label}</td>
            <td class="center">${Math.round(subject.score)}</td>
            <td>${escapeHtml(subject.words)}</td>
            <td class="center">${subject.classAverage === null ? '-' : subject.classAverage.toFixed(2)}</td></tr>`
    })
    .join('')
}

const formatPrintDate = (value: string): string =>
  new Intl.DateTimeFormat('id-ID', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(new Date(value))

const signature = (role: string, signer: Signer): string =>
  `${role}<br>${signer.numberLabel}: ${dash(signer.number)}<br><br><br><b>${dash(signer.name)}</b>`

function studentPage(student: PrintedStudent, data: RaporPrintData): string {
  const { settings } = data
  const achievements = student.achievements?.length
    ? student.achievements
        .map(
          (item, index) =>
            `<tr><td class="center">${index + 1}</td><td>${escapeHtml(item.name)}</td><td>${escapeHtml(item.note)}</td></tr>`,
        )
        .join('')
    : `<tr><td colspan="3" class="center"><i>Tidak ada data</i></td></tr>`
  const extracurriculars = student.extracurriculars.length
    ? student.extracurriculars
        .map(
          (item, index) =>
            `<tr><td class="center">${index + 1}</td><td>${escapeHtml(item.name)}</td><td class="center">${dash(item.predicate)}</td><td>${item.description ? escapeHtml(item.description) : '-'}</td></tr>`,
        )
        .join('')
    : `<tr><td colspan="4" class="center"><i>Tidak ada data</i></td></tr>`
  const personality = student.personality
    .map(
      (item, index) =>
        `<tr><td class="center">${index + 1}</td><td>${escapeHtml(item.aspect)}</td><td>${escapeHtml(item.description)}</td><td class="center">${dash(item.letter)}</td></tr>`,
    )
    .join('')

  return `
    <section class="page">
      <h2 class="title">LAPORAN PRESTASI BELAJAR</h2>
      <table class="header">
        <tr><td>Nama Santri</td><td>:</td><td class="bold">${escapeHtml(student.studentName)}</td>
            <td>Semester</td><td>:</td><td>${escapeHtml(student.semesterLabel)}</td></tr>
        <tr><td>Nomor Induk</td><td>:</td><td>${escapeHtml(student.studentNis)}</td>
            <td>Tahun Pembelajaran</td><td>:</td><td>${escapeHtml(student.academicYearName)}</td></tr>
        <tr><td>Kelas</td><td>:</td><td>${escapeHtml(student.className)}</td><td></td><td></td><td></td></tr>
      </table>

      <table class="grid">
        <thead>
          <tr>
            <th>No.</th><th>Mata Pelajaran</th>
            <th>Nilai Angka</th><th>Nilai Huruf</th><th>Nilai Rata-rata Kelas</th>
          </tr>
        </thead>
        <tbody>${subjectRows(student)}</tbody>
        <tfoot>
          <tr><td colspan="2" class="right">Jumlah Nilai</td><td class="center">${student.total.toFixed(2)}</td><td></td><td></td></tr>
          <tr><td colspan="2" class="right">Nilai Rata-rata</td><td class="center">${student.average === null ? '-' : student.average.toFixed(2)}</td><td></td><td></td></tr>
          <tr><td colspan="2" class="right">Peringkat No.</td><td class="center">${student.rank ?? '-'} dari ${student.classSize}</td><td></td><td></td></tr>
        </tfoot>
      </table>

      <h3>Kokurikuler</h3>
      <div class="note">${student.cocurricularNote ? escapeHtml(student.cocurricularNote) : '-'}</div>

      <h3>Kegiatan Ekstrakurikuler</h3>
      <table class="grid small">
        <thead><tr><th>No.</th><th>Jenis Kegiatan</th><th>Predikat</th><th>Keterangan</th></tr></thead>
        <tbody>${extracurriculars}</tbody>
      </table>

      <h3>Prestasi</h3>
      <table class="grid small">
        <thead><tr><th>No.</th><th>Jenis Prestasi</th><th>Keterangan</th></tr></thead>
        <tbody>${achievements}</tbody>
      </table>

      <h3>Kepribadian</h3>
      <table class="grid small">
        <thead><tr><th>No.</th><th>Aspek</th><th>Keterangan</th><th>Predikat</th></tr></thead>
        <tbody>${personality}</tbody>
      </table>

      <h3>Ketidakhadiran</h3>
      <table class="grid small narrow">
        <tr><td>Sakit</td><td class="center">${student.absence.sickDays} hari</td></tr>
        <tr><td>Ijin</td><td class="center">${student.absence.excusedDays} hari</td></tr>
        <tr><td>Tanpa keterangan</td><td class="center">${student.absence.absentDays} hari</td></tr>
      </table>

      <h3>Catatan Wali Kelas</h3>
      <div class="note">${dash(student.homeroomNote)}</div>

      <h3>Tanggapan Orang Tua/Wali</h3>
      <div class="note">${student.parentNote ? escapeHtml(student.parentNote) : '&nbsp;<br><br>'}</div>

      ${student.promotion ? `<p class="promotion">Keterangan Kenaikan Kelas: ${escapeHtml(student.promotion)}</p>` : ''}

      <table class="signatures">
        <tr>
          <td>Orang Tua/Wali<br><br><br><br>……………………………</td>
          <td>${signature('Kepala Madrasah', data.signers.principal)}</td>
          <td>${signature('Wali Kelas', data.signers.homeroom)}</td>
        </tr>
      </table>
      <p class="place">${escapeHtml(settings.printPlace ?? '……………')}, ${settings.printDate ? formatPrintDate(settings.printDate) : '……………………'}</p>
    </section>`
}

export function buildRaporHtml(data: RaporPrintData): string {
  const pages = data.students
    .map((student) => studentPage(student, data))
    .join('')
  return `<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <title>Laporan Hasil Pendidikan Santri</title>
  <style>
    body { font-family: Arial, sans-serif; font-size: 11px; color: #000; margin: 0; }
    .page { page-break-after: always; }
    .page:last-child { page-break-after: auto; }
    .title { text-align: center; font-size: 15px; margin: 0 0 12px; }
    h3 { font-size: 12px; margin: 14px 0 6px; }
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
    .note { border: 1px solid #000; padding: 6px; min-height: 40px; }
    .signatures td { width: 33%; text-align: center; padding-top: 10px; vertical-align: top; }
    .place { text-align: right; margin-top: 10px; }
  </style>
</head>
<body>${pages}</body>
</html>`
}
