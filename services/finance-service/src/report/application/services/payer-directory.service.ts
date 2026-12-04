import { Injectable } from '@nestjs/common'
import type { StudentBillRecord } from '../../../bill/domain/entities/bill.entity.js'
import {
  type AdmissionApplicationRef,
  IAdmissionLookupPort,
} from '../../../platform/admission-lookup/admission-lookup.port.js'
import {
  IStudentLookupPort,
  type StudentLookupRef,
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

    const missingStudentIds: string[] = []
    for (let i = 0; i < missingUserIds.length; i += LOOKUP_CONCURRENCY) {
      const chunk = missingUserIds.slice(i, i + LOOKUP_CONCURRENCY)
      const resolved = await Promise.all(
        chunk.map((uid) => this.studentLookup.findStudentIdByUserId(uid)),
      )
      for (const sid of resolved) {
        if (sid) missingStudentIds.push(sid)
      }
    }

    if (missingStudentIds.length > 0) {
      const refs = await this.studentLookup.listByIds(missingStudentIds)
      for (const ref of refs) {
        byUserId.set(ref.userId, {
          id: ref.id,
          userId: ref.userId,
          nis: ref.nis,
          nisn: '',
          status: 'ACTIVE',
          gradeId: null,
          gradeName: null,
          fullName: ref.fullName,
        })
      }
    }

    return byUserId
  }

  async resolveForBills(
    bills: readonly StudentBillRecord[],
  ): Promise<Map<string, PayerDirectoryEntry>> {
    const userIds = [...new Set(bills.map((bill) => bill.payerUserId))]
    const result = new Map<string, PayerDirectoryEntry>()
    if (userIds.length === 0) return result

    const studentsByUserId = await this.resolveStudentsByUserIds(userIds)
    const nonStudentUserIds = userIds.filter(
      (uid) => !studentsByUserId.has(uid),
    )

    const admissionsByUserId = new Map<string, AdmissionApplicationRef>()
    if (nonStudentUserIds.length > 0) {
      const apps = await this.admissionLookup.findByUserIds(nonStudentUserIds)
      for (const app of apps) {
        admissionsByUserId.set(app.userId, app)
      }
    }

    for (const bill of bills) {
      if (result.has(bill.payerUserId)) continue
      const student = studentsByUserId.get(bill.payerUserId)
      const admission = admissionsByUserId.get(bill.payerUserId)
      result.set(
        bill.payerUserId,
        this.toEntry(
          bill.payerUserId,
          student ?? null,
          admission ?? null,
          bill,
        ),
      )
    }

    return result
  }

  async findOptionalStudentByUserId(
    userId: string,
  ): Promise<StudentLookupRef | null> {
    const map = await this.resolveStudentsByUserIds([userId])
    return map.get(userId) ?? null
  }

  async findOptionalPayerByUserId(
    userId: string,
    fallbackBills: readonly StudentBillRecord[] = [],
  ): Promise<PayerDirectoryEntry | null> {
    const student = await this.findOptionalStudentByUserId(userId)
    if (student) {
      return this.toEntry(userId, student, null, fallbackBills[0])
    }
    const apps = await this.admissionLookup.findByUserIds([userId])
    const admission = apps[0] ?? null
    if (admission) {
      return this.toEntry(userId, null, admission, fallbackBills[0])
    }
    if (fallbackBills[0]) {
      return this.toEntry(userId, null, null, fallbackBills[0])
    }
    return null
  }

  async searchStudentUserIds(search: string): Promise<string[]> {
    const rows = await this.studentLookup.searchStudents({
      search,
      limit: CATALOG_SEARCH_LIMIT,
    })
    return rows.map((row) => row.userId)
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
