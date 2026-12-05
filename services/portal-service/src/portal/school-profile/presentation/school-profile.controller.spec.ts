import {
  BadRequestException,
  StreamableFile,
  ValidationPipe,
} from '@nestjs/common'
import type { Response } from 'express'
import { Readable } from 'node:stream'
import { IMAGE_UPLOAD_MIME_TYPES } from '../../../platform/file/constants/file-upload.constants.js'
import { AppKey } from '../../../shared/domain/enums/app-key.enum.js'
import { DEFAULT_SCHOOL_PROFILE_EDITORIAL } from '../domain/policies/school-profile-editorial.schema.js'
import { SaveSchoolProfileDraftDto } from '../dto/request/save-school-profile-draft.dto.js'
import { SchoolProfilePublicController } from './school-profile-public.controller.js'
import { SchoolProfileController } from './school-profile.controller.js'

const VALIDATION_PIPE = new ValidationPipe({
  whitelist: true,
  forbidNonWhitelisted: true,
  transform: true,
  transformOptions: {
    enableImplicitConversion: true,
  },
})

const USER = {
  id: '11111111-1111-4111-8111-111111111111',
  email: 'admin@mts241alikhlash.sch.id',
  roles: [],
  permissions: ['portal-settings.read', 'portal-settings.update'],
  sessionId: 'session-1',
}

describe('SaveSchoolProfileDraftDto ValidationPipe', () => {
  it('accepts default editorial payload with null fields', async () => {
    const transformed = (await VALIDATION_PIPE.transform(
      structuredClone(DEFAULT_SCHOOL_PROFILE_EDITORIAL),
      { type: 'body', metatype: SaveSchoolProfileDraftDto },
    )) as SaveSchoolProfileDraftDto

    expect(transformed).toBeInstanceOf(SaveSchoolProfileDraftDto)
    expect(transformed.toInput()).toEqual(DEFAULT_SCHOOL_PROFILE_EDITORIAL)
  })

  it('preserves accreditation null year and integer year without coercing null to 0', async () => {
    const withNullYear = await VALIDATION_PIPE.transform(
      {
        ...DEFAULT_SCHOOL_PROFILE_EDITORIAL,
        about: {
          ...DEFAULT_SCHOOL_PROFILE_EDITORIAL.about,
          accreditation: { grade: 'A', certificateNumber: null, year: null },
        },
      },
      { type: 'body', metatype: SaveSchoolProfileDraftDto },
    )
    expect(
      (withNullYear as SaveSchoolProfileDraftDto).about.accreditation?.year,
    ).toBeNull()

    const withIntYear = await VALIDATION_PIPE.transform(
      {
        ...DEFAULT_SCHOOL_PROFILE_EDITORIAL,
        about: {
          ...DEFAULT_SCHOOL_PROFILE_EDITORIAL.about,
          accreditation: { grade: 'A', certificateNumber: 'SK-01', year: 2024 },
        },
      },
      { type: 'body', metatype: SaveSchoolProfileDraftDto },
    )
    expect(
      (withIntYear as SaveSchoolProfileDraftDto).about.accreditation?.year,
    ).toBe(2024)
  })

  it('rejects unknown fields via forbidNonWhitelisted', async () => {
    await expect(
      VALIDATION_PIPE.transform(
        { ...DEFAULT_SCHOOL_PROFILE_EDITORIAL, unexpectedField: 'bad' },
        { type: 'body', metatype: SaveSchoolProfileDraftDto },
      ),
    ).rejects.toThrow(BadRequestException)
  })
})

