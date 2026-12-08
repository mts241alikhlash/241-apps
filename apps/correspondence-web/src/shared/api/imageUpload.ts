const MAX_IMAGE_BYTES = 5 * 1024 * 1024
const ALLOWED_IMAGE_TYPES = new Set(['image/png', 'image/jpeg', 'image/webp'])

export function validateImageUpload(file: File): string | null {
  if (!ALLOWED_IMAGE_TYPES.has(file.type)) {
    return 'Format gambar harus PNG, JPG, atau WebP.'
  }
  if (file.size === 0) {
    return 'Berkas gambar kosong atau tidak valid.'
  }
  if (file.size > MAX_IMAGE_BYTES) {
    return 'Ukuran gambar maksimal 5 MB.'
  }
  return null
}

export function extractFirstFile(event: Event): File | null {
  const input = event.target as HTMLInputElement | null
  const file = input?.files?.[0] ?? null
  if (input) {
    input.value = ''
  }
  return file
}
