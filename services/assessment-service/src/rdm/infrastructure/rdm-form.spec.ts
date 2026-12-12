import { encodeRdmForm } from './rdm-form.js'

describe('encodeRdmForm', () => {
  it('encodes nested arrays of objects like jQuery.param', () => {
    expect(
      encodeRdmForm({
        kirimnilai: [{ siswa_id: '1', rapor: '82' }],
        selectKelas: 'x',
      }),
    ).toBe(
      'kirimnilai%5B0%5D%5Bsiswa_id%5D=1&kirimnilai%5B0%5D%5Brapor%5D=82&selectKelas=x',
    )
  })

  it('writes null and undefined as empty values', () => {
    expect(encodeRdmForm({ a: null, b: undefined, c: 0 })).toBe('a=&b=&c=0')
  })

  it('encodes an empty array as nothing', () => {
    expect(encodeRdmForm({ kirimnilai: [], selectKelas: 'k' })).toBe(
      'selectKelas=k',
    )
  })

  it('encodes spaces and symbols', () => {
    expect(encodeRdmForm({ desc: 'Sangat baik & rapi' })).toBe(
      'desc=Sangat%20baik%20%26%20rapi',
    )
  })
})
