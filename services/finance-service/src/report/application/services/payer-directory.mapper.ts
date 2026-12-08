import type { StudentBillRecord } from '../../../bill/domain/entities/bill.entity.js'
import type { AdmissionApplicationRef } from '../../../platform/admission-lookup/admission-lookup.port.js'
import type {
  StudentLookupRef,
  StudentRef,
} from '../../../platform/student-lookup/student-lookup.port.js'
import type { PayerDirectoryEntry } from '../../domain/entities/stage2-report.entity.js'

export function toStudentLookupRef(ref: StudentRef): StudentLookupRef {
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

export function toPayerDirectoryEntry(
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
      studentStatus: student.status,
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
      studentStatus: null,
    }
  }
  return {
    userId,
    payerKind: fallback?.payerKind ?? 'STUDENT',
    name: fallback?.payerNameSnapshot ?? '',
    nis: fallback?.payerKind === 'STUDENT' ? fallback.payerCodeSnapshot : null,
    registrationNumber:
      fallback?.payerKind === 'APPLICANT' ? fallback.payerCodeSnapshot : null,
    payerCode: fallback?.payerCodeSnapshot ?? '',
    gradeName: null,
    waveName: null,
    studentId: fallback?.studentId ?? null,
    admissionApplicationId: fallback?.admissionApplicationId ?? null,
    studentStatus: null,
  }
}
