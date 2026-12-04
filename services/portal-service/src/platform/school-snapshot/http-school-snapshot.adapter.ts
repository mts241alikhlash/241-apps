import { Injectable, Logger } from '@nestjs/common'
import { ConfigService } from '@nestjs/config'
import { IProfileLookupPort } from '../profile-lookup/profile-lookup.port.js'
import {
  ISchoolSnapshotPort,
  type SchoolAcademicSnapshot,
  type SchoolHrSnapshot,
  type SchoolIdentitySnapshot,
  type SchoolSnapshot,
  type SchoolStudentSnapshot,
} from './school-snapshot.port.js'
import {
  parseAcademicSnapshot,
  parseHrSnapshot,
  parseIdentitySnapshot,
  parseStudentSnapshot,
  type RawHrPublicSummary,
} from './school-snapshot.response.js'

const DEFAULT_TIMEOUT_MS = 3_000
const DEFAULT_CACHE_TTL_MS = 300_000
const STALE_MAX_AGE_MS = 3_600_000

const IDENTITY_PROFILE_PATH = '/school-units/profile'
const ACADEMIC_SUMMARY_PATH = '/academic-public/summary'
const HR_SUMMARY_PATH = '/employees/public-summary'
const STUDENT_SUMMARY_PATH = '/students/public-summary'

interface SliceEntry<T> {
  value: T
  fetchedAt: number
}

interface SliceState<T> {
  entry: SliceEntry<T> | null
}

type BaseSliceOutcome<T> =
  { status: 'unconfigured' } | { status: 'ok'; value: T } | { status: 'failed' }

type SliceFetchOutcome<T> =
  BaseSliceOutcome<T> | { status: 'degraded'; value: T }

interface ResolvedSlice<T> {
  value: T | null
  failed: boolean
  fresh: boolean
}

@Injectable()
export class HttpSchoolSnapshotAdapter extends ISchoolSnapshotPort {
  private readonly logger = new Logger(HttpSchoolSnapshotAdapter.name)
  private cachedSnapshot: {
    snapshot: SchoolSnapshot
    expiresAt: number
  } | null = null
  private inFlight: Promise<SchoolSnapshot> | null = null
  private lastSyncedAt: string | null = null
  private readonly stale = {
    identity: {
      entry: null as SliceEntry<SchoolIdentitySnapshot | null> | null,
    },
    academic: { entry: null as SliceEntry<SchoolAcademicSnapshot> | null },
    hr: { entry: null as SliceEntry<SchoolHrSnapshot> | null },
    student: { entry: null as SliceEntry<SchoolStudentSnapshot> | null },
  }

  constructor(
    private readonly config: ConfigService,
    private readonly profileLookup: IProfileLookupPort,
  ) {
    super()
  }

  async getSnapshot(): Promise<SchoolSnapshot> {
    const ttl = this.config.get<number>(
      'SCHOOL_SNAPSHOT_CACHE_TTL_MS',
      DEFAULT_CACHE_TTL_MS,
    )
    const now = Date.now()
    if (ttl > 0 && this.cachedSnapshot && this.cachedSnapshot.expiresAt > now) {
      return this.cachedSnapshot.snapshot
    }

    if (this.inFlight) {
      return this.inFlight
    }

    this.inFlight = this.refreshSnapshot(ttl).finally(() => {
      this.inFlight = null
    })
    return this.inFlight
  }

  private async refreshSnapshot(ttl: number): Promise<SchoolSnapshot> {
    const now = Date.now()
    const timeoutMs = this.config.get<number>(
      'SCHOOL_SNAPSHOT_TIMEOUT_MS',
      DEFAULT_TIMEOUT_MS,
    )
    const token = this.config.get<string>('PROVISIONING_SERVICE_TOKEN')

    const [identityRes, academicRes, hrRes, studentRes] =
      await Promise.allSettled([
        this.fetchSlice(
          'identity',
          'IDENTITY_SERVICE_URL',
          IDENTITY_PROFILE_PATH,
          token,
          timeoutMs,
          parseIdentitySnapshot,
        ),
        this.fetchSlice(
          'academic',
          'ACADEMIC_SERVICE_URL',
          ACADEMIC_SUMMARY_PATH,
          token,
          timeoutMs,
          parseAcademicSnapshot,
        ),
        this.fetchHrSlice(token, timeoutMs),
        this.fetchSlice(
          'student',
          'STUDENT_SERVICE_URL',
          STUDENT_SUMMARY_PATH,
          token,
          timeoutMs,
          parseStudentSnapshot,
        ),
      ])

    const identity = this.reconcileSlice(this.stale.identity, identityRes, now)
    const academic = this.reconcileSlice(this.stale.academic, academicRes, now)
    const hr = this.reconcileSlice(this.stale.hr, hrRes, now)
    const student = this.reconcileSlice(this.stale.student, studentRes, now)

    const slices = [identity, academic, hr, student]
    const anyFresh = slices.some((s) => s.fresh)
    const anyFailed = slices.some((s) => s.failed)
    const syncedAt = anyFresh
      ? new Date(now).toISOString()
      : (this.lastSyncedAt ?? new Date(now).toISOString())

    if (anyFresh) {
      this.lastSyncedAt = syncedAt
    }

    const snapshot: SchoolSnapshot = {
      identity: identity.value,
      academic: academic.value,
      hr: hr.value,
      student: student.value,
      syncedAt,
    }

    if (!anyFailed && ttl > 0) {
      this.cachedSnapshot = { snapshot, expiresAt: now + ttl }
    }

    return snapshot
  }

