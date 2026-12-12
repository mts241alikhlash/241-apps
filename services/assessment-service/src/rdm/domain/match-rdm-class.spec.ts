import { matchRdmClass } from './match-rdm-class.js'

const entry = (
  selectKelas: string,
  className: string,
  subjectName: string,
) => ({
  selectKelas,
  className,
  subjectName,
})

describe('matchRdmClass', () => {
  it('matches class names ignoring spaces, dots and case', () => {
    const entries = [
      entry('a', 'IX.A', 'Informatika'),
      entry('b', 'IX.B', 'Informatika'),
    ]
    expect(matchRdmClass(entries, 'ix a', ' informatika ')).toEqual({
      match: entries[0],
    })
    expect(matchRdmClass(entries, 'IXA', 'Informatika')).toEqual({
      match: entries[0],
    })
  })

  it('matchRdmClass returns ambiguous for two equal entries', () => {
    const entries = [
      entry('a', 'IX.A', 'Informatika'),
      entry('b', 'IX A', 'informatika'),
    ]
    expect(matchRdmClass(entries, 'IX.A', 'Informatika')).toEqual({
      error: 'ambiguous',
      offered: entries,
    })
  })

  it('returns none with every entry offered', () => {
    const entries = [entry('a', 'IX.A', 'Informatika')]
    expect(matchRdmClass(entries, 'IX.A', 'Prakarya')).toEqual({
      error: 'none',
      offered: entries,
    })
  })
})
