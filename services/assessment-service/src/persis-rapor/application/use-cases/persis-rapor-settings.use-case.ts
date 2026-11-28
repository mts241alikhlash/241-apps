import { BadRequestException, Injectable } from '@nestjs/common'
import {
  DEFAULT_CONDUCT_SCALE,
  DEFAULT_SUBJECT_SCALE,
  PERSIS_RAPOR_SCALE_INVALID_MESSAGE,
} from '../../constants/persis-rapor.constants.js'
import {
  type PersisRaporSettings,
  type ScaleBand,
  type SubjectLayoutEntry,
} from '../../domain/persis-rapor.types.js'
import { IPersisRaporRepository } from '../../domain/repositories/persis-rapor.repository.js'

export function isValidScale(bands: ScaleBand[]): boolean {
  if (bands.length === 0) return false
  const minimums = bands.map((band) => band.minScore)
  const descending = minimums.every(
    (value, index) => index === 0 || minimums[index - 1] > value,
  )
  return descending && minimums[minimums.length - 1] === 0
}

export function defaultPersisRaporSettings(): PersisRaporSettings {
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
export class GetPersisRaporSettingsUseCase {
  constructor(private readonly repository: IPersisRaporRepository) {}

  async execute(): Promise<PersisRaporSettings> {
    return (
      (await this.repository.findSettings()) ?? defaultPersisRaporSettings()
    )
  }
}

@Injectable()
export class SavePersisRaporSettingsUseCase {
  constructor(private readonly repository: IPersisRaporRepository) {}

  async execute(settings: PersisRaporSettings): Promise<PersisRaporSettings> {
    if (
      !isValidScale(settings.subjectScale) ||
      !isValidScale(settings.conductScale)
    ) {
      throw new BadRequestException(PERSIS_RAPOR_SCALE_INVALID_MESSAGE)
    }
    await this.repository.saveSettings(settings)
    return settings
  }
}

@Injectable()
export class GetSubjectLayoutUseCase {
  constructor(private readonly repository: IPersisRaporRepository) {}

  async execute(gradeId: string): Promise<SubjectLayoutEntry[]> {
    return this.repository.findSubjectLayout(gradeId)
  }
}

@Injectable()
export class SaveSubjectLayoutUseCase {
  constructor(private readonly repository: IPersisRaporRepository) {}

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
