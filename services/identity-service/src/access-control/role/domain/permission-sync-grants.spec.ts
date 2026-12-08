import { syncPermissions } from '../../../../prisma/seeds/modules/permission-sync.seed.js'
import { DEFAULT_ROLES } from './default-roles.js'
import { SYSTEM_PERMISSIONS } from '../../permission/constants/permission-codes.constants.js'

const NEW_CODES = SYSTEM_PERMISSIONS.map((p) => p.code).filter(
  (code) =>
    code.startsWith('admission-document-types.') ||
    code.startsWith('admission-documents.') ||
    code.startsWith('admission-decisions.') ||
    code.startsWith('admission-downloads.') ||
    code.startsWith('admission-landing.') ||
    code.startsWith('admission-enrollments.'),
)

function fakePrisma(existingCodes: string[], roleCodes: string[]) {
  const permissions = new Map(existingCodes.map((c, i) => [c, `p${i}`]))
  const roles = new Map(roleCodes.map((c, i) => [c, `r${i}`]))
  const grants: { roleId: string; permissionId: string }[] = []
  const roleCode = (id: string) => [...roles].find(([, rid]) => rid === id)![0]
  const permissionCode = (id: string) =>
    [...permissions].find(([, pid]) => pid === id)![0]

  const prisma = {
    permission: {
      findMany: vi.fn(() =>
        Promise.resolve([...permissions].map(([code, id]) => ({ code, id }))),
      ),
      upsert: vi.fn(({ where }: { where: { code: string } }) => {
        if (!permissions.has(where.code)) {
          permissions.set(where.code, `p${permissions.size}`)
        }
        return Promise.resolve({ id: permissions.get(where.code) })
      }),
    },
    role: {
      upsert: vi.fn(({ where }: { where: { code: string } }) => {
        if (!roles.has(where.code)) roles.set(where.code, `r${roles.size}`)
        return Promise.resolve({ id: roles.get(where.code) })
      }),
      findUnique: vi.fn(({ where }: { where: { code: string } }) =>
        Promise.resolve(
          roles.has(where.code)
            ? { id: roles.get(where.code), _count: { rolePermissions: 1 } }
            : null,
        ),
      ),
      findMany: vi.fn(({ where }: { where: { code: { in: string[] } } }) =>
        Promise.resolve(
          where.code.in
            .filter((code) => roles.has(code))
            .map((code) => ({ id: roles.get(code), code })),
        ),
      ),
      create: vi.fn(),
    },
    rolePermission: {
      createMany: vi.fn(
        ({ data }: { data: { roleId: string; permissionId: string }[] }) => {
          grants.push(...data)
          return Promise.resolve({ count: data.length })
        },
      ),
    },
  }
  const grantedTo = (code: string) =>
    [
      ...new Set(
        grants
          .filter((g) => permissionCode(g.permissionId) === code)
          .map((g) => roleCode(g.roleId)),
      ),
    ].sort()
  return { prisma, grantedTo }
}

