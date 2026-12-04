import { Injectable } from '@nestjs/common'
import type { StudentBillRecord } from '../../../bill/domain/entities/bill.entity.js'
import {
  type AdmissionApplicationRef,
  IAdmissionLookupPort,
} from '../../../platform/admission-lookup/admission-lookup.port.js'
import {
  IStudentLookupPort,
  type StudentLookupRef,
  type StudentRef,
} from '../../../platform/student-lookup/student-lookup.port.js'
import type { PayerDirectoryEntry } from '../../domain/entities/stage2-report.entity.js'
import {
  toPayerDirectoryEntry,
  toStudentLookupRef,
} from './payer-directory.mapper.js'

const CATALOG_SEARCH_LIMIT = 1000
const TARGETED_SEARCH_LIMIT = 10
const LOOKUP_CONCURRENCY = 20

@Injectable()
export class PayerDirectoryService {
  constructor(
    private readonly studentLookup: IStudentLookupPort,
    private readonly admissionLookup: IAdmissionLookupPort,
  ) {}

  async resolveStudentsByUserIds(
    userIds: readonly string[],
    knownStudentIdByUserId?: ReadonlyMap<string, string>,
  ): Promise<Map<string, StudentLookupRef>> {
    const uniqueUserIds = [...new Set(userIds)]
    const byUserId = new Map<string, StudentLookupRef>()
    if (uniqueUserIds.length === 0) return byUserId

    const catalog = await this.studentLookup.searchStudents({
      limit: CATALOG_SEARCH_LIMIT,
    })
    for (const student of catalog) {
      byUserId.set(student.userId, student)
    }

    const missingAfterCatalog = uniqueUserIds.filter(
      (uid) => !byUserId.has(uid),
    )
    if (missingAfterCatalog.length === 0) return byUserId

    const missingKnownIds = [
      ...new Set(
        missingAfterCatalog
          .map((uid) => knownStudentIdByUserId?.get(uid))
          .filter((id): id is string => id !== undefined),
      ),
    ]
    if (missingKnownIds.length > 0) {
      const refs = await this.studentLookup.listByIds(missingKnownIds)
      for (const ref of refs) {
        if (!byUserId.has(ref.userId)) {
          byUserId.set(ref.userId, toStudentLookupRef(ref))
        }
      }
    }

    const stillMissingUserIds = missingAfterCatalog.filter(
      (uid) => !byUserId.has(uid),
    )
    if (stillMissingUserIds.length === 0) return byUserId

    const resolved = await this.lookupStudentsByUserIds(stillMissingUserIds)
    for (const [uid, student] of resolved) {
      byUserId.set(uid, student)
    }
    return byUserId
  }

  async resolveForBills(
    bills: readonly StudentBillRecord[],
  ): Promise<Map<string, PayerDirectoryEntry>> {
    const result = new Map<string, PayerDirectoryEntry>()
    if (bills.length === 0) return result

    const applicantUserIds = [
      ...new Set(
        bills
          .filter((b) => b.payerKind === 'APPLICANT')
          .map((b) => b.payerUserId),
      ),
    ]
    const admissionsByUserId = new Map<string, AdmissionApplicationRef>()
    if (applicantUserIds.length > 0) {
      const apps = await this.admissionLookup.findByUserIds(applicantUserIds)
      for (const app of apps) {
        admissionsByUserId.set(app.userId, app)
      }
    }

    const knownStudentIdByUserId = new Map<string, string>()
    for (const bill of bills) {
      if (
        bill.payerKind === 'STUDENT' &&
        bill.studentId !== null &&
        !knownStudentIdByUserId.has(bill.payerUserId)
      ) {
        knownStudentIdByUserId.set(bill.payerUserId, bill.studentId)
      }
    }

    const studentUserIdsToResolve = [
      ...new Set(
        bills
          .map((b) => b.payerUserId)
          .filter((uid) => !admissionsByUserId.has(uid)),
      ),
    ]
    const studentsByUserId =
      studentUserIdsToResolve.length > 0
        ? await this.resolveStudentsByUserIds(
            studentUserIdsToResolve,
            knownStudentIdByUserId,
          )
        : new Map<string, StudentLookupRef>()

    for (const bill of bills) {
      if (result.has(bill.payerUserId)) continue
      result.set(
        bill.payerUserId,
        toPayerDirectoryEntry(
          bill.payerUserId,
          studentsByUserId.get(bill.payerUserId) ?? null,
          admissionsByUserId.get(bill.payerUserId) ?? null,
          bill,
        ),
      )
    }

    return result
  }

