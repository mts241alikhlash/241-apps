import { computed, ref } from 'vue'
import { useQuery } from '@tanstack/vue-query'
import { notifyError } from '@mts241alikhlash/web-shared/utils/notify-error'
import { useScopedClassrooms } from '@/features/lookup/classroom'
import { EVERY_CLASSROOM } from '@/features/lookup/teaching-assignment'
import {
  homeroomApi,
  type HomeroomStudent,
} from '../../homeroom/api/homeroomApi'
import { raporFormatApi } from '../../rapor-format/api/raporFormatApi'
import { raporKeys } from '../queryKeys'

export type RaporPrintPart =
  'nilai' | 'rapor' | 'rekap' | 'identitas' | 'sampul'

export interface PrintStudentRow extends HomeroomStudent {
  no: number
}

function openPdf(blob: Blob) {
  window.open(URL.createObjectURL(blob), '_blank', 'noopener')
}

export function usePrintRapor(options?: { mineOnly?: boolean }) {
  const scope = useScopedClassrooms(
    options?.mineOnly ? 'rapor-print-mine' : 'rapor-print',
    async (semesterId) => {
      const res = await homeroomApi.getClassrooms(
        semesterId,
        options?.mineOnly ? { mineOnly: true } : undefined,
      )
      return res.data?.data ?? []
    },
    { autoSelectSingle: true },
  )
  const printing = ref(false)

  const classroomId = computed(() =>
    scope.selectedClassroomId.value === EVERY_CLASSROOM
      ? null
      : scope.selectedClassroomId.value,
  )

  const dataQuery = useQuery({
    queryKey: computed(() =>
      raporKeys.printStudents(
        classroomId.value ?? '',
        scope.selectedSemesterId.value,
      ),
    ),
    queryFn: async () => {
      const res = await homeroomApi.getData(
        classroomId.value ?? '',
        scope.selectedSemesterId.value || undefined,
      )
      return res.data.data
    },
    enabled: computed(() => classroomId.value !== null),
  })

  const studentRows = computed<PrintStudentRow[]>(() =>
    (dataQuery.data.value?.students ?? []).map((student, index) => ({
      ...student,
      no: index + 1,
    })),
  )

  const loading = computed(
    () => classroomId.value !== null && dataQuery.isPending.value,
  )

  const emptyMessage = computed(() => {
    if (scope.classroomOptions.value.length === 0) {
      return 'Tidak ada kelas yang bisa Anda lihat di semester ini.'
    }
    return classroomId.value
      ? 'Belum ada siswa di kelas ini.'
      : 'Pilih tingkat dan kelas terlebih dahulu.'
  })

  async function printClass(part: RaporPrintPart) {
    const id = classroomId.value
    if (!id) return
    printing.value = true
    try {
      const res = await raporFormatApi.downloadClassPdf(
        id,
        scope.selectedSemesterId.value || undefined,
        part,
      )
      openPdf(res.data)
    } catch (error: unknown) {
      notifyError(error, 'Gagal mencetak rapor kelas.')
    } finally {
      printing.value = false
    }
  }

  async function printStudent(enrollmentId: string, part: RaporPrintPart) {
    const id = classroomId.value
    if (!id) return
    printing.value = true
    try {
      const res = await raporFormatApi.downloadStudentPdf(
        id,
        enrollmentId,
        scope.selectedSemesterId.value || undefined,
        part,
      )
      openPdf(res.data)
    } catch (error: unknown) {
      notifyError(error, 'Gagal mencetak rapor siswa.')
    } finally {
      printing.value = false
    }
  }

  return {
    ...scope,
    classroomId,
    studentRows,
    loading,
    printing,
    emptyMessage,
    printClass,
    printStudent,
  }
}
