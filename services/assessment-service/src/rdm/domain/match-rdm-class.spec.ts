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

  it('matches app dashed class names to RDM dotted ones', () => {
    const entries = [entry('a', 'IX.A', 'Informatika')]
    expect(matchRdmClass(entries, 'IX-A', 'Informatika')).toEqual({
      match: entries[0],
    })
  })

  it('falls back to the only RDM entry of the class when no subject matches', () => {
    const entries = [
      entry('a', 'VIII.A', 'Seni dan Budaya'),
      entry('b', 'IX.A', 'Informatika'),
    ]
    expect(matchRdmClass(entries, 'VIII-A', 'Prakarya')).toEqual({
      match: entries[0],
    })
  })

  it('returns ambiguous when the class has several other subjects', () => {
    const entries = [
      entry('a', 'VIII.A', 'Seni dan Budaya'),
      entry('b', 'VIII.A', 'Informatika'),
    ]
    expect(matchRdmClass(entries, 'VIII-A', 'Prakarya')).toEqual({
      error: 'ambiguous',
      offered: entries,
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
    expect(matchRdmClass(entries, 'IX.B', 'Informatika')).toEqual({
      error: 'none',
      offered: entries,
    })
  })
})
