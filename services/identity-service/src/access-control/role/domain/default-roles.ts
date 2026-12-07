import { SYSTEM_PERMISSIONS } from '../../permission/constants/permission-codes.constants.js'
import {
  appForModule,
  type PermissionApp,
} from '../../permission/domain/policies/permission-apps.policy.js'
import type { SystemPermission } from '../../permission/types/system-permission.type.js'
import { EMPLOYEE_SELF_SERVICE_PERMISSIONS } from './policies/structural-roles.policy.js'

export type Grant =
  | { app: PermissionApp }
  | { modules: string[] }
  | { codes: string[] }
  | { includes: string }
  | { everyRead: true }
  | { exceptModulePrefixes: string[] }

export interface DefaultRole {
  code: string
  name: string
  description: string
  structural: boolean
  grants: Grant[]
}

const STUDENT_LISTS = [
  'occupations',
  'educations',
  'income-ranges',
  'financing-sources',
  'disability-types',
  'special-needs',
  'student-residences',
  'parent-residences',
  'transportations',
  'travel-distances',
  'travel-times',
  'parent-life-statuses',
  'domiciles',
  'scholarship-categories',
  'scholarship-provider-types',
  'competition-fields',
  'competition-levels',
]

const TEACHER_CODES = (): string[] => [
  ...EMPLOYEE_SELF_SERVICE_PERMISSIONS,
  'dashboards.read-own',
  'teaching-assignments.read-own',
  'schedules.read-own',
  'attendances.read',
  'attendances.manage',
  'assessment-items.read',
  'assessment-items.create',
  'assessment-items.update',
  'assessment-items.delete',
  'assessment-items.rdm',
  'student-scores.read',
  'student-scores.create',
  'student-scores.update',
  'student-scores.manage-assigned',
  'exam-grading.read',
  'exam-grading.grade',
  'exam-scores.read',
  'announcements.read',
  'academic-calendars.read',
  'students.read',
  'academic-years.read',
  'classrooms.read',
  'subjects.read',
  'semesters.read',
  'enrollments.read',
  'time-slots.read',
  'religions.read',
  'blood-types.read',
  'exam-questions.read',
  'exam-questions.create',
  'exam-questions.update',
  'exam-questions.delete',
  'exam-packages.read',
  'exam-packages.create',
  'exam-packages.update',
  'exam-packages.delete',
  'exam-schedules.read',
  'exam-schedules.create',
  'exam-schedules.update',
  'exam-schedules.cancel',
  'exam-schedules.manage',
  'exam-schedules.access-code',
  'exam-sessions.read',
  'educations.read',
  'income-ranges.read',
  'financing-sources.read',
  'disability-types.read',
  'special-needs.read',
  'student-residences.read',
  'parent-residences.read',
  'transportations.read',
  'travel-distances.read',
  'travel-times.read',
  'parent-life-statuses.read',
  'domiciles.read',
  'scholarship-categories.read',
  'scholarship-provider-types.read',
  'competition-fields.read',
  'competition-levels.read',
  'achievement-types.read',
]

const STUDENT_CODES = (): string[] => [
  'dashboards.read-own',
  'students.read-own',
  'attendances.read-own',
  'report-cards.read-own',
  'student-scores.read-own',
  'schedules.read-own',
  'announcements.read-own',
  'academic-calendars.read',
  'subjects.read',
  'classrooms.read-own',
  'time-slots.read',
  'religions.read',
  'blood-types.read',
  'exam-sessions.take',
  'finance-bills.read-own',
  'finance-savings.read-own',
]

const role = (
  code: string,
  name: string,
  description: string,
  grants: Grant[],
  structural = false,
): DefaultRole => ({ code, name, description, structural, grants })

