// @vitest-environment happy-dom
import { afterEach, describe, expect, it, vi } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'
import { createPinia } from 'pinia'
import { createMemoryHistory, createRouter } from 'vue-router'

vi.mock('@/features/lookup/semester', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  semesterApi: {
    getSemesters: vi.fn().mockResolvedValue({
      data: { data: [{ id: 'sem-1', isActive: true }] },
    }),
  },
}))

const student = (
  id: string,
  score: number | null,
  isComplete: boolean | null,
) => ({
  enrollmentId: id,
  studentName: `Siswa ${id}`,
  studentNis: id,
  studentNisn: null,
  daily: score,
  assignment: null,
  midterm: null,
  final: null,
  score,
  predicate: score === null ? null : 'B',
  isComplete,
  typeWeights: {},
  items: [],
})

const saveManual = vi.hoisted(() => vi.fn().mockResolvedValue({}))
const downloadPdf = vi.hoisted(() =>
  vi.fn().mockResolvedValue({ data: new Blob(['%PDF']) }),
)
const classroom = vi.hoisted(() => (id: string, level: number) => ({
  id,
  code: `${level}A`,
  name: null,
  gradeId: `g${level}`,
  gradeName: `Kelas ${level}`,
  gradeLevel: level,
}))
const fixture = vi.hoisted(() => ({
  classrooms: [] as ReturnType<typeof classroom>[],
  subject: {},
}))
const submit = vi.hoisted(() => vi.fn().mockResolvedValue({}))

vi.mock('../api/finalScoreApi', () => ({
  finalScoreApi: {
    saveManual,
    submit,
    downloadPdf,
    getClassrooms: vi.fn(() =>
      Promise.resolve({ data: { data: fixture.classrooms } }),
    ),
    getClassroom: vi.fn((classroomId: string) =>
      Promise.resolve({
        data: {
          data: {
            classroomId,
            semesterId: 'sem-1',
            subjects: [
              {
                subjectId: 'mtk',
                name: 'Matematika',
                code: null,
                passingScore: 75,
                canEditManual: true,
                submission: null,
                hasUnsentChanges: false,
                students:
                  classroomId === 'c7a'
                    ? [student('a', 80, true), student('b', 60, false)]
                    : [student('c', 90, true)],
                ...fixture.subject,
              },
            ],
          },
        },
      }),
    ),
  },
}))

interface RdmAccountFixture {
  configured: boolean
  username: string | null
  verifiedAt: string | null
}
const rdmAccount = vi.hoisted(() => {
  const value: RdmAccountFixture = {
    configured: true,
    username: 'guru',
    verifiedAt: null,
  }
  return { value }
})
vi.mock('../../rdm/api/rdmApi', () => ({
  rdmApi: {
    getAccount: vi.fn(() =>
      Promise.resolve({ data: { data: rdmAccount.value } }),
    ),
    push: vi.fn(),
  },
}))

import FinalScoreView from './FinalScoreView.vue'

async function mountAt(path: string) {
  const router = createRouter({
    history: createMemoryHistory(),
    routes: [{ path: '/report-card/final-scores', component: FinalScoreView }],
  })
  await router.push(path)
  await router.isReady()
  const w = mount(FinalScoreView, {
    global: { plugins: [router, createPinia()], stubs: { ActionCell: true } },
  })
  await flushPromises()
  return { w, router }
}

const rows = (w: ReturnType<typeof mount>) =>
  w.findAll('tbody tr').map((tr) => tr.findAll('td').map((td) => td.text()))

afterEach(() => {
  document.body.innerHTML = ''
  fixture.subject = {}
})

const button = (w: ReturnType<typeof mount>, label: string) =>
  w.findAll('button').find((b) => b.text() === label)

