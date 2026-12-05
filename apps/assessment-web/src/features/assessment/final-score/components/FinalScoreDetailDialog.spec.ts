// @vitest-environment happy-dom
import { afterEach, describe, expect, it } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'
import FinalScoreDetailDialog from './FinalScoreDetailDialog.vue'
import type { FinalScoreStudent } from '../api/finalScoreApi'

const student: FinalScoreStudent = {
  enrollmentId: 'e1',
  studentName: 'Ahmad',
  studentNis: '001',
  studentNisn: '9001',
  daily: 92,
  practical: null,
  assignment: 85,
  midterm: 91,
  final: 92,
  score: 91.7,
  predicate: 'A',
  isComplete: true,
  typeWeights: { DAILY: 40, ASSIGNMENT: 0, MIDTERM: 30, FINAL: 30 },
  items: [
    { name: 'UH 1', type: 'DAILY', score: 90, maxScore: 100, weight: 1 },
    { name: 'UH 2', type: 'DAILY', score: 94, maxScore: 100, weight: 1 },
    {
      name: 'Tugas 1',
      type: 'ASSIGNMENT',
      score: 85,
      maxScore: 100,
      weight: 1,
    },
    { name: 'ASTS', type: 'MIDTERM', score: 91, maxScore: 100, weight: 1 },
    { name: 'ASAS', type: 'FINAL', score: 92, maxScore: 100, weight: 1 },
  ],
}

let mounted: ReturnType<typeof mount> | null = null

afterEach(() => {
  mounted?.unmount()
  mounted = null
  document.body.innerHTML = ''
})

async function open(
  props: Partial<{ student: FinalScoreStudent | null }> = {},
) {
  const w = mount(FinalScoreDetailDialog, {
    props: {
      open: true,
      student,
      subjectName: 'Bahasa Arab',
      passingScore: 75,
      ...props,
    },
    attachTo: document.body,
  })
  mounted = w
  await flushPromises()
  return w
}

const bodyText = () => document.body.textContent ?? ''

describe('FinalScoreDetailDialog', () => {
  it('titles the dialog with the student name only', async () => {
    await open()
    expect(
      document.querySelector('[role="dialog"] h2')?.textContent?.trim(),
    ).toBe('Ahmad')
  })

  it('shows each type with its average, weight and weighted share', async () => {
    await open()
    const text = bodyText()

    expect(text).toContain('184 ÷ 2 = 92')
    expect(text).toContain('36,8')
    expect(text).toContain('27,3')
    expect(text).toContain('27,6')
  })

  it('closes with the final score, predicate and completion', async () => {
    await open()

    expect(bodyText()).toContain('Nilai Akhir91,7PredikatAKetuntasanTuntas')
  })

  it('counts a type the student has no score in as zero', async () => {
    await open({
      student: {
        ...student,
        final: null,
        score: 64.4,
        missingTypes: ['FINAL'],
        items: student.items.filter((item) => item.type !== 'FINAL'),
      },
    })
    const text = bodyText()

    expect(text).toContain('ASAS0030Belum ada nilai, dihitung 00')
  })

  it('says so when the student has no score yet', async () => {
    await open({ student: { ...student, items: [] } })
    expect(bodyText()).toContain('Belum ada nilai untuk siswa ini.')
  })
})