export const DEFAULT_ROLES: DefaultRole[] = [
  role(
    'ACADEMIC_ADMIN',
    'Admin Akademik',
    'Mengelola seluruh aplikasi akademik',
    [
      { app: 'academic' },
      {
        codes: ['exam-scores.read', 'exam-scores.read-all'],
      },
    ],
  ),
  role(
    'EXAM_ADMIN',
    'Admin Istiqra',
    'Mengelola seluruh aplikasi ujian Istiqra',
    [
      {
        codes: [
          'exam-events.read',
          'exam-events.manage',
          'exam-rooms.manage-all',
          'exam-schedules.read',
          'exam-schedules.create',
          'exam-schedules.update',
          'exam-schedules.cancel',
          'exam-schedules.manage',
          'exam-schedules.manage-all',
          'exam-schedules.access-code',
          'exam-settings.manage',
          'exam-questions.read',
          'exam-questions.create',
          'exam-questions.update',
          'exam-questions.delete',
          'exam-questions.approve',
          'exam-questions.manage-all',
          'exam-packages.read',
          'exam-packages.create',
          'exam-packages.update',
          'exam-packages.delete',
          'exam-packages.adjust-key',
          'exam-sessions.read',
          'exam-sessions.release',
          'exam-grading.read',
          'exam-grading.read-all',
          'exam-scores.read',
          'exam-scores.read-all',
          'users.read',
        ],
      },
    ],
  ),
  role('ADMISSION_ADMIN', 'Admin PPDB', 'Mengelola seluruh aplikasi PPDB', [
    { app: 'admission' },
  ]),
  role('HR_ADMIN', 'Admin Kepegawaian', 'Mengelola data pegawai dan jabatan', [
    { app: 'hr' },
  ]),
  role(
    'PRESENCE_ADMIN',
    'Admin Presensi',
    'Mengelola presensi, perangkat dan cuti',
    [{ app: 'presence' }, { codes: ['employees.read'] }],
  ),
  role('PAYROLL_ADMIN', 'Admin Penggajian', 'Mengelola penggajian', [
    { app: 'payroll' },
    { codes: ['employees.read'] },
  ]),
  role(
    'INVENTORY_ADMIN',
    'Admin Inventaris',
    'Mengelola seluruh aplikasi inventaris',
    [{ app: 'inventory' }],
  ),
  role('PORTAL_ADMIN', 'Admin Portal', 'Mengelola website sekolah', [
    { app: 'portal' },
    { modules: ['files'] },
  ]),
  role(
    'SYSTEM_ADMIN',
    'Admin Sistem',
    'Mengelola pengguna, role dan pengaturan',
    [
      { modules: ['users', 'roles', 'school-units', 'sessions'] },
      {
        codes: [
          'permissions.manage',
          'settings.update',
          'audit-logs.read',
          'profiles.read',
        ],
      },
    ],
  ),
  role('OPERATOR', 'Operator', 'Operator sistem sekolah', [
    { exceptModulePrefixes: ['portal-', 'payroll-'] },
    { includes: 'EXAM_ADMIN' },
    { app: 'correspondence' },
    {
      codes: [
        'correspondence-letters.void',
        'correspondence-letters.sign-digital',
        'correspondence-settings.manage',
      ],
    },
  ]),
  role(
    'PRINCIPAL',
    'Kepala Madrasah',
    'Melihat semua data dan memberi persetujuan',
    [
      { everyRead: true },
      {
        codes: [
          'dashboards.read',
          'leave-requests.approve',
          'payroll-runs.approve',
          'inventory-approvals.update',
          'report-cards.publish',
          'admissions.decide',
          'admission-decisions.decide',
          'exam-rooms.read-all',
          'exam-grading.read-all',
          'exam-scores.read-all',
          'finance-reports.export',
          'correspondence-dispositions.manage',
          'correspondence-settings.manage',
          'correspondence-letters.void',
          'correspondence-letters.sign-digital',
        ],
      },
    ],
  ),
  role(
    'CURRICULUM_STAFF',
    'TU Administrasi',
    'Administrasi kelas, rombel dan kalender',
    [
      { modules: ['classrooms', 'enrollments'] },
      {
        codes: [
          'academic-calendars.read',
          'academic-calendars.create',
          'academic-calendars.update',
          'exam-events.read',
          'exam-events.manage',
          'exam-rooms.manage-all',
          'users.read',
          'exam-questions.read',
          'exam-packages.read',
          'exam-schedules.read',
          'exam-schedules.create',
          'exam-schedules.manage',
          'exam-schedules.update',
          'exam-schedules.cancel',
          'exam-schedules.access-code',
          'exam-sessions.read',
          'exam-sessions.release',
          'exam-grading.read',
          'exam-grading.read-all',
          'exam-scores.read',
          'exam-scores.read-all',
          'schedules.read',
          'teaching-assignments.read',
          'report-cards.read',
          'report-cards.create',
          'students.read',
          'subjects.read',
          'semesters.read',
          'academic-years.read',
          'time-slots.read',
          'correspondence-letters.read',
          'correspondence-letters.create',
          'correspondence-letters.update',
          'correspondence-letters.delete',
          'correspondence-letters.void',
          'correspondence-letters.sign-digital',
          'correspondence-incoming.read',
          'correspondence-incoming.create',
          'correspondence-incoming.update',
          'correspondence-incoming.delete',
          'correspondence-dispositions.read',
          'correspondence-dispositions.manage',
          'correspondence-categories.read',
          'correspondence-categories.manage',
          'correspondence-settings.read',
        ],
      },
    ],
  ),
  role(
    'VICE_PRINCIPAL_CURRICULUM',
    'Wakamad Kurikulum',
    'Kurikulum, jadwal dan rapor',
    [
      { includes: 'EXAM_ADMIN' },
      {
        modules: [
          'classrooms',
          'enrollments',
          'curricula',
          'curriculum-subjects',
          'subjects',
          'schedules',
          'time-slots',
          'semesters',
          'academic-years',
          'academic-calendars',
          'academic-calendar-types',
          'academic-settings',
          'teaching-assignments',
        ],
      },
      {
        codes: [
          'report-cards.read',
          'report-cards.create',
          'report-cards.publish',
          'student-scores.read',
          'student-scores.update',
          'student-scores.manage',
          'assessment-items.read',
          'students.read',
          'admissions.read',
          'admission-decisions.read',
          'admission-decisions.decide',
          'admission-late-documents.read',
          'correspondence-letters.read',
          'correspondence-letters.create',
          'correspondence-letters.update',
          'correspondence-letters.delete',
          'correspondence-letters.void',
          'correspondence-letters.sign-digital',
          'correspondence-incoming.read',
          'correspondence-incoming.create',
          'correspondence-incoming.update',
          'correspondence-incoming.delete',
          'correspondence-dispositions.read',
          'correspondence-dispositions.manage',
          'correspondence-categories.read',
          'correspondence-categories.manage',
          'correspondence-settings.read',
        ],
      },
    ],
  ),
  role('STUDENT_AFFAIRS_STAFF', 'TU Kesantrian', 'Data santri dan PPDB', [
    {
      codes: [
        'students.read',
        'students.create',
        'students.update',
        'parents.read',
        'parents.create',
        'parents.update',
        'achievements.read',
        'achievements.create',
        'achievements.update',
        'scholarships.read',
        'scholarships.create',
        'scholarships.update',
        'attendances.read',
        'classrooms.read',
        'enrollments.read',
        'admissions.read',
        'admissions.create',
        'admissions.verify',
        'admission-documents.read',
        'admission-documents.verify',
        'admissions.enroll',
        'admission-enrollments.read',
        'admission-enrollments.process',
        'admission-enrollments.nis',
        'admission-late-documents.read',
        'admission-late-documents.upload',
        'admission-late-documents.verify',
        'admission-waves.read',
        'admission-bank-accounts.read',
        'admission-document-types.read',
        'admission-downloads.read',
        'admission-landing.read',
        'admission-payments.read',
        'correspondence-letters.read',
        'correspondence-letters.create',
        'correspondence-letters.update',
        'correspondence-letters.sign-digital',
        'correspondence-incoming.read',
        'correspondence-incoming.create',
        'correspondence-incoming.update',
        'correspondence-categories.read',
        'correspondence-settings.read',
        'correspondence-dispositions.read-own',
        'correspondence-dispositions.update-own',
      ],
    },
    { modules: ['admission-announcements'] },
  ]),
  role(
    'VICE_PRINCIPAL_STUDENT_AFFAIRS',
    'Wakamad Kesantrian',
    'Kesantrian, kelulusan dan keputusan PPDB',
    [
      { includes: 'STUDENT_AFFAIRS_STAFF' },
      {
        modules: [
          'students',
          'parents',
          'attendances',
          'graduations',
          'achievements',
          'achievement-types',
          'scholarships',
          ...STUDENT_LISTS,
        ],
      },
      {
        codes: [
          'admissions.decide',
          'admission-decisions.read',
          'admission-decisions.decide',
          'exam-events.read',
          'exam-events.manage',
          'exam-schedules.read',
          'exam-schedules.create',
          'exam-schedules.update',
          'exam-schedules.cancel',
          'exam-schedules.manage',
          'exam-schedules.manage-all',
          'exam-schedules.access-code',
          'exam-packages.read',
          'exam-rooms.manage-all',
          'exam-sessions.read',
          'exam-sessions.release',
          'exam-grading.read',
          'exam-grading.read-all',
          'exam-scores.read',
          'exam-scores.read-all',
          'users.read',
        ],
      },
    ],
  ),
  role(
    'HEAD_OF_ADMINISTRATION',
    'Kepala TU',
    'Kepegawaian dan pengaturan presensi',
    [
      { app: 'correspondence' },
      {
        modules: [
          'employees',
          'positions',
          'employment-types',
          'work-patterns',
          'non-working-days',
          'leave-types',
        ],
      },
      {
        codes: [
          'leave-requests.read',
          'leave-requests.approve',
          'presence-records.read',
          'admissions.read',
          'inventory-assets.read',
          'inventory-loans.read',
          'correspondence-letters.void',
          'correspondence-letters.sign-digital',
          'correspondence-settings.manage',
        ],
      },
    ],
  ),
  role('FINANCE_STAFF', 'TU Keuangan', 'Menyiapkan penggajian', [
    {
      codes: [
        'payroll-components.read',
        'payroll-salaries.read',
        'payroll-salaries.update',
        'payroll-runs.read',
        'payroll-runs.create',
        'payroll-runs.update',
        'payroll-payslips.read',
        'employees.read',
        'admissions.read',
        'finance-dashboards.read',
        'finance-accounts.read',
        'finance-funds.read',
        'finance-periods.read',
        'finance-transactions.read',
        'finance-transactions.create',
        'finance-transactions.submit',
        'finance-fund-transfers.read',
        'finance-journals.read',
        'finance-reports.read',
        'finance-reports.export',
        'finance-fee-configs.read',
        'finance-bills.read',
        'finance-bills.create',
        'finance-payments.read',
        'finance-payments.create',
        'finance-savings.read',
        'finance-savings.transact',
        'finance-integrations.read',
        'finance-budgets.read',
      ],
    },
  ]),
  role('TREASURER', 'Bendahara', 'Penggajian dan verifikasi pembayaran PPDB', [
    { includes: 'FINANCE_STAFF' },
    {
      modules: [
        'payroll-components',
        'payroll-salaries',
        'admission-bank-accounts',
        'admission-payments',
      ],
    },
    {
      codes: [
        'payroll-runs.approve',
        'presence-periods.close',
        'admission-waves.read',
        'finance-accounts.manage',
        'finance-funds.manage',
        'finance-periods.close',
        'finance-periods.reopen',
        'finance-transactions.approve',
        'finance-transactions.void',
        'finance-fund-transfers.manage',
        'finance-journals.manage',
        'finance-fee-configs.manage',
        'finance-bills.adjust',
        'finance-bills.void',
        'finance-payments.void',
        'finance-savings.void',
        'finance-integrations.post',
        'finance-budgets.manage',
        'finance-budgets.approve',
      ],
    },
  ]),
  role('PUBLIC_RELATIONS', 'Humas', 'Website dan pengumuman sekolah', [
    { app: 'portal' },
    { modules: ['files', 'announcements'] },
  ]),
  role(
    'HOMEROOM_TEACHER',
    'Wali Kelas',
    'Kehadiran dan rapor kelas perwalian',
    [
      {
        codes: [
          'attendances.read',
          'attendances.update',
          'attendances.manage',
          'homeroom-records.read',
          'homeroom-records.manage',
          'students.read',
          'parents.read',
          'student-scores.read',
          'classrooms.read',
        ],
      },
    ],
  ),
  role(
    'EXAM_SUPERVISOR',
    'Pengawas Ujian',
    'Mengawasi ruang ujian yang ditugaskan',
    [
      {
        codes: ['exam-rooms.supervise', 'exam-sessions.release'],
      },
    ],
  ),
  role(
    'EXAM_TECHNICIAN',
    'Teknisi Ujian',
    'Menjalankan aksi teknis pada ruang ujian yang ditugaskan',
    [
      {
        codes: [
          'exam-rooms.technician',
          'exam-schedules.access-code',
          'exam-schedules.read',
          'exam-sessions.read',
          'exam-sessions.release',
        ],
      },
    ],
  ),
  role(
    'EXTRACURRICULAR_COACH',
    'Pembina Ekskul',
    'Mengisi nilai ekstrakurikuler yang dibina',
    [
      {
        codes: [
          'semesters.read',
          'classrooms.read',
          'enrollments.read',
          'extracurricular-scores.read',
          'extracurricular-scores.manage',
          'extracurricular-members.manage',
        ],
      },
    ],
  ),
  role(
    'EXTRACURRICULAR_COORDINATOR',
    'Koordinator Ekskul',
    'Mengelola ekstrakurikuler, pembina, anggota, dan seluruh nilainya',
    [
      { includes: 'EXTRACURRICULAR_COACH' },
      {
        codes: [
          'extracurricular-scores.manage-all',
          'extracurriculars.read',
          'extracurriculars.manage',
          'achievements.read',
          'achievements.create',
          'achievements.update',
          'achievements.delete',
          'classrooms.read',
          'enrollments.read',
          'employees.read',
        ],
      },
    ],
  ),
  role(
    'COCURRICULAR_TEACHER',
    'Guru Kokurikuler',
    'Mengisi kegiatan dan nilai kokurikuler di kelas yang ditugaskan',
    [
      {
        codes: [
          'semesters.read',
          'classrooms.read',
          'enrollments.read',
          'cocurricular-scores.read',
          'cocurricular-scores.manage',
        ],
      },
    ],
  ),
  role(
    'COCURRICULAR_COORDINATOR',
    'Koordinator Kokurikuler',
    'Menugaskan guru kokurikuler dan mengelola seluruh kelas',
    [
      { includes: 'COCURRICULAR_TEACHER' },
      { codes: ['cocurricular-scores.manage-all', 'employees.read'] },
    ],
  ),
  role('PARENT', 'Orang Tua', 'Orang tua atau wali siswa', []),
  role(
    'EMPLOYEE',
    'Pegawai',
    'Akses mandiri pegawai',
    [{ codes: [...EMPLOYEE_SELF_SERVICE_PERMISSIONS] }],
    true,
  ),
  role(
    'TEACHER',
    'Guru',
    'Institution Teacher',
    [{ codes: TEACHER_CODES() }],
    true,
  ),
  role(
    'STUDENT',
    'Siswa',
    'Institution Student',
    [{ codes: STUDENT_CODES() }],
    true,
  ),
  role(
    'APPLICANT',
    'Pendaftar',
    'Admission Applicant',
    [{ codes: ['admissions.apply'] }],
    true,
  ),
]

