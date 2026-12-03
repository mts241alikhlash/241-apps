<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { toTypedSchema } from '@mts241alikhlash/ui/form'
import { useForm } from 'vee-validate'
import * as z from 'zod'

import { Button } from '@mts241alikhlash/ui/button'
import {
  Dialog,
  DialogBody,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@mts241alikhlash/ui/dialog'
import { FormControl, FloatingField } from '@mts241alikhlash/ui/form'
import { Input } from '@mts241alikhlash/ui/input'
import { ScrollArea } from '@mts241alikhlash/ui/scroll-area'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@mts241alikhlash/ui/select'
import { DatePicker } from '@mts241alikhlash/ui'
import { gradeText } from '@mts241alikhlash/web-shared/utils/grade'
import { notifyError } from '@mts241alikhlash/web-shared/utils/notify-error'
import { studentApi } from '../api/studentApi'
import type { GradeOption, Student, StudentUpdatePayload } from '../types'

import { useStudent } from '../composables/useStudent'

const FAMILY_STATUS_OPTIONS = [
  { value: 'BIOLOGICAL', label: 'Anak Kandung' },
  { value: 'STEP', label: 'Anak Tiri' },
  { value: 'ADOPTED', label: 'Anak Angkat' },
] as const

type TextFieldName =
  | 'nis'
  | 'nisn'
  | 'childOrder'
  | 'siblingCount'
  | 'previousSchoolName'
  | 'previousSchoolNpsn'
  | 'previousSchoolAddress'

const TEXT_FIELDS: {
  name: TextFieldName
  label: string
  maxlength: number
  numeric?: boolean
}[] = [
  { name: 'nis', label: 'NIS', maxlength: 20 },
  { name: 'nisn', label: 'NISN', maxlength: 20 },
  { name: 'childOrder', label: 'Anak ke', maxlength: 2, numeric: true },
  {
    name: 'siblingCount',
    label: 'Jumlah saudara',
    maxlength: 2,
    numeric: true,
  },
  { name: 'previousSchoolName', label: 'Sekolah asal', maxlength: 200 },
  { name: 'previousSchoolNpsn', label: 'NPSN sekolah asal', maxlength: 20 },
  {
    name: 'previousSchoolAddress',
    label: 'Alamat sekolah asal',
    maxlength: 255,
  },
]

const props = defineProps<{
  open: boolean
  studentId: string
  grades: GradeOption[]
}>()

const emit = defineEmits<{ 'update:open': [value: boolean]; reload: [] }>()

const { isSaving, saveStudent } = useStudent()

const open = computed({
  get: () => props.open,
  set: (value: boolean) => {
    emit('update:open', value)
  },
})

const text = (max: number) => z.string().max(max, `Maksimal ${max} karakter`)

const count = z
  .string()
  .regex(/^([0-9]|[12][0-9]|30)?$/, 'Isi angka 0 sampai 30')

const formSchema = toTypedSchema(
  z.object({
    nis: text(20),
    nisn: text(20),
    childOrder: count.refine((value) => value !== '0', 'Mulai dari 1'),
    siblingCount: count,
    familyStatus: z.string(),
    previousSchoolName: text(200),
    previousSchoolNpsn: text(20),
    previousSchoolAddress: text(255),
    admittedAt: z.string(),
    admittedGradeId: z.string(),
  }),
)

function toValues(student?: Student) {
  return {
    nis: student?.nis ?? '',
    nisn: student?.nisn ?? '',
    childOrder: String(student?.childOrder ?? ''),
    siblingCount: String(student?.siblingCount ?? ''),
    familyStatus: student?.familyStatus ?? '',
    previousSchoolName: student?.previousSchoolName ?? '',
    previousSchoolNpsn: student?.previousSchoolNpsn ?? '',
    previousSchoolAddress: student?.previousSchoolAddress ?? '',
    admittedAt: student?.admittedAt?.slice(0, 10) ?? '',
    admittedGradeId: student?.admittedGradeId ?? '',
  }
}

const form = useForm({
  validationSchema: formSchema,
  initialValues: toValues(),
})

const loaded = ref(false)

watch(
  () => [props.open, props.studentId] as const,
  async ([isOpen, studentId]) => {
    loaded.value = false
    if (!isOpen || !studentId) return
    form.resetForm({ values: toValues() })
    try {
      const response = await studentApi.getStudent(studentId)
      form.resetForm({ values: toValues(response.data.data) })
      loaded.value = true
    } catch (error: unknown) {
      notifyError(error, 'Gagal memuat biodata siswa')
      open.value = false
    }
  },
  { immediate: true },
)

const onSubmit = form.handleSubmit(async (values) => {
  if (!loaded.value) return
  const optional = (value: string) => value.trim() || null
  const number = (value: string) => (value === '' ? null : Number(value))
  const payload: StudentUpdatePayload = {
    nis: values.nis || undefined,
    nisn: values.nisn || undefined,
    childOrder: number(values.childOrder),
    siblingCount: number(values.siblingCount),
    familyStatus: (values.familyStatus ||
      null) as StudentUpdatePayload['familyStatus'],
    previousSchoolName: optional(values.previousSchoolName),
    previousSchoolNpsn: optional(values.previousSchoolNpsn),
    previousSchoolAddress: optional(values.previousSchoolAddress),
    admittedAt: optional(values.admittedAt),
    admittedGradeId: optional(values.admittedGradeId),
  }

  const { success } = await saveStudent(props.studentId, payload)
  if (success) {
    emit('reload')
    open.value = false
  }
})
</script>

<template>
  <Dialog v-model:open="open">
    <DialogContent
      class="w-full sm:max-w-xl md:max-w-xl lg:max-w-xl flex flex-col gap-0 border-l p-0"
    >
      <form
        class="flex flex-col h-full"
        @submit.prevent="onSubmit"
      >
        <DialogHeader standard>
          <DialogTitle class="text-xl"> Ubah Biodata Siswa </DialogTitle>
          <DialogDescription> </DialogDescription>
        </DialogHeader>

        <ScrollArea class="flex-1 min-h-0">
          <DialogBody>
            <div class="grid gap-4 md:grid-cols-2">
              <FloatingField
                v-for="field in TEXT_FIELDS"
                :key="field.name"
                v-slot="{ componentField }"
                :name="field.name"
                :label="field.label"
              >
                <div class="content-start">
                  <FormControl>
                    <Input
                      :maxlength="field.maxlength"
                      :inputmode="field.numeric ? 'numeric' : undefined"
                      v-bind="componentField"
                    />
                  </FormControl>
                </div>
              </FloatingField>

              <FloatingField
                v-slot="{ componentField }"
                name="familyStatus"
                label="Status dalam keluarga"
              >
                <div class="content-start">
                  <Select v-bind="componentField">
                    <FormControl>
                      <SelectTrigger class="w-full">
                        <SelectValue />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      <SelectItem
                        v-for="option in FAMILY_STATUS_OPTIONS"
                        :key="option.value"
                        :value="option.value"
                      >
                        {{ option.label }}
                      </SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </FloatingField>

              <FloatingField
                v-slot="{ componentField }"
                name="admittedGradeId"
                label="Diterima di tingkat"
              >
                <div class="content-start">
                  <Select v-bind="componentField">
                    <FormControl>
                      <SelectTrigger class="w-full">
                        <SelectValue />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      <SelectItem
                        v-for="grade in grades"
                        :key="grade.id"
                        :value="grade.id"
                      >
                        {{ gradeText(grade.name) }}
                      </SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </FloatingField>

              <FloatingField
                v-slot="{ value, handleChange }"
                name="admittedAt"
                label="Diterima tanggal"
              >
                <div class="content-start">
                  <DatePicker
                    :model-value="value ?? ''"
                    placeholder="Pilih tanggal"
                    allow-future-dates
                    @update:model-value="handleChange"
                  />
                </div>
              </FloatingField>
            </div>
          </DialogBody>
        </ScrollArea>

        <DialogFooter
          standard
          class="sm:justify-end relative mt-auto"
        >
          <Button
            type="button"
            variant="outline"
            :disabled="isSaving"
            @click="open = false"
          >
            Batal
          </Button>
          <Button
            type="submit"
            variant="default"
            :disabled="isSaving || !loaded"
          >
            {{ isSaving ? 'Menyimpan...' : 'Simpan Perubahan' }}
          </Button>
        </DialogFooter>
      </form>
    </DialogContent>
  </Dialog>
</template>
