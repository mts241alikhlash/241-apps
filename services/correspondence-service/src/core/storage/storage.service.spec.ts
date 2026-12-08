import type { Mock } from 'vitest'
import { InternalServerErrorException, NotFoundException } from '@nestjs/common'
import { Readable } from 'node:stream'
import { StorageService } from './storage.service.js'

function storageWith(send: Mock) {
  const settings: Record<string, unknown> = {
    S3_BUCKET: '241-apps',
    S3_ENDPOINT: 'http://localhost:9000',
    S3_REGION: 'us-east-1',
    S3_ACCESS_KEY_ID: 'key',
    S3_SECRET_ACCESS_KEY: 'secret',
  }
  const storage = new StorageService({
    get: vi.fn((name: string) => settings[name]),
  } as never)
  ;(storage as unknown as { client: { send: Mock } }).client = { send }
  return storage
}

describe('StorageService', () => {
  it('uploads objects to S3 and throws 500 on failure', async () => {
    const sendOk = vi.fn().mockResolvedValue({})
    const key = await storageWith(sendOk).uploadFile(
      Buffer.from('%PDF-1.7'),
      'correspondence/archives/l-1.pdf',
      'application/pdf',
    )

    expect(key).toBe('correspondence/archives/l-1.pdf')
    expect(
      (sendOk.mock.calls[0][0] as { input: Record<string, unknown> }).input,
    ).toMatchObject({
      Bucket: '241-apps',
      Key: 'correspondence/archives/l-1.pdf',
      ContentType: 'application/pdf',
    })

    const sendErr = vi.fn().mockRejectedValue(new Error('s3 down'))
    await expect(
      storageWith(sendErr).uploadFile(
        Buffer.from('%PDF-1.7'),
        'correspondence/archives/l-1.pdf',
        'application/pdf',
      ),
    ).rejects.toBeInstanceOf(InternalServerErrorException)
  })

  it('streams objects with contentType and optional contentLength', async () => {
    const body = Readable.from(['abc'])
    const send = vi.fn().mockResolvedValue({
      Body: body,
      ContentType: 'application/pdf',
      ContentLength: 3,
    })

    const result = await storageWith(send).getObjectStream(
      'correspondence/archives/a.pdf',
    )

    expect(result).toEqual({
      stream: body,
      contentType: 'application/pdf',
      contentLength: 3,
    })
    expect(
      (send.mock.calls[0][0] as { input: Record<string, string> }).input,
    ).toEqual({ Bucket: '241-apps', Key: 'correspondence/archives/a.pdf' })

    const sendNoMeta = vi.fn().mockResolvedValue({ Body: body })
    await expect(
      storageWith(sendNoMeta).getObjectStream('correspondence/assets/logo.png'),
    ).resolves.toEqual({
      stream: body,
      contentType: 'application/octet-stream',
      contentLength: undefined,
    })
  })

  it.each(['NoSuchKey', 'NotFound'])(
    'throws NotFoundException for %s on getObjectStream',
    async (name) => {
      const send = vi
        .fn()
        .mockRejectedValue(Object.assign(new Error('missing'), { name }))

      await expect(storageWith(send).getObjectStream('k')).rejects.toThrow(
        NotFoundException,
      )
    },
  )

  it('throws NotFoundException when Body is absent and 500 on unexpected failure', async () => {
    const sendEmpty = vi.fn().mockResolvedValue({})
    await expect(storageWith(sendEmpty).getObjectStream('k')).rejects.toThrow(
      NotFoundException,
    )

    const sendErr = vi.fn().mockRejectedValue(new Error('connection reset'))
    await expect(
      storageWith(sendErr).getObjectStream('k'),
    ).rejects.toBeInstanceOf(InternalServerErrorException)
  })

  it('deletes objects from S3 and throws 500 on failure', async () => {
    const sendOk = vi.fn().mockResolvedValue({})
    await storageWith(sendOk).deleteFile('correspondence/assets/old.png')
    expect(
      (sendOk.mock.calls[0][0] as { input: Record<string, string> }).input,
    ).toEqual({ Bucket: '241-apps', Key: 'correspondence/assets/old.png' })

    const sendErr = vi.fn().mockRejectedValue(new Error('delete failed'))
    await expect(
      storageWith(sendErr).deleteFile('correspondence/assets/old.png'),
    ).rejects.toBeInstanceOf(InternalServerErrorException)
  })
})
