export interface HrDirectoryItem {
  id: string
  userId: string
  nip: string | null
  positions: string[]
}

export abstract class IHrDirectoryPort {
  abstract listDirectory(): Promise<HrDirectoryItem[]>
}
