import { beforeEach, describe, expect, it, vi } from 'vitest'

const { GET, POST, academicGet } = vi.hoisted(() => ({
  GET: vi.fn(),
  POST: vi.fn(),
  academicGet: vi.fn(),
}))

vi.mock('@/shared/api/clients', () => ({
  examClient: { GET, POST },
  academicClient: { GET: academicGet },
}))

import { examBankApi } from './examBankApi'

const ok = (data: unknown) => ({
  data: { data },
  response: new Response(null, { status: 200 }),
})

const okBlob = (blob: Blob) => ({
  data: blob,
  response: new Response(null, { status: 200 }),
})

beforeEach(() => {
  vi.clearAllMocks()
})

describe('examBankApi', () => {
  it('gets the question scope', async () => {
    GET.mockResolvedValue(ok({ all: true, employeeId: null, pairs: [] }))
    await expect(examBankApi.getScope()).resolves.toEqual({
      all: true,
      employeeId: null,
      pairs: [],
    })
    expect(GET).toHaveBeenCalledWith('/exam-questions/scope')
  })

  it('uploads an image as multipart form data', async () => {
    POST.mockResolvedValue(ok({ id: 'f1' }))
    const file = new File(['x'], 'a.png', { type: 'image/png' })
    await expect(examBankApi.uploadImage(file)).resolves.toEqual({ id: 'f1' })
    const [path, options] = POST.mock.calls[0]
    expect(path).toBe('/exam-files')
    expect(options.body).toEqual({ file })
    const form = options.bodySerializer(options.body) as FormData
    expect(form.get('file')).toBe(file)
  })

  it('downloads an image as a blob', async () => {
    const blob = new Blob(['x'])
    GET.mockResolvedValue(okBlob(blob))
    await expect(examBankApi.getImage('a/b')).resolves.toBe(blob)
    expect(GET).toHaveBeenCalledWith('/exam-files/{id}', {
      params: { path: { id: 'a/b' } },
      parseAs: 'blob',
    })
  })

  it('downloads the import template as a blob', async () => {
    const blob = new Blob(['x'])
    GET.mockResolvedValue(okBlob(blob))
    await expect(examBankApi.downloadTemplate('xlsx')).resolves.toBe(blob)
    expect(GET).toHaveBeenCalledWith('/exam-imports/template', {
      params: { query: { format: 'xlsx' } },
      parseAs: 'blob',
    })
  })

  it('passes the vertical layout and the question counts as query values', async () => {
    GET.mockResolvedValue(okBlob(new Blob(['x'])))
    await examBankApi.downloadTemplate('docx', {
      layout: 'vertical',
      counts: { pg: 20, pgKompleks: 10, benarSalah: 10, isian: 0, uraian: 5 },
    })
    expect(GET).toHaveBeenCalledWith('/exam-imports/template', {
      params: {
        query: {
          format: 'docx',
          layout: 'vertical',
          pg: 20,
          pgKompleks: 10,
          benarSalah: 10,
          isian: 0,
          uraian: 5,
        },
      },
      parseAs: 'blob',
    })
  })

  it('imports questions as multipart form data', async () => {
    POST.mockResolvedValue(ok({ created: 1, questionIds: ['q'], errors: [] }))
    const body = { file: new File(['x'], 'soal.xlsx'), packageId: 'p1' }
    await expect(examBankApi.importQuestions(body)).resolves.toEqual({
      created: 1,
      questionIds: ['q'],
      errors: [],
    })
    const [path, options] = POST.mock.calls[0]
    expect(path).toBe('/exam-imports')
    const form = options.bodySerializer(options.body) as FormData
    expect(form.get('packageId')).toBe('p1')
    expect(form.get('file')).toBeInstanceOf(File)
  })

  it('previews an import as multipart form data', async () => {
    const preview = { canSave: true, errors: [], duplicateRows: [] }
    POST.mockResolvedValue(ok(preview))
    const body = { file: new File(['x'], 'soal.xlsx'), packageId: 'p1' }
    await expect(examBankApi.previewImport(body)).resolves.toEqual(preview)
    const [path, options] = POST.mock.calls[0]
    expect(path).toBe('/exam-imports/preview')
    const form = options.bodySerializer(options.body) as FormData
    expect(form.get('packageId')).toBe('p1')
    expect(form.get('file')).toBeInstanceOf(File)
  })

  it('lists grades from the academic contract', async () => {
    academicGet.mockResolvedValue(ok([{ id: 'g' }]))
    const result = await examBankApi.getGrades({ limit: 5 })
    expect(result.data).toEqual([{ id: 'g' }])
    expect(academicGet).toHaveBeenCalledWith('/grades', {
      params: { query: { limit: 5 } },
    })
  })
})
