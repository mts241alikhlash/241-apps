export function sanitizeDownloadFilename(
  rawName: string,
  fallback = 'archive',
): string {
  const base = rawName.split(/[\\/]/).pop() ?? ''
  const cleaned = base
    .replace(/[\r\n\t"\\]/g, '_')
    .replace(/[^\x20-\x7E]/g, '_')
    .trim()
  return cleaned || fallback
}
