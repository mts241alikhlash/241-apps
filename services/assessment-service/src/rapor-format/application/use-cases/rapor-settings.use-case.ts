import { BadRequestException, Injectable } from '@nestjs/common'
import {
  DEFAULT_CONDUCT_SCALE,
  DEFAULT_SUBJECT_SCALE,
  RAPOR_FORMAT_SCALE_INVALID_MESSAGE,
} from '../../constants/rapor-format.constants.js'
import {
  type RaporFormatSettings,
  type ScaleBand,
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
    printPlace: null,
    printDate: null,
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
