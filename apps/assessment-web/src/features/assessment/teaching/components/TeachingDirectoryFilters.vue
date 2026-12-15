<script setup lang="ts">
import { SearchInput } from '@mts241alikhlash/ui'
import { Button } from '@mts241alikhlash/ui/button'
import { FloatingLabelField } from '@mts241alikhlash/ui/form'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@mts241alikhlash/ui/select'
import type { Semester } from '@/features/lookup/semester'
import { semesterLabelOf } from '../logic/groupTeachingAssignments'

defineProps<{
  semesters: Semester[]
  teacherOptions: { id: string; name: string }[]
  gradeLevels: number[]
  allGradesValue: string
  allTeachersValue: string
}>()

const selectedSemesterId = defineModel<string>('semesterId', { required: true })
const selectedTeacher = defineModel<string>('teacher', { required: true })
const selectedGrade = defineModel<string>('grade', { required: true })
const searchQuery = defineModel<string>('search', { required: true })
</script>

<template>
  <div class="flex flex-wrap items-end gap-2">
    <FloatingLabelField
      v-if="semesters.length > 0"
      label="Semester"
      :floating="Boolean(selectedSemesterId)"
      class="w-fit min-w-36"
    >
      <Select v-model="selectedSemesterId">
        <SelectTrigger class="w-full">
          <SelectValue placeholder="Pilih semester" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem
            v-for="sem in semesters"
            :key="sem.id"
            :value="sem.id"
          >
            {{ semesterLabelOf(sem) }}
          </SelectItem>
        </SelectContent>
      </Select>
    </FloatingLabelField>

    <FloatingLabelField
      v-if="teacherOptions.length > 0"
      label="Guru"
      :floating="Boolean(selectedTeacher)"
      class="w-fit min-w-32"
    >
      <Select v-model="selectedTeacher">
        <SelectTrigger class="w-full">
          <SelectValue placeholder="Semua" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem :value="allTeachersValue">Semua</SelectItem>
          <SelectItem
            v-for="teacher in teacherOptions"
            :key="teacher.id"
            :value="teacher.id"
          >
            {{ teacher.name }}
          </SelectItem>
        </SelectContent>
      </Select>
    </FloatingLabelField>

    <div
      v-if="gradeLevels.length > 0"
      class="flex flex-wrap items-center gap-1"
    >
      <Button
        :variant="selectedGrade === allGradesValue ? 'default' : 'outline'"
        @click="selectedGrade = allGradesValue"
      >
        Semua
      </Button>
      <Button
        v-for="level in gradeLevels"
        :key="level"
        :variant="selectedGrade === String(level) ? 'default' : 'outline'"
        @click="selectedGrade = String(level)"
      >
        Tingkat {{ level }}
      </Button>
    </div>

    <SearchInput
      v-model="searchQuery"
      class="sm:ml-auto sm:w-56"
      label="Cari mapel, kelas, atau guru"
    />
  </div>
</template>
