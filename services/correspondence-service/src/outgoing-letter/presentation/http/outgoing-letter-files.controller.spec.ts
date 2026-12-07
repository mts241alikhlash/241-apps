import { StreamableFile } from '@nestjs/common'
import type { Response } from 'express'
import { Readable } from 'node:stream'
import type { DownloadOutgoingArchiveFileUseCase } from '../../application/use-cases/download-outgoing-archive-file/download-outgoing-archive-file.use-case.js'
import type { DownloadOutgoingSnapshotAssetUseCase } from '../../application/use-cases/download-outgoing-snapshot-asset/download-outgoing-snapshot-asset.use-case.js'
import type { UploadOutgoingArchiveFileUseCase } from '../../application/use-cases/upload-outgoing-archive-file/upload-outgoing-archive-file.use-case.js'
import type { OutgoingLetterRecord } from '../../domain/entities/outgoing-letter.entity.js'
import { OutgoingLetterFilesController } from './outgoing-letter-files.controller.js'

const ACTOR = {
  id: '11111111-1111-4111-8111-111111111111',
  permissions: [],
}

const LETTER_ID = '55555555-5555-4555-8555-555555555555'
const CATEGORY_ID = '22222222-2222-4222-8222-222222222222'
const NOW = new Date('2026-12-07T00:00:00.000Z')

const SAMPLE_LETTER: OutgoingLetterRecord = {
  id: LETTER_ID,
  categoryId: CATEGORY_ID,
  templateId: null,
  mode: 'EXTERNAL_UPLOAD',
  status: 'ISSUED',
  layoutType: 'FORMAL_LETTER',
  letterYear: 2026,
  sequenceNumber: 1,
  letterNumber: '001/PPI-MTs/SPem/XII/2026',
  letterDate: NOW,
  hijriDateText: '27 Jumadil Akhir 1448 H',
  city: 'Bandung',
  subject: 'Arsip PDF',
  recipientSummary: null,
  attachmentLabel: '-',
  showRecipientBlock: true,
  recipientHtml: null,
  showBasmalah: false,
  showHijriDate: true,
  showClosingMotto: true,
  bodyHtml: null,
  decreeSections: null,
  hasAppendix: false,
  appendixTitle: null,
  appendixHtml: null,
  signerId: null,
  useDigitalSignature: false,
  useDigitalStamp: false,
  subjectEntityType: null,
  subjectEntityId: null,
  letterheadSnapshot: null,
  signerSnapshot: null,
  archiveFileStorageKey: `correspondence/outgoing/${LETTER_ID}-1.pdf`,
  archiveFileOriginalName: 'surat.pdf',
  archiveFileMimeType: 'application/pdf',
  archiveFileSizeBytes: 120,
  issuedAt: NOW,
  issuedById: ACTOR.id,
  voidedAt: null,
  voidedById: null,
  voidReason: null,
  notes: null,
  createdById: ACTOR.id,
  updatedById: ACTOR.id,
  createdAt: NOW,
  updatedAt: NOW,
  deletedAt: null,
}

describe('OutgoingLetterFilesController', () => {
  it('uploads archive file and streams archive/snapshot assets with security headers', async () => {
    const archiveStream = Readable.from(['pdf'])
    const assetStream = Readable.from(['png'])

    const controller = new OutgoingLetterFilesController(
      {
        execute: vi.fn().mockResolvedValue(SAMPLE_LETTER),
      } as unknown as UploadOutgoingArchiveFileUseCase,
      {
        execute: vi.fn().mockResolvedValue({
          stream: archiveStream,
          contentType: 'application/pdf',
          contentLength: 3,
          originalName: 'surat"\r\n/resmi.pdf',
        }),
      } as unknown as DownloadOutgoingArchiveFileUseCase,
      {
        execute: vi.fn().mockResolvedValue({
          stream: assetStream,
          contentType: 'image/png',
          contentLength: 3,
        }),
      } as unknown as DownloadOutgoingSnapshotAssetUseCase,
    )

    const uploaded = await controller.uploadArchiveFile(ACTOR, LETTER_ID, {
      buffer: Buffer.from('%PDF-1.4'),
      size: 8,
      originalname: 'surat.pdf',
    } as Express.Multer.File)
    expect(uploaded.archiveFileStorageKey).toBe(
      SAMPLE_LETTER.archiveFileStorageKey,
    )
    expect(uploaded).not.toHaveProperty('deletedAt')

    const setArchiveHeaders = vi.fn()
    const archiveRes = { set: setArchiveHeaders } as unknown as Response
    const archiveFile = await controller.downloadArchiveFile(
      LETTER_ID,
      archiveRes,
    )
    expect(archiveFile).toBeInstanceOf(StreamableFile)
    expect(setArchiveHeaders).toHaveBeenCalledWith({
      'Content-Type': 'application/pdf',
      'Content-Length': '3',
      'Content-Disposition': 'attachment; filename="resmi.pdf"',
      'X-Content-Type-Options': 'nosniff',
      'Cache-Control': 'private, no-store',
    })

    const setAssetHeaders = vi.fn()
    const assetRes = { set: setAssetHeaders } as unknown as Response
    const assetFile = await controller.downloadSnapshotAsset(
      LETTER_ID,
      'logo',
      assetRes,
    )
    expect(assetFile).toBeInstanceOf(StreamableFile)
    expect(setAssetHeaders).toHaveBeenCalledWith({
      'Content-Type': 'image/png',
      'Content-Length': '3',
      'X-Content-Type-Options': 'nosniff',
      'Cache-Control': 'private, no-store',
    })
  })
})