const EXPLICIT_ONLY = new Set([
  'admissions.apply',
  'admission-decisions.decide',
  'admission-enrollments.process',
  'admission-enrollments.nis',
  'admission-late-documents.upload',
  'admission-late-documents.verify',
  'exam-questions.read',
  'exam-questions.create',
  'exam-questions.update',
  'exam-questions.delete',
  'exam-questions.approve',
  'exam-questions.manage-all',
  'exam-events.read',
  'exam-events.manage',
  'exam-rooms.read-all',
  'exam-rooms.supervise',
  'exam-rooms.technician',
  'exam-rooms.manage-all',
  'exam-schedules.manage-all',
  'exam-settings.manage',
  'exam-packages.adjust-key',
  'exam-packages.read',
  'exam-packages.create',
  'exam-packages.update',
  'exam-packages.delete',
  'exam-schedules.read',
  'exam-schedules.create',
  'exam-schedules.manage',
  'exam-schedules.update',
  'exam-schedules.cancel',
  'exam-schedules.access-code',
  'exam-sessions.read',
  'exam-sessions.release',
  'exam-sessions.take',
  'exam-grading.read',
  'exam-grading.read-all',
  'exam-grading.grade',
  'exam-grading.manage-all',
  'exam-scores.read',
  'exam-scores.read-all',
  'finance-dashboards.read',
  'finance-accounts.read',
  'finance-accounts.manage',
  'finance-funds.read',
  'finance-funds.manage',
  'finance-periods.read',
  'finance-periods.close',
  'finance-periods.reopen',
  'finance-transactions.read',
  'finance-transactions.create',
  'finance-transactions.submit',
  'finance-transactions.approve',
  'finance-transactions.void',
  'finance-fund-transfers.read',
  'finance-fund-transfers.manage',
  'finance-journals.read',
  'finance-journals.manage',
  'finance-reports.read',
  'finance-reports.export',
  'finance-fee-configs.read',
  'finance-fee-configs.manage',
  'finance-bills.read',
  'finance-bills.create',
  'finance-bills.adjust',
  'finance-bills.void',
  'finance-bills.read-own',
  'finance-payments.read',
  'finance-payments.create',
  'finance-payments.void',
  'finance-savings.read',
  'finance-savings.transact',
  'finance-savings.void',
  'finance-savings.read-own',
  'finance-integrations.read',
  'finance-integrations.post',
  'finance-budgets.read',
  'finance-budgets.manage',
  'finance-budgets.approve',
  'correspondence-letters.void',
  'correspondence-letters.sign-digital',
  'correspondence-settings.manage',
])

