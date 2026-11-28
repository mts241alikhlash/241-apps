<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { Button } from '@mts241alikhlash/ui/button'
import {
  homeroomApi,
  type HomeroomData,
  type HomeroomStudent,
  type PredicateLetter,
} from '../api/homeroomApi'
import { useDirtyState } from '../composables/useDirtyState'
import { persisRaporApi } from '../../persis-rapor/api/persisRaporApi'

const PERSONALITY = [
  ['worshipConduct', 'Kelakuan: ketaatan beribadah'],
  ['moralConduct', 'Kelakuan: upaya peningkatan akhlaq'],
  ['diligence', 'Kerajinan'],
  ['discipline', 'Kedisiplinan'],
  ['neatness', 'Kerapihan'],
  ['cleanliness', 'Kebersihan'],
] as const

const PREDICATES: PredicateLetter[] = ['A', 'B', 'C', 'D']

const classroomId = ref(
  new URLSearchParams(window.location.search).get('classroomId') ?? '',
)
const data = ref<HomeroomData | null>(null)
const error = ref<string | null>(null)
const saving = ref(false)
const { draft, isDirty, reset } = useDirtyState<HomeroomStudent[]>([])

const isEven = computed(() => data.value?.isEvenSemester ?? false)

async function load() {
  error.value = null
  if (!classroomId.value) return
  try {
    const res = await homeroomApi.getData(classroomId.value)
    data.value = res.data.data
    const students: HomeroomStudent[] = res.data.data.students
    reset(students)
  } catch {
    error.value =
      'Data rapor tidak dapat dimuat. Pastikan Anda wali kelas kelas ini.'
  }
}

async function save() {
  saving.value = true
  error.value = null
  try {
    await homeroomApi.saveData(classroomId.value, draft.value)
    reset(structuredClone(draft.value))
  } catch {
    error.value = 'Data rapor gagal disimpan. Coba lagi.'
  } finally {
    saving.value = false
  }
}

function openPdf(blob: Blob) {
  window.open(URL.createObjectURL(blob), '_blank', 'noopener')
}

async function printClass() {
  error.value = null
  try {
    openPdf((await persisRaporApi.downloadClassPdf(classroomId.value)).data)
  } catch {
    error.value = 'Rapor Persis tidak dapat dicetak. Coba lagi.'
  }
}

async function printStudent(student: HomeroomStudent) {
  error.value = null
  try {
    openPdf(
      (
        await persisRaporApi.downloadStudentPdf(
          classroomId.value,
          student.enrollmentId,
        )
      ).data,
    )
  } catch {
    error.value = 'Rapor Persis tidak dapat dicetak. Coba lagi.'
  }
}

function addExtracurricular(student: HomeroomStudent) {
  student.extracurriculars.push({ name: '', score: null, grade: null })
}

function removeExtracurricular(student: HomeroomStudent, index: number) {
  student.extracurriculars.splice(index, 1)
}

function onBeforeUnload(event: BeforeUnloadEvent) {
  if (isDirty.value) event.preventDefault()
}

onMounted(() => {
  window.addEventListener('beforeunload', onBeforeUnload)
  void load()
})
</script>