describe('syncPermissions grants brand-new codes to existing default roles', () => {
  const catalog = SYSTEM_PERMISSIONS.map((p) => p.code)
  const allRoles = DEFAULT_ROLES.map((r) => r.code)
  const before = catalog.filter((code) => !NEW_CODES.includes(code))

  it('gives the download codes to admins, operators and read to staff', async () => {
    const { prisma, grantedTo } = fakePrisma(before, allRoles)
    await syncPermissions(prisma as never)

    expect(grantedTo('admission-downloads.read')).toEqual(
      expect.arrayContaining([
        'ADMISSION_ADMIN',
        'OPERATOR',
        'STUDENT_AFFAIRS_STAFF',
        'SUPER_ADMIN',
      ]),
    )
    expect(grantedTo('admission-downloads.read')).not.toContain('TREASURER')
    expect(grantedTo('admission-downloads.delete')).not.toContain(
      'STUDENT_AFFAIRS_STAFF',
    )
  })

  it('gives the landing codes to admins, operators and read to staff', async () => {
    const { prisma, grantedTo } = fakePrisma(before, allRoles)
    await syncPermissions(prisma as never)

    expect(grantedTo('admission-landing.read')).toEqual(
      expect.arrayContaining([
        'ADMISSION_ADMIN',
        'OPERATOR',
        'STUDENT_AFFAIRS_STAFF',
        'SUPER_ADMIN',
      ]),
    )
    expect(grantedTo('admission-landing.read')).not.toContain('TREASURER')
    expect(grantedTo('admission-landing.publish')).not.toContain(
      'STUDENT_AFFAIRS_STAFF',
    )
  })

  it('gives a new code to the default roles that define it', async () => {
    const { prisma, grantedTo } = fakePrisma(before, allRoles)
    await syncPermissions(prisma as never)

    const read = grantedTo('admission-document-types.read')
    expect(read).toEqual(
      expect.arrayContaining([
        'ADMISSION_ADMIN',
        'OPERATOR',
        'STUDENT_AFFAIRS_STAFF',
        'SUPER_ADMIN',
      ]),
    )
    expect(read).not.toContain('TREASURER')
    expect(grantedTo('admission-document-types.delete')).not.toContain(
      'STUDENT_AFFAIRS_STAFF',
    )
    const verify = grantedTo('admission-documents.verify')
    expect(verify).toEqual(
      expect.arrayContaining([
        'ADMISSION_ADMIN',
        'OPERATOR',
        'STUDENT_AFFAIRS_STAFF',
        'SUPER_ADMIN',
      ]),
    )
    expect(verify).not.toContain('TREASURER')
    const decide = grantedTo('admission-decisions.decide')
    expect(decide).toEqual(
      expect.arrayContaining([
        'PRINCIPAL',
        'VICE_PRINCIPAL_CURRICULUM',
        'VICE_PRINCIPAL_STUDENT_AFFAIRS',
        'SUPER_ADMIN',
      ]),
    )
    expect(decide).not.toContain('ADMISSION_ADMIN')
    expect(decide).not.toContain('OPERATOR')
    expect(grantedTo('admission-decisions.read')).toEqual(
      expect.arrayContaining(['ADMISSION_ADMIN', 'OPERATOR', 'PRINCIPAL']),
    )
    const process = grantedTo('admission-enrollments.process')
    expect(process).toEqual(
      expect.arrayContaining([
        'STUDENT_AFFAIRS_STAFF',
        'VICE_PRINCIPAL_STUDENT_AFFAIRS',
        'SUPER_ADMIN',
      ]),
    )
    expect(process).not.toContain('ADMISSION_ADMIN')
    expect(process).not.toContain('OPERATOR')
    expect(grantedTo('admission-enrollments.read')).toEqual(
      expect.arrayContaining([
        'ADMISSION_ADMIN',
        'OPERATOR',
        'STUDENT_AFFAIRS_STAFF',
      ]),
    )
  })

  it('leaves existing roles alone once the code is already in the database', async () => {
    const { prisma, grantedTo } = fakePrisma(catalog, allRoles)
    await syncPermissions(prisma as never)

    expect(
      grantedTo('admission-document-types.read').filter(
        (code) => code !== 'SUPER_ADMIN',
      ),
    ).toEqual([])
  })

  it('grants the new exam read-only and settings codes to their standardized roles', async () => {
    const examNewCodes = [
      'exam-grading.read-all',
      'exam-rooms.read-all',
      'exam-settings.manage',
    ]
    const beforeExam = catalog.filter((code) => !examNewCodes.includes(code))
    const { prisma, grantedTo } = fakePrisma(beforeExam, allRoles)
    await syncPermissions(prisma as never)

    expect(grantedTo('exam-grading.read-all')).toEqual([
      'CURRICULUM_STAFF',
      'EXAM_ADMIN',
      'OPERATOR',
      'PRINCIPAL',
      'SUPER_ADMIN',
      'VICE_PRINCIPAL_CURRICULUM',
      'VICE_PRINCIPAL_STUDENT_AFFAIRS',
    ])
    expect(grantedTo('exam-rooms.read-all')).toEqual([
      'PRINCIPAL',
      'SUPER_ADMIN',
    ])
    expect(grantedTo('exam-settings.manage')).toEqual([
      'EXAM_ADMIN',
      'OPERATOR',
      'SUPER_ADMIN',
      'VICE_PRINCIPAL_CURRICULUM',
    ])
  })

  it('grants new finance codes to FINANCE_STAFF, TREASURER, PRINCIPAL, and SUPER_ADMIN without OPERATOR', async () => {
    const financeNewCodes = [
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
    ]
    const beforeFinance = catalog.filter(
      (code) => !financeNewCodes.includes(code),
    )
    const { prisma, grantedTo } = fakePrisma(beforeFinance, allRoles)
    await syncPermissions(prisma as never)

    expect(grantedTo('finance-dashboards.read')).toEqual([
      'FINANCE_STAFF',
      'PRINCIPAL',
      'SUPER_ADMIN',
      'TREASURER',
    ])
    expect(grantedTo('finance-reports.export')).toEqual([
      'FINANCE_STAFF',
      'PRINCIPAL',
      'SUPER_ADMIN',
      'TREASURER',
    ])
    expect(grantedTo('finance-transactions.create')).toEqual([
      'FINANCE_STAFF',
      'SUPER_ADMIN',
      'TREASURER',
    ])
    expect(grantedTo('finance-transactions.approve')).toEqual([
      'SUPER_ADMIN',
      'TREASURER',
    ])
    expect(grantedTo('finance-periods.close')).toEqual([
      'SUPER_ADMIN',
      'TREASURER',
    ])
  })

  it('grants Stage 2 finance codes to FINANCE_STAFF, TREASURER, PRINCIPAL, STUDENT, and SUPER_ADMIN without OPERATOR', async () => {
    const stage2Codes = [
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
    ]
    const beforeStage2 = catalog.filter((code) => !stage2Codes.includes(code))
    const { prisma, grantedTo } = fakePrisma(beforeStage2, allRoles)
    await syncPermissions(prisma as never)

    expect(grantedTo('finance-fee-configs.read')).toEqual([
      'FINANCE_STAFF',
      'PRINCIPAL',
      'SUPER_ADMIN',
      'TREASURER',
    ])
    expect(grantedTo('finance-bills.read')).toEqual([
      'FINANCE_STAFF',
      'PRINCIPAL',
      'SUPER_ADMIN',
      'TREASURER',
    ])
    expect(grantedTo('finance-payments.read')).toEqual([
      'FINANCE_STAFF',
      'PRINCIPAL',
      'SUPER_ADMIN',
      'TREASURER',
    ])
    expect(grantedTo('finance-savings.read')).toEqual([
      'FINANCE_STAFF',
      'PRINCIPAL',
      'SUPER_ADMIN',
      'TREASURER',
    ])
    expect(grantedTo('finance-bills.create')).toEqual([
      'FINANCE_STAFF',
      'SUPER_ADMIN',
      'TREASURER',
    ])
    expect(grantedTo('finance-payments.create')).toEqual([
      'FINANCE_STAFF',
      'SUPER_ADMIN',
      'TREASURER',
    ])
    expect(grantedTo('finance-savings.transact')).toEqual([
      'FINANCE_STAFF',
      'SUPER_ADMIN',
      'TREASURER',
    ])
    expect(grantedTo('finance-fee-configs.manage')).toEqual([
      'SUPER_ADMIN',
      'TREASURER',
    ])
    expect(grantedTo('finance-bills.adjust')).toEqual([
      'SUPER_ADMIN',
      'TREASURER',
    ])
    expect(grantedTo('finance-bills.void')).toEqual([
      'SUPER_ADMIN',
      'TREASURER',
    ])
    expect(grantedTo('finance-payments.void')).toEqual([
      'SUPER_ADMIN',
      'TREASURER',
    ])
    expect(grantedTo('finance-savings.void')).toEqual([
      'SUPER_ADMIN',
      'TREASURER',
    ])
    expect(grantedTo('finance-bills.read-own')).toEqual([
      'STUDENT',
      'SUPER_ADMIN',
    ])
    expect(grantedTo('finance-savings.read-own')).toEqual([
      'STUDENT',
      'SUPER_ADMIN',
    ])
  })

  it('grants Stage 3 finance codes to FINANCE_STAFF, TREASURER, PRINCIPAL, and SUPER_ADMIN without OPERATOR or STUDENT', async () => {
    const stage3Codes = [
      'finance-integrations.read',
      'finance-integrations.post',
      'finance-budgets.read',
      'finance-budgets.manage',
      'finance-budgets.approve',
    ]
    const beforeStage3 = catalog.filter((code) => !stage3Codes.includes(code))
    const { prisma, grantedTo } = fakePrisma(beforeStage3, allRoles)
    await syncPermissions(prisma as never)

    expect(grantedTo('finance-integrations.read')).toEqual([
      'FINANCE_STAFF',
      'PRINCIPAL',
      'SUPER_ADMIN',
      'TREASURER',
    ])
    expect(grantedTo('finance-budgets.read')).toEqual([
      'FINANCE_STAFF',
      'PRINCIPAL',
      'SUPER_ADMIN',
      'TREASURER',
    ])
    expect(grantedTo('finance-integrations.post')).toEqual([
      'SUPER_ADMIN',
      'TREASURER',
    ])
    expect(grantedTo('finance-budgets.manage')).toEqual([
      'SUPER_ADMIN',
      'TREASURER',
    ])
    expect(grantedTo('finance-budgets.approve')).toEqual([
      'SUPER_ADMIN',
      'TREASURER',
    ])
  })

  it('grants new correspondence codes to the expected default roles', async () => {
    const correspondenceCodes = [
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
      'correspondence-dispositions.read-own',
      'correspondence-dispositions.update-own',
      'correspondence-categories.read',
      'correspondence-categories.manage',
      'correspondence-settings.read',
      'correspondence-settings.manage',
    ]
    const beforeCorrespondence = catalog.filter(
      (code) => !correspondenceCodes.includes(code),
    )
    const { prisma, grantedTo } = fakePrisma(beforeCorrespondence, allRoles)
    await syncPermissions(prisma as never)

    expect(grantedTo('correspondence-settings.manage')).toEqual([
      'HEAD_OF_ADMINISTRATION',
      'OPERATOR',
      'PRINCIPAL',
      'SUPER_ADMIN',
    ])
    expect(grantedTo('correspondence-letters.sign-digital')).toEqual([
      'CURRICULUM_STAFF',
      'HEAD_OF_ADMINISTRATION',
      'OPERATOR',
      'PRINCIPAL',
      'STUDENT_AFFAIRS_STAFF',
      'SUPER_ADMIN',
      'VICE_PRINCIPAL_CURRICULUM',
      'VICE_PRINCIPAL_STUDENT_AFFAIRS',
    ])
    expect(grantedTo('correspondence-dispositions.read-own')).toEqual([
      'EMPLOYEE',
      'HEAD_OF_ADMINISTRATION',
      'OPERATOR',
      'STUDENT_AFFAIRS_STAFF',
      'SUPER_ADMIN',
      'TEACHER',
      'VICE_PRINCIPAL_STUDENT_AFFAIRS',
    ])
  })
})
