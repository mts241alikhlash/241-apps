import {
  buildEmployeeTableHtml,
  escapeHtml,
  renderPlaceholders,
} from './placeholder.policy.js'

describe('placeholder.policy', () => {
  it('escapes HTML special characters in substituted placeholder values', () => {
    expect(
      renderPlaceholders('<p>{{nama_siswa}}</p>', {
        nama_siswa: '<script>x</script>',
      }),
    ).toBe('<p>&lt;script&gt;x&lt;/script&gt;</p>')
  })

  it('substitutes known tokens and preserves unknown tokens unchanged', () => {
    expect(
      renderPlaceholders(
        '<p>{{ nama_siswa }} - {{kelas_siswa}} - {{unknown_token}}</p>',
        {
          nama_siswa: 'Ahmad & Budi',
          kelas_siswa: 'VII "A"',
        },
      ),
    ).toBe('<p>Ahmad &amp; Budi - VII &quot;A&quot; - {{unknown_token}}</p>')
  })

  it('builds an HTML-escaped employee table for multi-employee letters', () => {
    const html = buildEmployeeTableHtml([
      {
        name: 'Ustadz <Fulan>',
        position: 'Wakamad & Kurikulum',
        role: 'Ketua Panitia',
      },
      {
        name: "Siti A'isyah",
        position: 'Guru Mapel',
      },
    ])

    expect(html).toContain('<table>')
    expect(html).toContain(
      '<tr><td>1</td><td>Ustadz &lt;Fulan&gt;</td><td>Wakamad &amp; Kurikulum</td><td>Ketua Panitia</td></tr>',
    )
    expect(html).toContain(
      '<tr><td>2</td><td>Siti A&#39;isyah</td><td>Guru Mapel</td><td>-</td></tr>',
    )
    expect(html).not.toContain('<Fulan>')
    expect(buildEmployeeTableHtml([])).toBe('')
    expect(escapeHtml(`a&b<c>d"e'f`)).toBe('a&amp;b&lt;c&gt;d&quot;e&#39;f')
  })
})
