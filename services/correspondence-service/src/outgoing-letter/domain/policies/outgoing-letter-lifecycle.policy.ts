import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
} from '@nestjs/common'
import {
  type CorrespondenceSettingRecord,
  DEFAULT_CORRESPONDENCE_SETTING_VALUES,
} from '../../../setting/domain/entities/correspondence-setting.entity.js'
import type { OutgoingLetterStatus } from '../../../shared/domain/enums.js'
import type { CorrespondenceSignerRecord } from '../../../signer/domain/entities/correspondence-signer.entity.js'
import {
  type LetterheadSnapshot,
  type OutgoingLetterCaller,
  type SignerSnapshot,
  SNAPSHOT_ASSET_SLOTS,
  type SnapshotAssetSlot,
} from '../entities/outgoing-letter.entity.js'

const SIGN_DIGITAL_PERMISSION = 'correspondence-letters.sign-digital'

export function assertOutgoingLetterEditable(
  status: OutgoingLetterStatus,
): void {
  if (status !== 'DRAFT' && status !== 'RESERVED') {
    throw new ConflictException(
      'Surat yang sudah diterbitkan atau dibatalkan tidak dapat diubah',
    )
  }
}

export function assertOutgoingLetterDeletable(
  status: OutgoingLetterStatus,
): void {
  if (status !== 'DRAFT') {
    throw new ConflictException('Hanya surat berstatus draf yang dapat dihapus')
  }
}

export function assertOutgoingLetterIssuable(
  status: OutgoingLetterStatus,
): void {
  if (status !== 'DRAFT' && status !== 'RESERVED') {
    throw new ConflictException('Surat sudah diterbitkan atau telah dibatalkan')
  }
}

export function assertOutgoingLetterVoidable(
  status: OutgoingLetterStatus,
): void {
  if (status !== 'RESERVED' && status !== 'ISSUED') {
    throw new ConflictException(
      'Hanya surat bernomor reservasi atau terbit yang dapat dibatalkan',
    )
  }
}

export function assertOutgoingLetterArchiveUploadable(
  status: OutgoingLetterStatus,
): void {
  if (status === 'VOID') {
    throw new ConflictException(
      'Surat yang sudah dibatalkan tidak dapat diubah berkas arsipnya',
    )
  }
}

export function hasSignDigitalPermission(
  caller: OutgoingLetterCaller,
): boolean {
  return caller.permissions.includes(SIGN_DIGITAL_PERMISSION)
}

export function assertSignDigitalAllowed(
  caller: OutgoingLetterCaller,
  useDigitalSignature?: boolean,
  useDigitalStamp?: boolean,
): void {
  if (
    (useDigitalSignature === true || useDigitalStamp === true) &&
    !hasSignDigitalPermission(caller)
  ) {
    throw new ForbiddenException(
      'Anda tidak memiliki izin untuk tanda tangan atau stempel digital',
    )
  }
}

export function assertSnapshotAssetSlot(slot: string): SnapshotAssetSlot {
  if ((SNAPSHOT_ASSET_SLOTS as readonly string[]).includes(slot)) {
    return slot as SnapshotAssetSlot
  }
  throw new BadRequestException(
    `Slot aset tidak valid. Gunakan salah satu: ${SNAPSHOT_ASSET_SLOTS.join(', ')}`,
  )
}

export function buildLetterheadSnapshot(
  setting: CorrespondenceSettingRecord | null,
): LetterheadSnapshot {
  const source = setting ?? DEFAULT_CORRESPONDENCE_SETTING_VALUES
  return {
    institutionCode: source.institutionCode,
    defaultCity: source.defaultCity,
    arabicInstitutionName: source.arabicInstitutionName,
    institutionTitle: source.institutionTitle,
    addressLines: source.addressLines,
    phone: source.phone,
    email: source.email,
    accreditationBar: source.accreditationBar,
    logoStorageKey: source.logoStorageKey,
    stampStorageKey: source.stampStorageKey,
    basmalahStorageKey: source.basmalahStorageKey,
    closingMottoArabic: source.closingMottoArabic,
  }
}

export function buildSignerSnapshot(
  signer: CorrespondenceSignerRecord,
): SignerSnapshot {
  return {
    name: signer.name,
    title: signer.title,
    nip: signer.nip,
    signatureStorageKey: signer.signatureStorageKey,
  }
}

export function parseOutgoingLetterDate(raw: string | Date): Date {
  const parsed = raw instanceof Date ? new Date(raw.getTime()) : new Date(raw)
  if (Number.isNaN(parsed.getTime())) {
    throw new BadRequestException('Tanggal surat tidak valid')
  }
  return parsed
}
