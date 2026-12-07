import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
} from '@nestjs/common'
import { DEFAULT_CORRESPONDENCE_SETTING_VALUES } from '../../../setting/domain/entities/correspondence-setting.entity.js'
import type { CorrespondenceSettingRecord } from '../../../setting/domain/entities/correspondence-setting.entity.js'
import type { CorrespondenceSignerRecord } from '../../../signer/domain/entities/correspondence-signer.entity.js'
import {
  assertOutgoingLetterArchiveUploadable,
  assertOutgoingLetterDeletable,
  assertOutgoingLetterEditable,
  assertOutgoingLetterIssuable,
  assertOutgoingLetterVoidable,
  assertSignDigitalAllowed,
  assertSnapshotAssetSlot,
  buildLetterheadSnapshot,
  buildSignerSnapshot,
  hasSignDigitalPermission,
} from './outgoing-letter-lifecycle.policy.js'

const NOW = new Date('2026-12-07T00:00:00.000Z')

describe('outgoing-letter-lifecycle.policy', () => {
  it('enforces lifecycle transitions for edit, delete, issue, void, and archive upload', () => {
    expect(() => assertOutgoingLetterEditable('DRAFT')).not.toThrow()
    expect(() => assertOutgoingLetterEditable('RESERVED')).not.toThrow()
    expect(() => assertOutgoingLetterEditable('ISSUED')).toThrow(
      ConflictException,
    )
    expect(() => assertOutgoingLetterEditable('VOID')).toThrow(
      ConflictException,
    )

    expect(() => assertOutgoingLetterDeletable('DRAFT')).not.toThrow()
    expect(() => assertOutgoingLetterDeletable('RESERVED')).toThrow(
      ConflictException,
    )
    expect(() => assertOutgoingLetterDeletable('ISSUED')).toThrow(
      ConflictException,
    )
    expect(() => assertOutgoingLetterDeletable('VOID')).toThrow(
      ConflictException,
    )

    expect(() => assertOutgoingLetterIssuable('DRAFT')).not.toThrow()
    expect(() => assertOutgoingLetterIssuable('RESERVED')).not.toThrow()
    expect(() => assertOutgoingLetterIssuable('ISSUED')).toThrow(
      ConflictException,
    )
    expect(() => assertOutgoingLetterIssuable('VOID')).toThrow(
      ConflictException,
    )

    expect(() => assertOutgoingLetterVoidable('RESERVED')).not.toThrow()
    expect(() => assertOutgoingLetterVoidable('ISSUED')).not.toThrow()
    expect(() => assertOutgoingLetterVoidable('DRAFT')).toThrow(
      ConflictException,
    )
    expect(() => assertOutgoingLetterVoidable('VOID')).toThrow(
      ConflictException,
    )

    expect(() => assertOutgoingLetterArchiveUploadable('DRAFT')).not.toThrow()
    expect(() =>
      assertOutgoingLetterArchiveUploadable('RESERVED'),
    ).not.toThrow()
    expect(() => assertOutgoingLetterArchiveUploadable('ISSUED')).not.toThrow()
    expect(() => assertOutgoingLetterArchiveUploadable('VOID')).toThrow(
      ConflictException,
    )
  })

  it('enforces correspondence-letters.sign-digital permission without role checks', () => {
    const basicCaller = {
      id: 'u-1',
      permissions: ['correspondence-letters.create'],
    }
    const signerCaller = {
      id: 'u-2',
      permissions: [
        'correspondence-letters.create',
        'correspondence-letters.sign-digital',
      ],
    }

    expect(hasSignDigitalPermission(basicCaller)).toBe(false)
    expect(hasSignDigitalPermission(signerCaller)).toBe(true)

    expect(() =>
      assertSignDigitalAllowed(basicCaller, false, false),
    ).not.toThrow()
    expect(() =>
      assertSignDigitalAllowed(basicCaller, undefined, undefined),
    ).not.toThrow()
    expect(() => assertSignDigitalAllowed(basicCaller, true, false)).toThrow(
      ForbiddenException,
    )
    expect(() => assertSignDigitalAllowed(basicCaller, false, true)).toThrow(
      ForbiddenException,
    )
    expect(() =>
      assertSignDigitalAllowed(signerCaller, true, true),
    ).not.toThrow()
  })

  it('builds letterhead and signer snapshots with default setting fallback', () => {
    const fallbackSnapshot = buildLetterheadSnapshot(null)
    expect(fallbackSnapshot).toEqual({
      institutionCode: DEFAULT_CORRESPONDENCE_SETTING_VALUES.institutionCode,
      defaultCity: DEFAULT_CORRESPONDENCE_SETTING_VALUES.defaultCity,
      arabicInstitutionName:
        DEFAULT_CORRESPONDENCE_SETTING_VALUES.arabicInstitutionName,
      institutionTitle: DEFAULT_CORRESPONDENCE_SETTING_VALUES.institutionTitle,
      addressLines: DEFAULT_CORRESPONDENCE_SETTING_VALUES.addressLines,
      phone: null,
      email: null,
      accreditationBar: null,
      logoStorageKey: null,
      stampStorageKey: null,
      basmalahStorageKey: null,
      closingMottoArabic:
        DEFAULT_CORRESPONDENCE_SETTING_VALUES.closingMottoArabic,
    })

    const setting: CorrespondenceSettingRecord = {
      id: 'setting-1',
      key: 'default',
      institutionCode: 'MTs-241',
      defaultCity: 'Garut',
      arabicInstitutionName: 'Arab',
      institutionTitle: 'MTs Persis 241',
      addressLines: 'Jl. Madrasah',
      phone: '022-123',
      email: 'tu@241.sch.id',
      accreditationBar: 'Terakreditasi A',
      logoStorageKey: 'correspondence/assets/logo-1.png',
      stampStorageKey: 'correspondence/assets/stamp-1.png',
      basmalahStorageKey: 'correspondence/assets/basmalah-1.png',
      closingMottoArabic: 'Motto',
      defaultNumberPattern: '{seq}/{inst}/{code}/{romanMonth}/{year}',
      updatedById: null,
      createdAt: NOW,
      updatedAt: NOW,
    }
    expect(buildLetterheadSnapshot(setting)).toEqual({
      institutionCode: 'MTs-241',
      defaultCity: 'Garut',
      arabicInstitutionName: 'Arab',
      institutionTitle: 'MTs Persis 241',
      addressLines: 'Jl. Madrasah',
      phone: '022-123',
      email: 'tu@241.sch.id',
      accreditationBar: 'Terakreditasi A',
      logoStorageKey: 'correspondence/assets/logo-1.png',
      stampStorageKey: 'correspondence/assets/stamp-1.png',
      basmalahStorageKey: 'correspondence/assets/basmalah-1.png',
      closingMottoArabic: 'Motto',
    })

    const signer: CorrespondenceSignerRecord = {
      id: 'signer-1',
      employeeId: null,
      userId: null,
      name: 'H. Ahmad',
      title: 'Kepala Madrasah',
      nip: '1975',
      signatureStorageKey: 'correspondence/signatures/s-1.png',
      isDefault: true,
      isActive: true,
      createdAt: NOW,
      updatedAt: NOW,
      deletedAt: null,
    }
    expect(buildSignerSnapshot(signer)).toEqual({
      name: 'H. Ahmad',
      title: 'Kepala Madrasah',
      nip: '1975',
      signatureStorageKey: 'correspondence/signatures/s-1.png',
    })
  })

  it('validates snapshot asset slots', () => {
    expect(assertSnapshotAssetSlot('logo')).toBe('logo')
    expect(assertSnapshotAssetSlot('stamp')).toBe('stamp')
    expect(assertSnapshotAssetSlot('basmalah')).toBe('basmalah')
    expect(assertSnapshotAssetSlot('signature')).toBe('signature')
    expect(() => assertSnapshotAssetSlot('other')).toThrow(BadRequestException)
  })
})
