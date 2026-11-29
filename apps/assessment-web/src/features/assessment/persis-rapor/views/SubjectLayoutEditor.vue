<script setup lang="ts">
import { onMounted, ref, watch } from 'vue'
import { Button } from '@mts241alikhlash/ui/button'
import { classroomApi } from '@/features/lookup/classroom'
import { subjectApi } from '@/features/lookup/subject'
import { persisRaporApi } from '../api/persisRaporApi'
import {
  RAPOR_GROUPS,
  buildLayoutRows,
  moveRow,
  setRowGroup,
  toLayoutPayload,
  type LayoutRow,
  type RaporGroupCode,
} from '../layout/layoutRows'

interface GradeOption {
  id: string
  name: string
}

const grades = ref<GradeOption[]>([])
const gradeId = ref('')
const subjects = ref<{ id: string; name: string }[]>([])
const rows = ref<LayoutRow[]>([])
const error = ref<string | null>(null)
const saved = ref(false)
const saving = ref(false)

async function loadOptions() {
  try {
    const [classrooms, subjectList] = await Promise.all([
      classroomApi.getClassrooms({ limit: 200 }),
      subjectApi.getSubjects({ limit: 500 }),
    ])
    const byId = new Map<string, GradeOption>()
    for (const classroom of classrooms.data.data) {
      if (!byId.has(classroom.gradeId)) {
        byId.set(classroom.gradeId, {
          id: classroom.gradeId,
          name: classroom.grade?.name ?? classroom.gradeId,
        })
      }
    }
    grades.value = [...byId.values()]
    subjects.value = subjectList.data.data
  } catch {
    error.value = 'Daftar kelas dan mata pelajaran tidak dapat dimuat.'
  }
}

async function loadLayout(id: string) {
  rows.value = []
  saved.value = false
  if (!id) return
  try {
    const res = await persisRaporApi.getLayout(id)
    rows.value = buildLayoutRows(subjects.value, res.data.data.entries)
  } catch {
    error.value = 'Susunan Bidang Kajian tidak dapat dimuat.'
  }
}

async function save() {
  saving.value = true
  error.value = null
  saved.value = false
  try {
    await persisRaporApi.saveLayout(gradeId.value, toLayoutPayload(rows.value))
    saved.value = true
  } catch {
    error.value = 'Susunan gagal disimpan. Coba lagi.'
  } finally {
    saving.value = false
  }
}

watch(gradeId, (id) => void loadLayout(id))

onMounted(() => void loadOptions())
</script>

<template>
  <section
    class="space-y-3"
    aria-labelledby="persis-layout-title"
  >
    <h2
      id="persis-layout-title"
      class="font-medium"
    >
      Bidang Kajian per kelas
    </h2>

    <label class="flex flex-col gap-1 md:w-64">
      Kelas
      <select
        v-model="gradeId"
        aria-label="Pilih kelas"
        class="rounded border px-2 py-1"
      >
        <option
          value=""
          disabled
        >
          Pilih kelas
        </option>
        <option
          v-for="grade in grades"
          :key="grade.id"
          :value="grade.id"
        >
          {{ grade.name }}
        </option>
      </select>
    </label>

    <p
      v-if="error"
      role="alert"
      class="text-destructive"
    >
      {{ error }}
    </p>
    <p
      v-if="saved"
      role="status"
    >
      Susunan Bidang Kajian tersimpan.
    </p>

    <div
      v-if="gradeId"
      class="overflow-x-auto"
    >
      <table class="w-full border-collapse text-sm">
        <thead>
          <tr class="border-b text-left">
            <th class="py-2 pr-2">Mata Pelajaran</th>
            <th class="py-2 pr-2">Bidang Kajian</th>
            <th class="py-2 pr-2">Induk (opsional)</th>
            <th class="py-2">Urutan</th>
          </tr>
        </thead>
        <tbody>
          <tr
            v-for="(row, index) in rows"
            :key="row.subjectId"
            class="border-b"
          >
            <td class="py-2 pr-2">{{ row.name }}</td>
            <td class="py-2 pr-2">
              <select
                :value="row.groupCode"
                :aria-label="`Bidang Kajian ${row.name}`"
                class="rounded border px-2 py-1"
                @change="
                  rows = setRowGroup(
                    rows,
                    index,
                    ($event.target as HTMLSelectElement)
                      .value as RaporGroupCode,
                  )
                "
              >
                <option
                  v-for="group in RAPOR_GROUPS"
                  :key="group.code"
                  :value="group.code"
                >
                  {{ group.label }}
                </option>
              </select>
            </td>
            <td class="py-2 pr-2">
              <input
                v-model="row.parentLabel"
                maxlength="120"
                :aria-label="`Induk ${row.name}`"
                class="w-48 rounded border px-2 py-1"
              />
            </td>
            <td class="py-2">
              <div class="flex gap-1">
                <Button
                  variant="outline"
                  :aria-label="`Naik ${row.name}`"
                  @click="rows = moveRow(rows, index, -1)"
                >
                  Naik
                </Button>
                <Button
                  variant="outline"
                  :aria-label="`Turun ${row.name}`"
                  @click="rows = moveRow(rows, index, 1)"
                >
                  Turun
                </Button>
              </div>
            </td>
          </tr>
        </tbody>
      </table>
    </div>

    <Button
      v-if="gradeId"
      :disabled="saving || rows.length === 0"
      @click="save"
    >
      {{ saving ? 'Menyimpan...' : 'Simpan Bidang Kajian' }}
    </Button>
  </section>
</template>
