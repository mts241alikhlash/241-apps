// @vitest-environment happy-dom
import { afterEach, describe, expect, it } from 'vitest'
import { flushPromises, mount } from '@vue/test-utils'
import FinalScoreDetailDialog from './FinalScoreDetailDialog.vue'
import type { FinalScoreStudent } from '../api/finalScoreApi'

const item = (
  name: string,
  type: string,
  score: number | null,
): FinalScoreStudent['items'][number] => ({
  name,
  type,
  score,
  maxScore: 100,
  value: score ?? 0,
})

const student: FinalScoreStudent = {
  enrollmentId: 'e1',
  studentName: 'Ahmad',
  studentNis: '001',
  studentNisn: '9001',
  sumatif: 90,
  sas: 92,
  score: 91,
  predicate: 'A',
  isComplete: true,
  weights: { sumatif: 70, sas: 30 },
  items: [
    item('UH 1', 'DAILY', 90),
    item('UH 2', 'DAILY', 94),
    item('Tugas 1', 'ASSIGNMENT', 85),
    item('ASTS', 'MIDTERM', 91),
    item('ASAS', 'FINAL', 92),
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

  it('shows Sumatif and ASAS with their averages, weights and shares', async () => {
    await open()
    const text = bodyText()

    expect(text).toContain('Sumatif49070360 ÷ 4 = 9063')
    expect(text).toContain('ASAS1923092 ÷ 1 = 9227,6')
  })

  it('closes with the final score, predicate and completion', async () => {
    await open()

    expect(bodyText()).toContain('Nilai Akhir91PredikatAKetuntasanTuntas')
  })

  it('shows an item the student has no score in as empty and counts it as zero', async () => {
    await open({
      student: {
        ...student,
        sas: 0,
        score: 63,
        items: [
          ...student.items.filter((row) => row.type !== 'FINAL'),
          item('ASAS', 'FINAL', null),
        ],
      },
    })
    const text = bodyText()

    expect(text).toContain('Kosong')
    expect(text).toContain('0 ÷ 1 = 0')
  })

  it('says so when the student has no score yet', async () => {
    await open({ student: { ...student, items: [] } })
    expect(bodyText()).toContain('Belum ada nilai untuk siswa ini.')
  })
})
