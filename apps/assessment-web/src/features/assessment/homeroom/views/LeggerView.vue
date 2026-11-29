<script setup lang="ts">
import { onMounted, ref, watch } from 'vue'
import { Button } from '@mts241alikhlash/ui/button'
import { FloatingLabelField } from '@mts241alikhlash/ui/form'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@mts241alikhlash/ui/select'
import { AcademicPeriodFilter } from '@/features/lookup/semester'
import { useHomeroomClassroom } from '../composables/useHomeroomClassroom'
import { homeroomApi, type Legger } from '../api/homeroomApi'

const legger = ref<Legger | null>(null)
const error = ref<string | null>(null)

const {
  semesters,
  classrooms,
  selectedClassroomId,
  selectedSemesterId,
  semesterModel,
  classroomModel,
  loadSemesters,
} = useHomeroomClassroom()

async function load() {
  error.value = null
  if (!selectedClassroomId.value) {
    legger.value = null
    return
  }
  try {
    const res = await homeroomApi.getLegger(
      selectedClassroomId.value,
      selectedSemesterId.value || undefined,
    )
    legger.value = res.data.data
  } catch {
    error.value =
      'Legger tidak dapat dimuat. Pastikan Anda wali kelas kelas ini.'
  }
}

watch([selectedClassroomId, selectedSemesterId], () => void load())

onMounted(async () => {
  await loadSemesters()
  await load()
})

function print() {
  window.print()
}
</script>

<template>
  <div class="space-y-4 p-4">
    <div class="flex items-center justify-between gap-2 print:hidden">
      <h1 class="text-xl font-semibold">Legger Kelas</h1>
      <Button
        variant="outline"
        @click="print"
        >Cetak</Button
      >
    </div>

    <div class="flex flex-wrap items-end gap-2 print:hidden">
      <AcademicPeriodFilter
        v-model:semester-id="semesterModel"
        :semesters="semesters"
      />

      <FloatingLabelField
        label="Kelas"
        floating
      >
        <Select v-model="classroomModel">
          <SelectTrigger class="w-full">
            <SelectValue placeholder="Pilih kelas" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem
              v-for="c in classrooms"
              :key="c.id"
              :value="c.id"
            >
              {{ c.code }}
            </SelectItem>
          </SelectContent>
        </Select>
      </FloatingLabelField>
    </div>

    <p
      v-if="error"
      role="alert"
      class="text-destructive"
    >
      {{ error }}
    </p>

    <div
      v-if="legger"
      class="max-h-[70vh] overflow-auto rounded-md border print:max-h-none"
    >
      <table class="w-full border-collapse text-sm">
        <thead class="sticky top-0 bg-background">
          <tr>
            <th class="border px-2 py-1 text-left">No</th>
            <th class="border px-2 py-1 text-left">Nama</th>
            <th
              v-for="subject in legger.subjects"
              :key="subject.subjectId"
              class="border px-2 py-1 text-right"
            >
              {{ subject.name }}
            </th>
            <th class="border px-2 py-1 text-right">Jumlah</th>
            <th class="border px-2 py-1 text-right">Rata-rata</th>
            <th class="border px-2 py-1 text-right">Peringkat</th>
            <th class="border px-2 py-1 text-right">S</th>
            <th class="border px-2 py-1 text-right">I</th>
            <th class="border px-2 py-1 text-right">A</th>
          </tr>
        </thead>
        <tbody>
          <tr
            v-for="(student, index) in legger.students"
            :key="student.enrollmentId"
          >
            <td class="border px-2 py-1">{{ index + 1 }}</td>
            <td class="border px-2 py-1">{{ student.studentName ?? '-' }}</td>
            <td
              v-for="subject in legger.subjects"
              :key="subject.subjectId"
              class="border px-2 py-1 text-right"
            >
              {{ student.scores[subject.subjectId] ?? '-' }}
            </td>
            <td class="border px-2 py-1 text-right">{{ student.total }}</td>
            <td class="border px-2 py-1 text-right">
              {{ student.average ?? '-' }}
            </td>
            <td class="border px-2 py-1 text-right">
              {{ student.rank ?? '-' }}
            </td>
            <td class="border px-2 py-1 text-right">
              {{ student.absence.sickDays }}
            </td>
            <td class="border px-2 py-1 text-right">
              {{ student.absence.excusedDays }}
            </td>
            <td class="border px-2 py-1 text-right">
              {{ student.absence.absentDays }}
            </td>
          </tr>
        </tbody>
      </table>
    </div>
  </div>
</template>
