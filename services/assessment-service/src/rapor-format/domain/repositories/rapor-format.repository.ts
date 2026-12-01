import type { RaporFormatSettings } from '../rapor-format.types.js'

export abstract class IRaporFormatRepository {
  abstract findSettings(): Promise<RaporFormatSettings | null>
  abstract saveSettings(settings: RaporFormatSettings): Promise<void>
}
