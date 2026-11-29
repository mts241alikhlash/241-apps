import type {
  PersisRaporSettings,
  SubjectLayoutEntry,
} from '../persis-rapor.types.js'

export abstract class IPersisRaporRepository {
  abstract findSettings(): Promise<PersisRaporSettings | null>
  abstract saveSettings(settings: PersisRaporSettings): Promise<void>
  abstract findSubjectLayout(gradeId: string): Promise<SubjectLayoutEntry[]>
  abstract replaceSubjectLayout(
    gradeId: string,
    entries: SubjectLayoutEntry[],
  ): Promise<void>
}
