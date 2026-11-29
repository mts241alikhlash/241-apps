import { BadRequestException, Injectable } from '@nestjs/common'
import {
  DEFAULT_CONDUCT_SCALE,
  DEFAULT_SUBJECT_SCALE,
  RAPOR_FORMAT_SCALE_INVALID_MESSAGE,
} from '../../constants/rapor-format.constants.js'
import {
  type RaporFormatSettings,
  type ScaleBand,
  type SubjectLayoutEntry,
} from '../../domain/rapor-format.types.js'
import { IRaporFormatRepository } from '../../domain/repositories/rapor-format.repository.js'

export function isValidScale(bands: ScaleBand[]): boolean {
  if (bands.length === 0) return false
  const minimums = bands.map((band) => band.minScore)
  const descending = minimums.every(
    (value, index) => index === 0 || minimums[index - 1] > value,
  )
  return descending && minimums[minimums.length - 1] === 0
}

export function defaultRaporFormatSettings(): RaporFormatSettings {
  return {
    schoolAddress: null,
    principalName: null,
    principalNiat: null,
    homeroomName: null,
    homeroomNiat: null,
    subjectScale: DEFAULT_SUBJECT_SCALE,
    conductScale: DEFAULT_CONDUCT_SCALE,
  }
}

@Injectable()
export class GetRaporFormatSettingsUseCase {
  constructor(private readonly repository: IRaporFormatRepository) {}

  async execute(): Promise<RaporFormatSettings> {
    return (
      (await this.repository.findSettings()) ?? defaultRaporFormatSettings()
    )
  }
}

@Injectable()
export class SaveRaporFormatSettingsUseCase {
  constructor(private readonly repository: IRaporFormatRepository) {}

  async execute(settings: RaporFormatSettings): Promise<RaporFormatSettings> {
    if (
      !isValidScale(settings.subjectScale) ||
      !isValidScale(settings.conductScale)
    ) {
      throw new BadRequestException(RAPOR_FORMAT_SCALE_INVALID_MESSAGE)
    }
    await this.repository.saveSettings(settings)
    return settings
  }
}

@Injectable()
export class GetSubjectLayoutUseCase {
  constructor(private readonly repository: IRaporFormatRepository) {}

  async execute(gradeId: string): Promise<SubjectLayoutEntry[]> {
    return this.repository.findSubjectLayout(gradeId)
  }
}

@Injectable()
export class SaveSubjectLayoutUseCase {
  constructor(private readonly repository: IRaporFormatRepository) {}

  async execute(
    gradeId: string,
    entries: SubjectLayoutEntry[],
  ): Promise<SubjectLayoutEntry[]> {
    const subjectIds = new Set(entries.map((entry) => entry.subjectId))
    if (subjectIds.size !== entries.length) {
      throw new BadRequestException(
        'Each subject may be placed only once per grade',
      )
    }
    await this.repository.replaceSubjectLayout(gradeId, entries)
    return this.repository.findSubjectLayout(gradeId)
  }
}
