export interface RdmAccountRecord {
  userId: string
  username: string
  passwordCiphertext: string
  verifiedAt: Date | null
  updatedAt: Date
}

export abstract class IRdmAccountRepository {
  abstract findByUser(userId: string): Promise<RdmAccountRecord | null>
  abstract upsert(
    userId: string,
    username: string,
    passwordCiphertext: string,
    verifiedAt: Date,
  ): Promise<void>
  abstract markUnverified(userId: string): Promise<void>
}
