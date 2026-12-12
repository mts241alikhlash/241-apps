import type {
  IRdmAccountRepository,
  RdmAccountRecord,
} from '../domain/rdm-account.repository.js'
import { RdmGateway, type RdmSession } from '../domain/rdm-gateway.js'

export class InMemoryRdmAccountRepository implements IRdmAccountRepository {
  readonly records = new Map<string, RdmAccountRecord>()

  findByUser(userId: string): Promise<RdmAccountRecord | null> {
    return Promise.resolve(this.records.get(userId) ?? null)
  }

  upsert(
    userId: string,
    username: string,
    passwordCiphertext: string,
    verifiedAt: Date,
  ): Promise<void> {
    this.records.set(userId, {
      userId,
      username,
      passwordCiphertext,
      verifiedAt,
      updatedAt: verifiedAt,
    })
    return Promise.resolve()
  }

  markUnverified(userId: string): Promise<void> {
    const record = this.records.get(userId)
    if (record) this.records.set(userId, { ...record, verifiedAt: null })
    return Promise.resolve()
  }
}

export class FakeRdmGateway extends RdmGateway {
  readonly logins: { username: string; password: string }[] = []

  constructor(
    private readonly sessionFor: (
      username: string,
      password: string,
    ) => Promise<RdmSession>,
  ) {
    super()
  }

  openSession(username: string, password: string): Promise<RdmSession> {
    this.logins.push({ username, password })
    return this.sessionFor(username, password)
  }
}
