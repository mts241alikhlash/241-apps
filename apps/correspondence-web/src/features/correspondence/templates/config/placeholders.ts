import type {
  LetterLayoutType,
  TemplateEntitySource,
} from '../services/templatesService'

export interface PlaceholderOption {
  token: string
  label: string
}

export const GENERAL_PLACEHOLDERS: readonly PlaceholderOption[] = [
  { token: '{{tahun_ajaran}}', label: 'Tahun Ajaran' },
  { token: '{{nama_sekolah}}', label: 'Nama Madrasah' },
  { token: '{{alamat_sekolah}}', label: 'Alamat Madrasah' },
  { token: '{{nama_penandatangan}}', label: 'Nama Penandatangan' },
  { token: '{{jabatan_penandatangan}}', label: 'Jabatan Penandatangan' },
  { token: '{{nip_penandatangan}}', label: 'NIP Penandatangan' },
]

export const STUDENT_PLACEHOLDERS: readonly PlaceholderOption[] = [
  { token: '{{nama_siswa}}', label: 'Nama Santri' },
  { token: '{{nis}}', label: 'NIS' },
  { token: '{{nisn}}', label: 'NISN' },
  { token: '{{ttl_siswa}}', label: 'Tempat, Tgl Lahir' },
  { token: '{{kelas_siswa}}', label: 'Kelas Santri' },
  { token: '{{jenis_kelamin_siswa}}', label: 'Jenis Kelamin' },
]

export const EMPLOYEE_PLACEHOLDERS: readonly PlaceholderOption[] = [
  { token: '{{nama_pegawai}}', label: 'Nama Pegawai' },
  { token: '{{jabatan_pegawai}}', label: 'Jabatan Pegawai' },
  { token: '{{nip_pegawai}}', label: 'NIP Pegawai' },
]

export const EMPLOYEES_MULTI_PLACEHOLDERS: readonly PlaceholderOption[] = [
  { token: '{{tabel_pegawai}}', label: 'Tabel Daftar Pegawai' },
]

export function placeholdersForEntitySource(
  source: TemplateEntitySource,
): readonly PlaceholderOption[] {
  if (source === 'STUDENT') {
    return [...GENERAL_PLACEHOLDERS, ...STUDENT_PLACEHOLDERS]
  }
  if (source === 'EMPLOYEE') {
    return [...GENERAL_PLACEHOLDERS, ...EMPLOYEE_PLACEHOLDERS]
  }
  if (source === 'EMPLOYEES_MULTI') {
    return [
      ...GENERAL_PLACEHOLDERS,
      ...EMPLOYEES_MULTI_PLACEHOLDERS,
      ...EMPLOYEE_PLACEHOLDERS,
    ]
  }
  return GENERAL_PLACEHOLDERS
}

export const LAYOUT_TYPE_LABELS: Record<LetterLayoutType, string> = {
  FORMAL_LETTER: 'Surat Resmi',
  DECREE: 'Surat Keputusan (SK)',
}

export const ENTITY_SOURCE_LABELS: Record<TemplateEntitySource, string> = {
  NONE: 'Tanpa Entitas SIAKAD',
  STUDENT: '1 Santri',
  EMPLOYEE: '1 Pegawai',
  EMPLOYEES_MULTI: 'Banyak Pegawai (Tabel)',
}
