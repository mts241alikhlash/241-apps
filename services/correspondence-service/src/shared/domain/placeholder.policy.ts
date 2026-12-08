const HTML_ESCAPE_MAP: Record<string, string> = {
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
  "'": '&#39;',
}

export function escapeHtml(value: string): string {
  return value.replace(/[&<>"']/g, (char) => HTML_ESCAPE_MAP[char] ?? char)
}

export function renderPlaceholders(
  template: string,
  values: Record<string, string>,
): string {
  return template.replace(
    /\{\{\s*([a-zA-Z0-9_]+)\s*\}\}/g,
    (match, key: string) => {
      if (!Object.hasOwn(values, key)) {
        return match
      }
      return escapeHtml(values[key] ?? '')
    },
  )
}

export interface EmployeeTableRow {
  name: string
  position: string
  role?: string
}

export function buildEmployeeTableHtml(
  rows: readonly EmployeeTableRow[],
): string {
  if (rows.length === 0) {
    return ''
  }
  const body = rows
    .map(
      (row, index) =>
        `<tr><td>${index + 1}</td><td>${escapeHtml(row.name)}</td><td>${escapeHtml(row.position)}</td><td>${row.role ? escapeHtml(row.role) : '-'}</td></tr>`,
    )
    .join('')
  return `<table><thead><tr><th>No</th><th>Nama</th><th>Jabatan</th><th>Tugas</th></tr></thead><tbody>${body}</tbody></table>`
}
