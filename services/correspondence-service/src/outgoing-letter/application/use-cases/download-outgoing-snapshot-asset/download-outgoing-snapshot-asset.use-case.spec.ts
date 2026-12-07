import { BadRequestException, NotFoundException } from '@nestjs/common'
import { Readable } from 'node:stream'
import type { StorageService } from '../../../../core/storage/storage.service.js'
import type { ICorrespondenceSettingRepository } from '../../../../setting/domain/repositories/correspondence-setting.repository.js'
import type { ICorrespondenceSignerRepository } from '../../../../signer/domain/repositories/correspondence-signer.repository.js'
import type { OutgoingLetterRecord } from '../../../domain/entities/outgoing-letter.entity.js'
import type { IOutgoingLetterRepository } from '../../../domain/repositories/outgoing-letter.repository.js'
import { DownloadOutgoingSnapshotAssetUseCase } from './download-outgoing-snapshot-asset.use-case.js'

const NOW = new Date('2026-12-07T00:00:00.000Z')

describe('DownloadOutgoingSnapshotAssetUseCase', () => {
  it('reads ISSUED and VOID assets exclusively from frozen snapshots even when active setting/signer change', async () => {
    const stream = Readable.from(['png'])
    const getObjectStream = vi.fn().mockResolvedValue({
      stream,
      contentType: 'image/png',
      contentLength: 3,
    })

    const issuedLetter = {
      id: 'letter-issued',
      status: 'ISSUED',
      signerId: 'signer-1',
      letterheadSnapshot: {
        institutionCode: 'PPI-MTs',
        defaultCity: 'Bandung',
        arabicInstitutionName: 'Arab',
        institutionTitle: 'MTs 241',
        addressLines: 'Bandung',
        phone: null,
        email: null,
        accreditationBar: null,
        logoStorageKey: 'correspondence/assets/logo-2025.png',
        stampStorageKey: 'correspondence/assets/stamp-2025.png',
        basmalahStorageKey: null,
        closingMottoArabic: 'Motto',
      },
      signerSnapshot: {
        name: 'Kepala Lama',
        title: 'Kepala Madrasah',
        nip: null,
        signatureStorageKey: 'correspondence/signatures/signer-2025.png',
      },
    } as OutgoingLetterRecord

    const findSetting = vi.fn().mockResolvedValue({
      id: 'set-1',
      logoStorageKey: 'correspondence/assets/logo-2027-new.png',
      stampStorageKey: 'correspondence/assets/stamp-2027-new.png',
    })
    const findSigner = vi.fn().mockResolvedValue({
      id: 'signer-1',
      signatureStorageKey: 'correspondence/signatures/signer-2027-new.png',
    })

    const useCase = new DownloadOutgoingSnapshotAssetUseCase(
      {
        findById: vi.fn().mockResolvedValue(issuedLetter),
      } as unknown as IOutgoingLetterRepository,
      {
        findDefault: findSetting,
      } as unknown as ICorrespondenceSettingRepository,
      { findById: findSigner } as unknown as ICorrespondenceSignerRepository,
      { getObjectStream } as unknown as StorageService,
    )

    await useCase.execute('letter-issued', 'logo')
    await useCase.execute('letter-issued', 'signature')

    expect(getObjectStream).toHaveBeenNthCalledWith(
      1,
      'correspondence/assets/logo-2025.png',
    )
    expect(getObjectStream).toHaveBeenNthCalledWith(
      2,
      'correspondence/signatures/signer-2025.png',
    )
    expect(findSetting).not.toHaveBeenCalled()
    expect(findSigner).not.toHaveBeenCalled()
  })

  it('reads DRAFT and RESERVED assets from active setting and signer, and validates slot', async () => {
    const getObjectStream = vi.fn().mockResolvedValue({
      stream: Readable.from(['png']),
      contentType: 'image/png',
    })

    const draftLetter = {
      id: 'letter-draft',
      status: 'DRAFT',
      signerId: 'signer-1',
      letterheadSnapshot: null,
      signerSnapshot: null,
    } as OutgoingLetterRecord

    const useCase = new DownloadOutgoingSnapshotAssetUseCase(
      {
        findById: vi.fn().mockResolvedValue(draftLetter),
      } as unknown as IOutgoingLetterRepository,
      {
        findDefault: vi.fn().mockResolvedValue({
          stampStorageKey: 'correspondence/assets/stamp-current.png',
          basmalahStorageKey: null,
        }),
      } as unknown as ICorrespondenceSettingRepository,
      {
        findById: vi.fn().mockResolvedValue({
          id: 'signer-1',
          signatureStorageKey: 'correspondence/signatures/signer-current.png',
          createdAt: NOW,
          updatedAt: NOW,
        }),
      } as unknown as ICorrespondenceSignerRepository,
      { getObjectStream } as unknown as StorageService,
    )

    await useCase.execute('letter-draft', 'stamp')
    await useCase.execute('letter-draft', 'signature')

    expect(getObjectStream).toHaveBeenNthCalledWith(
      1,
      'correspondence/assets/stamp-current.png',
    )
    expect(getObjectStream).toHaveBeenNthCalledWith(
      2,
      'correspondence/signatures/signer-current.png',
    )

    await expect(
      useCase.execute('letter-draft', 'basmalah'),
    ).rejects.toBeInstanceOf(NotFoundException)
    await expect(
      useCase.execute('letter-draft', 'invalid'),
    ).rejects.toBeInstanceOf(BadRequestException)
  })
})