  private async fetchHrSlice(
    token: string | undefined,
    timeoutMs: number,
  ): Promise<SliceFetchOutcome<SchoolHrSnapshot>> {
    const rawOutcome = await this.fetchSlice(
      'hr',
      'HR_SERVICE_URL',
      HR_SUMMARY_PATH,
      token,
      timeoutMs,
      parseHrSnapshot,
    )
    if (rawOutcome.status !== 'ok') {
      return rawOutcome
    }
    return this.enrichLeadershipNames(rawOutcome.value)
  }

  private async enrichLeadershipNames(
    raw: RawHrPublicSummary,
  ): Promise<SliceFetchOutcome<SchoolHrSnapshot>> {
    if (raw.leadership.length === 0) {
      return {
        status: 'ok',
        value: {
          totalEmployees: raw.totalEmployees,
          teacherCount: raw.teacherCount,
          staffCount: raw.staffCount,
          leadership: [],
        },
      }
    }

    const uniqueUserIds = [
      ...new Set(raw.leadership.map((member) => member.userId)),
    ]
    const namesByUserId = new Map<string, string>()
    let lookupFailed = false

    try {
      const profiles = await this.profileLookup.findByUserIds(uniqueUserIds)
      for (const profile of profiles) {
        namesByUserId.set(profile.userId, profile.name)
      }
    } catch (error) {
      lookupFailed = true
      this.logger.warn(
        `Leadership profile lookup failed: ${
          error instanceof Error ? error.message : String(error)
        }`,
      )
    }

    const value: SchoolHrSnapshot = {
      totalEmployees: raw.totalEmployees,
      teacherCount: raw.teacherCount,
      staffCount: raw.staffCount,
      leadership: raw.leadership.map((member) => ({
        userId: member.userId,
        name: namesByUserId.get(member.userId) ?? null,
        positionName: member.positionName,
      })),
    }

    return {
      status: lookupFailed ? 'degraded' : 'ok',
      value,
    }
  }

  private async fetchSlice<T>(
    label: string,
    envKey: string,
    path: string,
    token: string | undefined,
    timeoutMs: number,
    parser: (body: unknown) => T | undefined,
  ): Promise<BaseSliceOutcome<T>> {
    const base = this.config.get<string>(envKey)?.trim()
    if (!base) {
      return { status: 'unconfigured' }
    }
    if (!token) {
      this.logger.warn(`PROVISIONING_SERVICE_TOKEN is missing for ${label}`)
      return { status: 'failed' }
    }

    let response: Response
    try {
      response = await fetch(`${base.replace(/\/+$/, '')}${path}`, {
        method: 'GET',
        headers: {
          'x-provisioning-token': token,
        },
        signal: AbortSignal.timeout(timeoutMs),
        redirect: 'error',
      })
    } catch (error) {
      this.logger.warn(
        `${label} snapshot request failed: ${
          error instanceof Error ? error.message : String(error)
        }`,
      )
      return { status: 'failed' }
    }

    if (!response.ok) {
      this.logger.warn(
        `${label} snapshot request answered ${response.status} for ${path}`,
      )
      return { status: 'failed' }
    }

    const body: unknown = await response.json().catch(() => null)
    const parsed = parser(body)
    if (parsed === undefined) {
      this.logger.warn(`${label} snapshot response payload failed validation`)
      return { status: 'failed' }
    }

    return { status: 'ok', value: parsed }
  }

  private reconcileSlice<T>(
    state: SliceState<T>,
    settled: PromiseSettledResult<SliceFetchOutcome<T>>,
    now: number,
  ): ResolvedSlice<T> {
    if (settled.status === 'fulfilled') {
      const outcome = settled.value
      if (outcome.status === 'unconfigured') {
        state.entry = null
        return { value: null, failed: false, fresh: false }
      }
      if (outcome.status === 'ok') {
        state.entry = { value: outcome.value, fetchedAt: now }
        return { value: outcome.value, failed: false, fresh: true }
      }
      if (outcome.status === 'degraded') {
        const cached = state.entry
        if (cached && now - cached.fetchedAt <= STALE_MAX_AGE_MS) {
          return { value: cached.value, failed: true, fresh: false }
        }
        state.entry = null
        return { value: outcome.value, failed: true, fresh: false }
      }
    }

    const cached = state.entry
    if (cached && now - cached.fetchedAt <= STALE_MAX_AGE_MS) {
      return { value: cached.value, failed: true, fresh: false }
    }

    state.entry = null
    return { value: null, failed: true, fresh: false }
  }
}
