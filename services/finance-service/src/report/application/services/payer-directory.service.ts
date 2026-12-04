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

const CATALOG_SEARCH_LIMIT = 1000
const LOOKUP_CONCURRENCY = 20

@Injectable()
export class PayerDirectoryService {
  constructor(
    private readonly studentLookup: IStudentLookupPort,
    private readonly admissionLookup: IAdmissionLookupPort,
  ) {}

  async resolveStudentsByUserIds(
    userIds: readonly string[],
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

    const missingUserIds = uniqueUserIds.filter((uid) => !byUserId.has(uid))
    if (missingUserIds.length === 0) return byUserId

    const resolved = await this.lookupStudentsByUserIds(missingUserIds)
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

    const studentsByUserId = new Map<string, StudentLookupRef>()
    const knownStudentIds = [
      ...new Set(
        bills
          .filter(
            (b): b is StudentBillRecord & { studentId: string } =>
              b.payerKind === 'STUDENT' && b.studentId !== null,
          )
          .map((b) => b.studentId),
      ),
    ]
    if (knownStudentIds.length > 0) {
      const refs = await this.studentLookup.listByIds(knownStudentIds)
      for (const ref of refs) {
        studentsByUserId.set(ref.userId, this.toLookupRef(ref))
      }
    }

    const applicantUserIds = [
      ...new Set(
        bills
          .filter(
            (b) =>
              b.payerKind === 'APPLICANT' &&
              !studentsByUserId.has(b.payerUserId),
          )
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

    const unresolvedUserIds = [
      ...new Set(
        bills
          .map((b) => b.payerUserId)
          .filter(
            (uid) => !studentsByUserId.has(uid) && !admissionsByUserId.has(uid),
          ),
      ),
    ]
    if (unresolvedUserIds.length > 0) {
      const resolved =
        unresolvedUserIds.length <= LOOKUP_CONCURRENCY
          ? await this.lookupStudentsByUserIds(unresolvedUserIds)
          : await this.resolveStudentsByUserIds(unresolvedUserIds)
      for (const [uid, student] of resolved) {
        studentsByUserId.set(uid, student)
      }
    }

    for (const bill of bills) {
      if (result.has(bill.payerUserId)) continue
      result.set(
        bill.payerUserId,
        this.toEntry(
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
    return refs[0] ? this.toLookupRef(refs[0]) : null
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
        return this.toEntry(
          userId,
          this.toLookupRef(refs[0]),
          null,
          fallbackBills[0],
        )
      }
    }

    if (fallbackBills[0]?.payerKind === 'APPLICANT') {
      const apps = await this.admissionLookup.findByUserIds([userId])
      if (apps[0]) {
        return this.toEntry(userId, null, apps[0], fallbackBills[0])
      }
    }

    const student = await this.findOptionalStudentByUserId(userId)
    if (student) {
      return this.toEntry(userId, student, null, fallbackBills[0])
    }

    const apps = await this.admissionLookup.findByUserIds([userId])
    if (apps[0]) {
      return this.toEntry(userId, null, apps[0], fallbackBills[0])
    }

    return fallbackBills[0]
      ? this.toEntry(userId, null, null, fallbackBills[0])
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
      byUserId.set(ref.userId, this.toLookupRef(ref))
    }
    return byUserId
  }

  private toLookupRef(ref: StudentRef): StudentLookupRef {
    return {
      id: ref.id,
      userId: ref.userId,
      nis: ref.nis,
      nisn: '',
      status: 'ACTIVE',
      gradeId: null,
      gradeName: null,
      fullName: ref.fullName,
    }
  }

  private toEntry(
    userId: string,
    student: StudentLookupRef | null,
    admission: AdmissionApplicationRef | null,
    fallback?: StudentBillRecord,
  ): PayerDirectoryEntry {
    if (student) {
      return {
        userId,
        payerKind: 'STUDENT',
        name: student.fullName ?? fallback?.payerNameSnapshot ?? '',
        nis: student.nis,
        registrationNumber: null,
        payerCode: student.nis,
        gradeName: student.gradeName,
        waveName: null,
        studentId: student.id,
        admissionApplicationId: fallback?.admissionApplicationId ?? null,
      }
    }
    if (admission) {
      return {
        userId,
        payerKind: 'APPLICANT',
        name: admission.fullName,
        nis: null,
        registrationNumber: admission.registrationNumber,
        payerCode: admission.registrationNumber,
        gradeName: null,
        waveName: admission.waveName,
        studentId: fallback?.studentId ?? null,
        admissionApplicationId: admission.id,
      }
    }
    return {
      userId,
      payerKind: fallback?.payerKind ?? 'STUDENT',
      name: fallback?.payerNameSnapshot ?? '',
      nis:
        fallback?.payerKind === 'STUDENT' ? fallback.payerCodeSnapshot : null,
      registrationNumber:
        fallback?.payerKind === 'APPLICANT' ? fallback.payerCodeSnapshot : null,
      payerCode: fallback?.payerCodeSnapshot ?? '',
      gradeName: null,
      waveName: null,
      studentId: fallback?.studentId ?? null,
      admissionApplicationId: fallback?.admissionApplicationId ?? null,
    }
  }
}