describe('SchoolProfile controllers', () => {
  it('throws BadRequestException when image upload has no file and delegates valid upload with AppKey.PORTAL', async () => {
    const uploadFileUseCase = {
      execute: vi.fn().mockResolvedValue({
        id: 'file-1',
        url: 'https://s3.example/signed',
        categoryId: null,
        filename: 'hero.webp',
        originalName: 'hero.png',
        mimeType: 'image/webp',
        sizeBytes: 1234,
        storageKey: 'portal/files/Umum/hero.webp',
        uploadedBy: USER.id,
        createdAt: new Date('2026-12-04T08:00:00.000Z'),
      }),
    }
    const controller = new SchoolProfileController(
      {} as never,
      {} as never,
      {} as never,
      {} as never,
      {} as never,
      uploadFileUseCase as never,
    )

    await expect(
      controller.uploadImage(USER as never, undefined as never),
    ).rejects.toThrow(BadRequestException)

    const multerFile = {
      buffer: Buffer.from('img'),
      originalname: 'hero.png',
    } as Express.Multer.File
    const result = await controller.uploadImage(USER as never, multerFile)

    expect(uploadFileUseCase.execute).toHaveBeenCalledWith(
      multerFile,
      AppKey.PORTAL,
      undefined,
      USER.id,
      IMAGE_UPLOAD_MIME_TYPES,
      'JPG, PNG, WebP, GIF',
    )
    expect(result.id).toBe('file-1')
    expect(result.createdAt).toBe('2026-12-04T08:00:00.000Z')
  })

  it('streams findMedia with sanitized Content-Type, nosniff, and Cache-Control: private, no-store', async () => {
    const stream = Readable.from(['image-bytes'])
    const getAdminProfileMedia = {
      execute: vi
        .fn()
        .mockResolvedValueOnce({
          stream,
          mimeType: 'image/jpeg',
          contentLength: 11,
        })
        .mockResolvedValueOnce({
          stream,
          mimeType: 'application/octet-stream',
          contentLength: null,
        }),
    }
    const controller = new SchoolProfileController(
      {} as never,
      {} as never,
      {} as never,
      {} as never,
      getAdminProfileMedia as never,
      {} as never,
    )
    const set = vi.fn()
    const res = { set } as unknown as Response

    const result = await controller.findMedia('file-uuid', res, 'preview')

    expect(getAdminProfileMedia.execute).toHaveBeenCalledWith(
      'file-uuid',
      'preview',
    )
    expect(set).toHaveBeenCalledWith({
      'Content-Type': 'image/jpeg',
      'X-Content-Type-Options': 'nosniff',
      'Cache-Control': 'private, no-store',
      'Content-Length': '11',
    })
    expect(result).toBeInstanceOf(StreamableFile)
    expect(result.getStream()).toBe(stream)

    set.mockClear()
    await controller.findMedia('file-uuid', res)
    expect(set).toHaveBeenCalledWith({
      'Content-Type': 'application/octet-stream',
      'X-Content-Type-Options': 'nosniff',
      'Cache-Control': 'private, no-store',
    })
  })

  it('returns public school profile DTO from SchoolProfilePublicController', async () => {
    const getPublic = {
      execute: vi.fn().mockResolvedValue({
        editorial: DEFAULT_SCHOOL_PROFILE_EDITORIAL,
        identity: null,
        academic: null,
        hr: null,
        student: null,
        syncedAt: '2026-12-04T08:00:00.000Z',
      }),
    }
    const controller = new SchoolProfilePublicController(getPublic as never)

    const dto = await controller.get()

    expect(dto.editorial).toEqual(DEFAULT_SCHOOL_PROFILE_EDITORIAL)
    expect(dto.syncedAt).toBe('2026-12-04T08:00:00.000Z')
  })

  it('delegates saveDraft and publish and propagates BadRequestException for invalid files', async () => {
    const saveDraft = {
      execute: vi
        .fn()
        .mockRejectedValue(new BadRequestException('Image file not found')),
    }
    const publish = {
      execute: vi
        .fn()
        .mockRejectedValue(new BadRequestException('Image file not found')),
    }
    const controller = new SchoolProfileController(
      {} as never,
      saveDraft as never,
      publish as never,
      {} as never,
      {} as never,
      {} as never,
    )
    const dto = (await VALIDATION_PIPE.transform(
      structuredClone(DEFAULT_SCHOOL_PROFILE_EDITORIAL),
      { type: 'body', metatype: SaveSchoolProfileDraftDto },
    )) as SaveSchoolProfileDraftDto

    await expect(controller.saveDraft(USER as never, dto)).rejects.toThrow(
      BadRequestException,
    )
    await expect(controller.publish(USER as never)).rejects.toThrow(
      BadRequestException,
    )
  })
})