  async findOptionalStudentByUserId(
    userId: string,
  ): Promise<StudentLookupRef | null> {
    const studentId = await this.studentLookup.findStudentIdByUserId(userId)
    if (!studentId) return null
    const refs = await this.studentLookup.listByIds([studentId])
    return refs[0] ? this.enrichStudentRef(refs[0]) : null
  }

  async findOptionalPayerByUserId(
    userId: string,
    fallbackBills: readonly StudentBillRecord[] = [],
  ): Promise<PayerDirectoryEntry | null> {
    const knownStudentId = fallbackBills.find(
      (b) => b.payerKind === 'STUDENT' && b.studentId !== null,
    )?.studentId
    if (knownStudentId) {
      const refs = await this.studentLookup.listByIds([knownStudentId])
      if (refs[0]) {
        return toPayerDirectoryEntry(
          userId,
          await this.enrichStudentRef(refs[0]),
          null,
          fallbackBills[0],
        )
      }
    }

    let admissionChecked = false
    if (fallbackBills[0]?.payerKind === 'APPLICANT') {
      admissionChecked = true
      const apps = await this.admissionLookup.findByUserIds([userId])
      if (apps[0]) {
        return toPayerDirectoryEntry(userId, null, apps[0], fallbackBills[0])
      }
    }

    const student = await this.findOptionalStudentByUserId(userId)
    if (student) {
      return toPayerDirectoryEntry(userId, student, null, fallbackBills[0])
    }

    if (!admissionChecked) {
      const apps = await this.admissionLookup.findByUserIds([userId])
      if (apps[0]) {
        return toPayerDirectoryEntry(userId, null, apps[0], fallbackBills[0])
      }
    }

    return fallbackBills[0]
      ? toPayerDirectoryEntry(userId, null, null, fallbackBills[0])
      : null
  }

  async searchStudentsByQuery(search: string): Promise<{
    userIds: string[]
    byUserId: Map<string, StudentLookupRef>
  }> {
    const rows = await this.studentLookup.searchStudents({
      search,
      limit: CATALOG_SEARCH_LIMIT,
    })
    const byUserId = new Map<string, StudentLookupRef>()
    for (const row of rows) {
      byUserId.set(row.userId, row)
    }
    return { userIds: [...byUserId.keys()], byUserId }
  }

  private async enrichStudentRef(ref: StudentRef): Promise<StudentLookupRef> {
    if (ref.nis) {
      const matches = await this.studentLookup.searchStudents({
        search: ref.nis,
        limit: TARGETED_SEARCH_LIMIT,
      })
      const exact = matches.find(
        (m) => m.id === ref.id || m.userId === ref.userId,
      )
      if (exact) return exact
    }
    return toStudentLookupRef(ref)
  }

  private async lookupStudentsByUserIds(
    userIds: readonly string[],
  ): Promise<Map<string, StudentLookupRef>> {
    const studentIds: string[] = []
    for (let i = 0; i < userIds.length; i += LOOKUP_CONCURRENCY) {
      const chunk = userIds.slice(i, i + LOOKUP_CONCURRENCY)
      const resolved = await Promise.all(
        chunk.map((uid) => this.studentLookup.findStudentIdByUserId(uid)),
      )
      for (const sid of resolved) {
        if (sid) studentIds.push(sid)
      }
    }

    const byUserId = new Map<string, StudentLookupRef>()
    if (studentIds.length === 0) return byUserId

    const refs = await this.studentLookup.listByIds(studentIds)
    for (const ref of refs) {
      byUserId.set(ref.userId, toStudentLookupRef(ref))
    }
    return byUserId
  }
}
