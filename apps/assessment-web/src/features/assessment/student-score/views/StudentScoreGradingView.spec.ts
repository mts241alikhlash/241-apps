// @vitest-environment happy-dom
import { mount } from '@vue/test-utils'
import { describe, expect, it, vi } from 'vitest'
import StudentScoreGradingView from './StudentScoreGradingView.vue'

const mockPermissions = vi.hoisted(() => ({ list: [] as string[] }))

vi.mock('vue-router', () => ({
  useRoute: () => ({ params: { assessmentItemId: 'item-1' }, query: {} }),
  useRouter: () => ({ push: vi.fn() }),
}))

vi.mock('@mts241alikhlash/platform/auth', () => ({
  useRoleGuard: () => ({
    can: (...permissions: string[]) =>
      permissions.some((p) => mockPermissions.list.includes(p)),
  }),
}))

vi.mock('@mts241alikhlash/web-shared/composables/useBreadcrumbs', () => ({
  useBreadcrumbs: () => ({ setBreadcrumbs: vi.fn() }),
}))

vi.mock('../components/StudentScoreInputTable.vue', () => ({
  default: { name: 'StudentScoreInputTable', render: () => null },
}))

vi.mock('../composables/useStudentScore', async () => {
  const { ref } = await import('vue')
  return {
    useStudentScore: () => ({
      assessmentItem: ref({ type: 'DAILY', maxScore: 100 }),
      roster: ref([{ enrollmentId: 'enr-1', score: 80 }]),
      loading: ref(false),
      isSaving: ref(false),
      formError: ref(''),
      fetchRoster: vi.fn(),
      saveRoster: vi.fn(),
    }),
  }
})

function saveButtonShown(): boolean {
  const wrapper = mount(StudentScoreGradingView, {
    global: { stubs: { Dialog: true, DialogContent: true } },
  })
  const shown = wrapper.text().includes('Simpan')
  wrapper.unmount()
  return shown
}

describe('StudentScoreGradingView save footer', () => {
  it('shows Simpan to a teacher who grades only their assigned items', () => {
    mockPermissions.list = ['student-scores.manage-assigned']
    expect(saveButtonShown()).toBe(true)
  })

  it('hides Simpan from a user with no scoring permission', () => {
    mockPermissions.list = []
    expect(saveButtonShown()).toBe(false)
  })
})
