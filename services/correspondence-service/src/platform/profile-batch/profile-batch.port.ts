export interface ProfileBatchItem {
  userId: string
  name: string
  gender: string | null
  birthPlace: string | null
  birthDate: string | null
}

export abstract class IProfileBatchPort {
  abstract findByUserIds(userIds: string[]): Promise<ProfileBatchItem[]>
}