describe('FinalScoreView', () => {
  it('waits for a class when several are open', async () => {
    fixture.classrooms = [classroom('c7a', 7), classroom('c8a', 8)]
    const { w } = await mountAt('/report-card/final-scores')

    expect(w.text()).toContain('Pilih tingkat dan kelas terlebih dahulu.')
  })

  it('picks the only class and subject and lists its students', async () => {
    fixture.classrooms = [classroom('c7a', 7)]
    const { w } = await mountAt('/report-card/final-scores')

    const names = rows(w).map((r) => r.find((c) => c.startsWith('Siswa')))
    expect(names).toEqual(['Siswa a', 'Siswa b'])
  })

  it('saves a manual final score for the whole class', async () => {
    fixture.classrooms = [classroom('c7a', 7)]
    const { w } = await mountAt('/report-card/final-scores')
    await w
      .findAll('button')
      .find((b) => b.text() === 'Ubah')!
      .trigger('click')
    await w.find('input[aria-label="Nilai ubah Siswa a"]').setValue('88')
    await flushPromises()
    await w
      .findAll('button')
      .find((b) => b.text() === 'Simpan')!
      .trigger('click')
    await flushPromises()

    expect(saveManual).toHaveBeenCalledWith(
      'c7a',
      'mtk',
      [
        { enrollmentId: 'a', score: 88 },
        { enrollmentId: 'b', score: null },
      ],
      'sem-1',
    )
  })

  it('prints the shown subject of the class', async () => {
    fixture.classrooms = [classroom('c7a', 7)]
    const open = vi.spyOn(window, 'open').mockReturnValue(null)
    const { w } = await mountAt('/report-card/final-scores')
    await w
      .findAll('button')
      .find((b) => b.text() === 'Cetak')!
      .trigger('click')
    await flushPromises()

    expect(downloadPdf).toHaveBeenCalledWith('c7a', 'mtk', 'sem-1')
    expect(open).toHaveBeenCalledOnce()
  })

  describe('sending to the homeroom teacher', () => {
    it('sends the subject after confirming', async () => {
      fixture.classrooms = [classroom('c7a', 7)]
      const { w } = await mountAt('/report-card/final-scores')

      await button(w, 'Kirim ke Wali Kelas')!.trigger('click')
      await flushPromises()
      expect(document.body.textContent).toContain('Kirim nilai ke wali kelas?')
      const confirm = [...document.body.querySelectorAll('button')].find(
        (b) => b.textContent?.trim() === 'Ya, Kirim',
      )!
      confirm.click()
      await flushPromises()

      expect(submit).toHaveBeenCalledWith('c7a', 'mtk', 'sem-1')
    })

    it('keeps the page when sending fails', async () => {
      fixture.classrooms = [classroom('c7a', 7)]
      submit.mockRejectedValueOnce(new Error('400'))
      const { w } = await mountAt('/report-card/final-scores')

      await button(w, 'Kirim ke Wali Kelas')!.trigger('click')
      await flushPromises()
      ;[...document.body.querySelectorAll('button')]
        .find((b) => b.textContent?.trim() === 'Ya, Kirim')!
        .click()
      await flushPromises()

      expect(submit).toHaveBeenCalled()
      expect(w.text()).toContain('Nilai Akhir')
      expect(button(w, 'Kirim ke Wali Kelas')).toBeDefined()
    })

    it('shows when the subject was sent', async () => {
      fixture.classrooms = [classroom('c7a', 7)]
      fixture.subject = {
        submission: {
          submittedAt: '2026-12-05T03:20:00Z',
          submittedByName: 'Bu Guru',
        },
      }
      const { w } = await mountAt('/report-card/final-scores')

      expect(w.text()).toContain('Dikirim 5 Des 2026')
      expect(w.text()).toContain('oleh Bu Guru')
    })

    it('warns about unsent changes', async () => {
      fixture.classrooms = [classroom('c7a', 7)]
      fixture.subject = {
        submission: {
          submittedAt: '2026-12-05T03:20:00Z',
          submittedByName: null,
        },
        hasUnsentChanges: true,
      }
      const { w } = await mountAt('/report-card/final-scores')

      expect(w.text()).toContain('Ada perubahan yang belum dikirim')
    })

    it('shows an unsent subject to the homeroom teacher as Belum dikirim', async () => {
      fixture.classrooms = [classroom('c7a', 7)]
      fixture.subject = {
        canEditManual: false,
        students: [student('a', null, null)],
      }
      const { w } = await mountAt('/report-card/final-scores')

      expect(button(w, 'Kirim ke Wali Kelas')).toBeUndefined()
      expect(w.text()).toContain('Belum dikirim')
      expect(w.text()).toContain(
        'Guru pengampu belum mengirim nilai mapel ini.',
      )
    })
  })

  describe('RDM push button', () => {
    const sent = {
      teachingAssignmentId: 'ta-mtk',
      submission: {
        submittedAt: '2026-12-11T06:48:00Z',
        submittedByName: null,
      },
    }

    it('offers the RDM push for a subject sent to the homeroom teacher', async () => {
      fixture.classrooms = [classroom('c7a', 7)]
      fixture.subject = sent
      const { w } = await mountAt('/report-card/final-scores')

      expect(button(w, 'Kirim ke RDM')).toBeTruthy()
    })

    it('hides the RDM push before the subject is sent', async () => {
      fixture.classrooms = [classroom('c7a', 7)]
      fixture.subject = { teachingAssignmentId: 'ta-mtk' }
      const { w } = await mountAt('/report-card/final-scores')

      expect(button(w, 'Kirim ke RDM')).toBeUndefined()
    })

    it('hides the RDM push when the integration is not configured', async () => {
      fixture.classrooms = [classroom('c7a', 7)]
      fixture.subject = sent
      rdmAccount.value = { configured: false, username: null, verifiedAt: null }
      const { w } = await mountAt('/report-card/final-scores')

      expect(button(w, 'Kirim ke RDM')).toBeUndefined()
      rdmAccount.value = {
        configured: true,
        username: 'guru',
        verifiedAt: null,
      }
    })
  })
})
