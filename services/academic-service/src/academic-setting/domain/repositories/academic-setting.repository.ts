import { AcademicSetting } from '../entities/academic-setting.entity.js'

export interface AcademicSettingRepositoryInput {
  weeklyHolidays?: number[]
  defaultPassingScore?: number
  schoolName?: string | null
  schoolAddress?: string | null
}

export abstract class IAcademicSettingRepository {
  abstract find(): Promise<AcademicSetting | null>
  abstract update(
    id: string,
    input: AcademicSettingRepositoryInput,
  ): Promise<AcademicSetting>
}
