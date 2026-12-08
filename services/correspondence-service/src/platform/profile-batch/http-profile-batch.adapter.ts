import { Injectable, Optional } from '@nestjs/common'
import { ConfigService } from '@nestjs/config'
import { ServiceClient } from '@mts241alikhlash/nest-core/service-client'
import {
  isOptionalString,
  isRecord,
  nullableStr,
} from '../shared/payload-guards.js'
import {
  IProfileBatchPort,
  type ProfileBatchItem,
} from './profile-batch.port.js'

const URL_KEY = 'IDENTITY_SERVICE_URL'
const MAX_BATCH_SIZE = 200
const DEFAULT_CACHE_TTL_MS = 60_000

interface CacheEntry {
  profile: ProfileBatchItem | null
  expiresAt: number
}

@Injectable()
export class HttpProfileBatchAdapter extends IProfileBatchPort {
  private readonly cache = new Map<string, CacheEntry>()

  constructor(
    private readonly client: ServiceClient,
    @Optional() private readonly config?: ConfigService,
  ) {
    super()
  }

  async findByUserIds(userIds: string[]): Promise<ProfileBatchItem[]> {
    if (userIds.length === 0) return []

    const ttl =
      this.config?.get<number>(
        'PROFILE_LOOKUP_CACHE_TTL_MS',
        DEFAULT_CACHE_TTL_MS,
      ) ?? DEFAULT_CACHE_TTL_MS
    const now = Date.now()
    const uniqueIds = [...new Set(userIds)]

    const resolved: ProfileBatchItem[] = []
    const missing: string[] = []

    for (const userId of uniqueIds) {
      const cached = ttl > 0 ? this.cache.get(userId) : undefined
      if (cached && cached.expiresAt > now) {
        if (cached.profile) resolved.push(cached.profile)
      } else {
        missing.push(userId)
      }
    }

    if (missing.length > 0) {
      const fetched = await this.fetchAndCache(missing, ttl, now)
      resolved.push(...fetched)
    }

    return resolved
  }

  private async fetchAndCache(
    userIds: string[],
    ttl: number,
    now: number,
  ): Promise<ProfileBatchItem[]> {
    const chunks: string[][] = []
    for (let i = 0; i < userIds.length; i += MAX_BATCH_SIZE) {
      chunks.push(userIds.slice(i, i + MAX_BATCH_SIZE))
    }

    const results = await Promise.all(
      chunks.map((chunk) => this.fetchChunk(chunk)),
    )
    const profiles = results.flat()

    if (ttl > 0) {
      const byUserId = new Map(profiles.map((p) => [p.userId, p]))
      for (const userId of userIds) {
        this.cache.set(userId, {
          profile: byUserId.get(userId) ?? null,
          expiresAt: now + ttl,
        })
      }
      this.sweep(now)
    }

    return profiles
  }

  private async fetchChunk(userIds: string[]): Promise<ProfileBatchItem[]> {
    const data = await this.client.postData(URL_KEY, '/profiles/batch', {
      userIds,
    })
    if (!Array.isArray(data)) return this.client.malformed(URL_KEY)

    return (data as unknown[]).map((row) => {
      if (
        !isRecord(row) ||
        typeof row.userId !== 'string' ||
        typeof row.name !== 'string' ||
        !isOptionalString(row.gender) ||
        !isOptionalString(row.birthPlace) ||
        !isOptionalString(row.birthDate)
      ) {
        return this.client.malformed(URL_KEY)
      }
      return {
        userId: row.userId,
        name: row.name,
        gender: nullableStr(row.gender),
        birthPlace: nullableStr(row.birthPlace),
        birthDate: nullableStr(row.birthDate),
      }
    })
  }

  private sweep(now: number): void {
    for (const [key, entry] of this.cache) {
      if (entry.expiresAt <= now) this.cache.delete(key)
    }
  }
}