function broad(catalog: SystemPermission[]): SystemPermission[] {
  return catalog.filter((p) => !isExplicitOnly(p.code))
}

export function isExplicitOnly(code: string): boolean {
  return EXPLICIT_ONLY.has(code)
}

function selected(grant: Grant, catalog: SystemPermission[]): string[] {
  if ('app' in grant) {
    return broad(catalog)
      .filter((p) => appForModule(p.module) === grant.app)
      .map((p) => p.code)
  }
  if ('modules' in grant) {
    return grant.modules.flatMap((module) => {
      const codes = broad(catalog)
        .filter((p) => p.module === module)
        .map((p) => p.code)
      if (codes.length === 0) throw new Error(`Unknown module ${module}`)
      return codes
    })
  }
  if ('codes' in grant) {
    const known = new Set(catalog.map((p) => p.code))
    for (const code of grant.codes) {
      if (!known.has(code)) throw new Error(`Unknown permission ${code}`)
    }
    return grant.codes
  }
  if ('includes' in grant) return resolveGrants(grant.includes, catalog)
  if ('everyRead' in grant) {
    return catalog.filter((p) => p.action === 'read').map((p) => p.code)
  }
  return broad(catalog)
    .filter(
      (p) =>
        !grant.exceptModulePrefixes.some((prefix) =>
          p.module.startsWith(prefix),
        ),
    )
    .map((p) => p.code)
}

export function resolveGrants(
  code: string,
  catalog: SystemPermission[] = SYSTEM_PERMISSIONS,
): string[] {
  const role = DEFAULT_ROLES.find((candidate) => candidate.code === code)
  if (!role) throw new Error(`Unknown default role ${code}`)
  return [
    ...new Set(role.grants.flatMap((grant) => selected(grant, catalog))),
  ].sort()
}

export function defaultRoleGrantsFor(
  newCodes: ReadonlySet<string>,
): { roleCode: string; codes: string[] }[] {
  if (newCodes.size === 0) return []
  return DEFAULT_ROLES.map((role) => ({
    roleCode: role.code,
    codes: resolveGrants(role.code).filter((code) => newCodes.has(code)),
  })).filter((grant) => grant.codes.length > 0)
}
