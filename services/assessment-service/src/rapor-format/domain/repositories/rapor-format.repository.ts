import type {
  RaporFormatSettings,
  SubjectLayoutEntry,
} from '../rapor-format.types.js'

export abstract class IRaporFormatRepository {
  abstract findSettings(): Promise<RaporFormatSettings | null>
  abstract saveSettings(settings: RaporFormatSettings): Promise<void>
  abstract findSubjectLayout(gradeId: string): Promise<SubjectLayoutEntry[]>
  abstract replaceSubjectLayout(
    gradeId: string,
    entries: SubjectLayoutEntry[],
  ): Promise<void>
}
