import { Injectable } from '@nestjs/common'
import { PrismaService } from '../../../core/database/prisma.service.js'
import type { Prisma } from '../../../generated/prisma/client.js'
import {
  type CorrespondenceSettingRecord,
  DEFAULT_CORRESPONDENCE_SETTING_KEY,
  DEFAULT_CORRESPONDENCE_SETTING_VALUES,
} from '../../domain/entities/correspondence-setting.entity.js'
import {
  ICorrespondenceSettingRepository,
  type UpsertCorrespondenceSettingRepoInput,
} from '../../domain/repositories/correspondence-setting.repository.js'

function pickDefinedUpdateFields(
  input: UpsertCorrespondenceSettingRepoInput,
): UpsertCorrespondenceSettingRepoInput {
  return {
    ...(input.institutionCode !== undefined && {
      institutionCode: input.institutionCode,
    }),
    ...(input.defaultCity !== undefined && { defaultCity: input.defaultCity }),
    ...(input.arabicInstitutionName !== undefined && {
      arabicInstitutionName: input.arabicInstitutionName,
    }),
    ...(input.institutionTitle !== undefined && {
      institutionTitle: input.institutionTitle,
    }),
    ...(input.addressLines !== undefined && {
      addressLines: input.addressLines,
    }),
    ...(input.phone !== undefined && { phone: input.phone }),
    ...(input.email !== undefined && { email: input.email }),
    ...(input.accreditationBar !== undefined && {
      accreditationBar: input.accreditationBar,
    }),
    ...(input.logoStorageKey !== undefined && {
      logoStorageKey: input.logoStorageKey,
    }),
    ...(input.stampStorageKey !== undefined && {
      stampStorageKey: input.stampStorageKey,
    }),
    ...(input.basmalahStorageKey !== undefined && {
      basmalahStorageKey: input.basmalahStorageKey,
    }),
    ...(input.closingMottoArabic !== undefined && {
      closingMottoArabic: input.closingMottoArabic,
    }),
    ...(input.defaultNumberPattern !== undefined && {
      defaultNumberPattern: input.defaultNumberPattern,
    }),
    ...(input.updatedById !== undefined && { updatedById: input.updatedById }),
  }
}

@Injectable()
export class PrismaCorrespondenceSettingRepository extends ICorrespondenceSettingRepository {
  constructor(private readonly prisma: PrismaService) {
    super()
  }

  async findDefault(): Promise<CorrespondenceSettingRecord | null> {
    return this.prisma.correspondenceSetting.findUnique({
      where: { key: DEFAULT_CORRESPONDENCE_SETTING_KEY },
    })
  }

  async upsertDefault(
    input: UpsertCorrespondenceSettingRepoInput,
  ): Promise<CorrespondenceSettingRecord> {
    const update = pickDefinedUpdateFields(input)
    const create: Prisma.CorrespondenceSettingUncheckedCreateInput = {
      ...DEFAULT_CORRESPONDENCE_SETTING_VALUES,
      ...update,
    }

    return this.prisma.correspondenceSetting.upsert({
      where: { key: DEFAULT_CORRESPONDENCE_SETTING_KEY },
      create,
      update,
    })
  }

  async isStorageKeyReferencedBySnapshot(storageKey: string): Promise<boolean> {
    const count = await this.prisma.outgoingLetter.count({
      where: {
        deletedAt: null,
        OR: [
          {
            letterheadSnapshot: {
              path: ['logoStorageKey'],
              equals: storageKey,
            },
          },
          {
            letterheadSnapshot: {
              path: ['stampStorageKey'],
              equals: storageKey,
            },
          },
          {
            letterheadSnapshot: {
              path: ['basmalahStorageKey'],
              equals: storageKey,
            },
          },
        ],
      },
    })
    return count > 0
  }
}
