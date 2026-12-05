import type { Mock } from 'vitest'
import { InternalServerErrorException, NotFoundException } from '@nestjs/common'
import { Readable } from 'node:stream'
import { StorageService } from './storage.service.js'

function storageWith(send: Mock) {
  const settings: Record<string, unknown> = {
    S3_BUCKET: 'bucket',
    S3_SIGNED_URL_EXPIRY_SECONDS: 60,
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

describe('StorageService.getObject', () => {
  it('returns the stream with normalized type and length', async () => {
    const body = Readable.from(['abc'])
    const send = vi.fn().mockResolvedValue({
      Body: body,
      ContentType: 'image/webp',
      ContentLength: 3,
    })

    const result = await storageWith(send).getObject('portal/files/hero.webp')

    expect(result).toEqual({
      stream: body,
      contentType: 'image/webp',
      contentLength: 3,
    })
    expect(send).toHaveBeenCalledTimes(1)
    expect(
      (send.mock.calls[0][0] as { input: Record<string, string> }).input,
    ).toEqual({ Bucket: 'bucket', Key: 'portal/files/hero.webp' })
  })

  it('normalizes missing metadata to null and throws 404 when Body is empty', async () => {
    const body = Readable.from(['abc'])
    const sendNoMeta = vi.fn().mockResolvedValue({ Body: body })

    await expect(
      storageWith(sendNoMeta).getObject('portal/files/hero.webp'),
    ).resolves.toEqual({
      stream: body,
      contentType: null,
      contentLength: null,
    })

    const sendEmptyBody = vi.fn().mockResolvedValue({})
    await expect(
      storageWith(sendEmptyBody).getObject('portal/files/hero.webp'),
    ).rejects.toThrow(NotFoundException)
  })

  it.each(['NoSuchKey', 'NotFound'])('answers 404 for %s', async (name) => {
    const send = vi
      .fn()
      .mockRejectedValue(Object.assign(new Error('missing'), { name }))

    await expect(storageWith(send).getObject('k')).rejects.toThrow(
      new NotFoundException('Berkas tidak ditemukan di penyimpanan'),
    )
  })

  it('answers 500 for any other storage failure', async () => {
    const send = vi.fn().mockRejectedValue(new Error('connection reset'))

    await expect(storageWith(send).getObject('k')).rejects.toBeInstanceOf(
      InternalServerErrorException,
    )
  })
})
