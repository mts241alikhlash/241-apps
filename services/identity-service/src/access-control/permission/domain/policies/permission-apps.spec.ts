import { SYSTEM_PERMISSIONS } from '../../constants/permission-codes.constants.js'
import {
  PERMISSION_APPS,
  appForModule,
  classifiedModules,
  isModuleClassified,
} from './permission-apps.policy.js'

describe('permission applications', () => {
  const modules = [...new Set(SYSTEM_PERMISSIONS.map((p) => p.module))].sort()

  it('classifies every module in the catalog', () => {
    const unclassified = modules.filter((m) => !isModuleClassified(m))

    expect(unclassified).toEqual([])
  })

  it('classifies nothing that is not in the catalog', () => {
    const known = new Set(modules)
    const stale = classifiedModules().filter((m) => !known.has(m))

    expect(stale).toEqual([])
  })

  it('files the unprefixed presence modules under presence', () => {
    for (const module of [
      'leave-requests',
      'leave-types',
      'work-patterns',
      'non-working-days',
    ]) {
      expect(appForModule(module)).toBe('presence')
    }
  })

  it('classifies exam operational modules under exam and keeps exam-scores under academic', () => {
    expect(appForModule('exam-packages')).toBe('exam')
    expect(appForModule('exam-questions')).toBe('exam')
    expect(appForModule('exam-schedules')).toBe('exam')
    expect(appForModule('exam-sessions')).toBe('exam')
    expect(appForModule('exam-settings')).toBe('exam')
    expect(appForModule('exam-grading')).toBe('exam')
    expect(appForModule('exam-events')).toBe('exam')
    expect(appForModule('exam-rooms')).toBe('exam')
    expect(appForModule('exam-scores')).toBe('academic')
  })

  it('classifies every new exam code under exam', () => {
    for (const code of [
      'exam-events.read',
      'exam-events.manage',
      'exam-rooms.supervise',
      'exam-rooms.technician',
      'exam-rooms.read-all',
      'exam-rooms.manage-all',
      'exam-packages.adjust-key',
      'exam-grading.read-all',
      'exam-settings.manage',
    ]) {
      const permission = SYSTEM_PERMISSIONS.find((p) => p.code === code)
      expect(permission).toBeDefined()
      expect(appForModule(permission!.module)).toBe('exam')
    }
  })

  it('keeps the keys to the building in the system group', () => {
    for (const module of ['roles', 'permissions', 'users', 'sessions']) {
      expect(appForModule(module)).toBe('platform')
    }
  })

  it('falls back to the group handed out sparingly, not to academic', () => {
    expect(appForModule('a-module-nobody-classified')).toBe('platform')
  })

  it('offers every app key as a labeled group', () => {
    const labeled = new Set(PERMISSION_APPS.map((a) => a.key))
    const used = new Set(modules.map((m) => appForModule(m)))

    for (const app of used) {
      expect(labeled).toContain(app)
    }
  })

  it('classifies every finance module under finance with label Keuangan', () => {
    expect(PERMISSION_APPS).toContainEqual({
      key: 'finance',
      label: 'Keuangan',
    })
    for (const module of [
      'finance-dashboards',
      'finance-accounts',
      'finance-funds',
      'finance-periods',
      'finance-transactions',
      'finance-fund-transfers',
      'finance-journals',
      'finance-reports',
      'finance-fee-configs',
      'finance-bills',
      'finance-payments',
      'finance-savings',
      'finance-integrations',
      'finance-budgets',
    ]) {
      expect(appForModule(module)).toBe('finance')
      expect(isModuleClassified(module)).toBe(true)
    }
  })

  it('classifies every correspondence module under correspondence with label Persuratan', () => {
    expect(PERMISSION_APPS).toContainEqual({
      key: 'correspondence',
      label: 'Persuratan',
    })
    for (const module of [
      'correspondence-letters',
      'correspondence-incoming',
      'correspondence-dispositions',
      'correspondence-categories',
      'correspondence-settings',
    ]) {
      expect(appForModule(module)).toBe('correspondence')
      expect(isModuleClassified(module)).toBe(true)
    }
    for (const code of [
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
    ]) {
      const permission = SYSTEM_PERMISSIONS.find((p) => p.code === code)
      expect(permission).toBeDefined()
      expect(appForModule(permission!.module)).toBe('correspondence')
    }
  })
})
