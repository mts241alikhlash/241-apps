import { describe, expect, it } from 'vitest'
import { KOP_SURAT } from '../../../shared/print/kop-surat.js'
import { buildLeggerHtml } from './legger-template.js'

const header = {
  className: 'VII-A',
  semesterName: 'Ganjil',
  academicYearName: '2026/2027',
}

describe('buildLeggerHtml', () => {
  it('opens every block with the madrasah letterhead', () => {
    const subjects = Array.from({ length: 20 }, (_, i) => ({
      subjectId: `s${i}`,
      name: `Mapel ${i}`,
      code: null,
      group: null,
    }))
    const html = buildLeggerHtml(header, {
      classroomId: 'c',
      semesterId: 'sem',
      subjects,
      students: [],
    })

    const blocks = html.split('<section class="block">').slice(1)
    expect(blocks).toHaveLength(2)
    for (const block of blocks) {
      expect(block.indexOf(`src="${KOP_SURAT}"`)).toBeGreaterThanOrEqual(0)
      expect(block.indexOf(`src="${KOP_SURAT}"`)).toBeLessThan(
        block.indexOf('<h1>LEGGER NILAI</h1>'),
      )
    }
  })
})
