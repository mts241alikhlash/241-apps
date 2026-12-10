import {
  ApiForbiddenException,
  ApiUnprocessableException,
} from '../../../core/filters/api-exception.js'
import type { ExamType } from '../../../exam-schedule/domain/entities/exam-schedule.entity.js'
import { categoryOf } from '../../../exam-schedule/domain/policies/exam-category.policy.js'
import type { ActivityTokenMode } from '../entities/exam-activity.entity.js'

export interface ActivityEventRef {
  semesterId: string
  type: ExamType
  status: 'DRAFT' | 'ACTIVE' | 'COMPLETED'
  startsAt: Date
  endsAt: Date
}

export function assertTypeAllowed(input: {
  type: ExamType
  manageAll: boolean
  canManageEvents?: boolean
  event: ActivityEventRef | null
  eventId: string | null
  semesterId: string
  startsAt: Date
  endsAt: Date
}): void {
  if (categoryOf(input.type) === 'NON_EXAM' && input.eventId !== null) {
    throw new ApiUnprocessableException(
      'EVENT_NOT_ALLOWED',
      'Penilaian Harian dan Tugas tidak terhubung ke periode ujian.',
    )
  }

  if (input.type === 'FINAL' && !input.manageAll) {
    throw new ApiForbiddenException(
      'FINAL_ADMIN_ONLY',
      'Asesmen Sumatif Akhir Semester (ASAS) hanya dapat dibuat oleh tata usaha atau kurikulum.',
    )
  }

  if (input.type === 'MIDTERM' && !input.manageAll) {
    if (!input.canManageEvents) {
      throw new ApiForbiddenException(
        'EXAM_ADMIN_ONLY',
        'Asesmen Sumatif Tengah Semester (ASTS) hanya dapat dibuat oleh panitia atau admin ujian.',
      )
    }
    if (
      input.event?.type !== 'MIDTERM' ||
      input.event.status !== 'ACTIVE' ||
      input.startsAt.getTime() < input.event.startsAt.getTime() ||
      input.endsAt.getTime() > input.event.endsAt.getTime()
    ) {
      throw new ApiUnprocessableException(
        'MIDTERM_OUTSIDE_EVENT',
        'Asesmen Sumatif Tengah Semester (ASTS) oleh panitia memerlukan periode ASTS yang sedang aktif dan berada di dalam rentang waktunya.',
      )
    }
  }

  if (categoryOf(input.type) === 'EXAM') {
    if (input.event?.type !== input.type) {
      throw new ApiUnprocessableException(
        'EVENT_REQUIRED',
        'Kegiatan ujian wajib memilih periode ujian yang sejenis.',
      )
    }
    if (input.event.semesterId !== input.semesterId) {
      throw new ApiUnprocessableException(
        'EVENT_SEMESTER_MISMATCH',
        'Periode ujian harus berada di semester yang sama dengan kegiatan.',
      )
    }
    if (
      input.startsAt.getTime() < input.event.startsAt.getTime() ||
      input.endsAt.getTime() > input.event.endsAt.getTime()
    ) {
      throw new ApiUnprocessableException(
        'EVENT_WINDOW_MISMATCH',
        'Jendela kegiatan ujian harus berada di dalam rentang waktu periode ujian.',
      )
    }
  }
}

export function assertActivityAllowed(input: {
  type: ExamType
  presetName: ExamType
  tokenMode: ActivityTokenMode
  manageAll: boolean
  canManageEvents?: boolean
  event: ActivityEventRef | null
  eventId: string | null
  semesterId: string
  startsAt: Date
  endsAt: Date
}): void {
  assertTypeAllowed(input)

  if (categoryOf(input.type) === 'EXAM') {
    if (input.presetName !== input.type) {
      throw new ApiUnprocessableException(
        'PRESET_LOCKED',
        'Preset kegiatan ujian terkunci ke jenis ujiannya.',
      )
    }
    if (input.tokenMode !== 'ROTATING') {
      throw new ApiUnprocessableException(
        'TOKEN_MODE_LOCKED',
        'Kegiatan ujian wajib memakai token bergilir.',
      )
    }
  } else if (categoryOf(input.presetName) === 'EXAM') {
    throw new ApiUnprocessableException(
      'PRESET_LOCKED',
      'Kegiatan non-ujian hanya dapat memakai preset Penilaian Harian atau Tugas.',
    )
  }
}