<template>
  <div class="space-y-6 p-4">
    <div class="flex items-center justify-between gap-2">
      <h1 class="text-xl font-semibold">Data Rapor Wali Kelas</h1>
      <div class="flex gap-2">
        <Button
          variant="outline"
          :disabled="!classroomId"
          @click="printClass"
        >
          Cetak Rapor Persis Kelas
        </Button>
        <Button
          :disabled="!isDirty || saving"
          @click="save"
        >
          {{ saving ? 'Menyimpan...' : 'Simpan Semua' }}
        </Button>
      </div>
    </div>

    <p
      v-if="isDirty"
      role="status"
      class="text-amber-700"
    >
      Ada perubahan yang belum disimpan.
    </p>
    <p
      v-if="error"
      role="alert"
      class="text-destructive"
    >
      {{ error }}
    </p>

    <section
      v-for="student in draft"
      :key="student.enrollmentId"
      class="space-y-3 rounded-md border p-4"
      :aria-label="`Data rapor ${student.studentName ?? ''}`"
    >
      <h2 class="font-medium">
        {{ student.studentName ?? '-' }}
        <span class="text-sm text-muted-foreground">{{
          student.studentNis
        }}</span>
        <Button
          variant="outline"
          class="ml-2"
          @click="printStudent(student)"
        >
          Cetak Rapor Persis
        </Button>
      </h2>

      <div>
        <h3 class="text-sm font-semibold">Ekstrakurikuler</h3>
        <div
          v-for="(item, index) in student.extracurriculars"
          :key="index"
          class="mt-1 flex flex-wrap gap-2"
        >
          <input
            v-model="item.name"
            :aria-label="`Nama ekstrakurikuler ${index + 1}`"
            class="rounded border px-2 py-1"
            maxlength="100"
          />
          <input
            v-model.number="item.score"
            type="number"
            min="0"
            max="100"
            :aria-label="`Nilai ekstrakurikuler ${index + 1}`"
            class="w-24 rounded border px-2 py-1"
          />
          <select
            v-model="item.grade"
            :aria-label="`Predikat ekstrakurikuler ${index + 1}`"
            class="rounded border px-2 py-1"
          >
            <option :value="null">-</option>
            <option
              v-for="p in PREDICATES"
              :key="p"
              :value="p"
            >
              {{ p }}
            </option>
          </select>
          <Button
            variant="ghost"
            size="sm"
            @click="removeExtracurricular(student, index)"
          >
            Hapus
          </Button>
        </div>
        <Button
          variant="outline"
          size="sm"
          class="mt-2"
          @click="addExtracurricular(student)"
        >
          Tambah ekstrakurikuler
        </Button>
      </div>

      <div class="grid gap-2 sm:grid-cols-3">
        <label
          v-for="[field, label] in PERSONALITY"
          :key="field"
          class="text-sm"
        >
          {{ label }}
          <select
            v-model="student[field]"
            class="mt-1 block w-full rounded border px-2 py-1"
          >
            <option :value="null">-</option>
            <option
              v-for="p in PREDICATES"
              :key="p"
              :value="p"
            >
              {{ p }}
            </option>
          </select>
        </label>
      </div>

      <div class="grid gap-2 sm:grid-cols-3">
        <label class="text-sm">
          Sakit (hari)
          <input
            v-model.number="student.sickDays"
            type="number"
            min="0"
            class="mt-1 block w-full rounded border px-2 py-1"
          />
        </label>
        <label class="text-sm">
          Ijin (hari)
          <input
            v-model.number="student.excusedDays"
            type="number"
            min="0"
            class="mt-1 block w-full rounded border px-2 py-1"
          />
        </label>
        <label class="text-sm">
          Tanpa keterangan (hari)
          <input
            v-model.number="student.absentDays"
            type="number"
            min="0"
            class="mt-1 block w-full rounded border px-2 py-1"
          />
        </label>
      </div>

      <label class="block text-sm">
        Catatan wali kelas
        <textarea
          v-model="student.homeroomNote"
          maxlength="500"
          rows="2"
          class="mt-1 block w-full rounded border px-2 py-1"
        />
      </label>

      <div
        v-if="isEven"
        class="grid gap-2 sm:grid-cols-2"
      >
        <label class="text-sm">
          Kenaikan kelas
          <select
            v-model="student.promotionStatus"
            class="mt-1 block w-full rounded border px-2 py-1"
          >
            <option :value="null">-</option>
            <option value="PROMOTED">Naik ke kelas</option>
            <option value="RETAINED">Tinggal di kelas</option>
          </select>
        </label>
        <label class="text-sm">
          Kelas tujuan
          <input
            v-model="student.promotionTarget"
            maxlength="50"
            class="mt-1 block w-full rounded border px-2 py-1"
          />
        </label>
      </div>
    </section>
  </div>
</template>
