<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { useForm } from 'vee-validate'
import { CheckCircle2 } from '@lucide/vue'
import {
  DatePicker,
  FormattedNumberInput,
  SearchInput,
} from '@mts241alikhlash/ui'
import { Alert, AlertDescription, AlertTitle } from '@mts241alikhlash/ui/alert'
import { Button } from '@mts241alikhlash/ui/button'
import { Checkbox } from '@mts241alikhlash/ui/checkbox'
import {
  Dialog,
  DialogBody,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@mts241alikhlash/ui/dialog'
import { FloatingField, FormControl } from '@mts241alikhlash/ui/form'
import {
  type AcceptableValue,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@mts241alikhlash/ui/select'
import { Textarea } from '@mts241alikhlash/ui/textarea'
import { MONTH_NAMES } from '../../shared/config'
import { formatRupiah, todayIsoDate } from '../../shared/format'
import type {
  AcademicYearRefItem,
  BulkSppPayload,
  BulkSppResult,
  ClassroomRefItem,
  FeeTypeItem,
  GradeRefItem,
  SemesterRefItem,
  StudentRefItem,
} from '../../shared/types'
import { bulkSppFormSchema } from '../schemas/billSchemas'

const props = defineProps<{
  open: boolean
  feeTypes: FeeTypeItem[]
  academicYears: AcademicYearRefItem[]
  semesters: SemesterRefItem[]
  grades: GradeRefItem[]
  classrooms: ClassroomRefItem[]
  students: StudentRefItem[]
  result: BulkSppResult | null
  submitting?: boolean
  errorMessage?: string | null
}>()

const emit = defineEmits<{
  'update:open': [value: boolean]
  submit: [payload: BulkSppPayload]
  resetResult: []
}>()

const studentSearch = ref('')

const monthlyFeeTypes = computed(() =>
  props.feeTypes.filter((ft) => ft.isActive && ft.billingCycle === 'MONTHLY'),
)

const { handleSubmit, resetForm, values, setFieldValue, errors } = useForm({
  validationSchema: bulkSppFormSchema,
  initialValues: {
    feeTypeId: '',
    academicYearId: '',
    semesterId: '',
    periodMonth: String(Number(todayIsoDate().slice(5, 7))),
    periodYear: Number(todayIsoDate().slice(0, 4)),
    issueDate: todayIsoDate(),
    dueDate: '',
    targetMode: 'ALL' as 'ALL' | 'GRADE' | 'CLASSROOM' | 'MANUAL',
    gradeId: '',
    classroomId: '',
    userIds: [] as string[],
    note: '',
  },
})

const filteredSemesters = computed(() => {
  if (!values.academicYearId) return props.semesters
  return props.semesters.filter(
    (sem) => sem.academicYearId === values.academicYearId,
  )
})

const filteredClassrooms = computed(() => {
  if (!values.academicYearId) return props.classrooms
  return props.classrooms.filter(
    (cls) => cls.academicYearId === values.academicYearId,
  )
})

const filteredStudents = computed(() => {
  const active = props.students.filter((stu) => stu.status === 'ACTIVE')
  const keyword = studentSearch.value.trim().toLocaleLowerCase('id')
  if (!keyword) return active
  return active.filter(
    (stu) =>
      (stu.fullName ?? '').toLocaleLowerCase('id').includes(keyword) ||
      stu.nis.toLocaleLowerCase('id').includes(keyword),
  )
})

watch(
  () => props.open,
  (isOpen) => {
    if (!isOpen) return
    const today = todayIsoDate()
    studentSearch.value = ''
    resetForm({
      values: {
        feeTypeId: monthlyFeeTypes.value[0]?.id ?? '',
        academicYearId: props.academicYears[0]?.id ?? '',
        semesterId: '',
        periodMonth: String(Number(today.slice(5, 7))),
        periodYear: Number(today.slice(0, 4)),
        issueDate: today,
        dueDate: '',
        targetMode: 'ALL',
        gradeId: '',
        classroomId: '',
        userIds: [],
        note: '',
      },
    })
  },
  { immediate: true },
)

function handleAcademicYearChange(nextValue: AcceptableValue) {
  const nextYearId = typeof nextValue === 'string' ? nextValue : ''
  setFieldValue('academicYearId', nextYearId)
  if (
    values.semesterId &&
    !props.semesters.some(
      (sem) =>
        sem.id === values.semesterId && sem.academicYearId === nextYearId,
    )
  ) {
    setFieldValue('semesterId', '')
  }
  if (
    values.classroomId &&
    !props.classrooms.some(
      (cls) =>
        cls.id === values.classroomId && cls.academicYearId === nextYearId,
    )
  ) {
    setFieldValue('classroomId', '')
  }
}

function selectTargetMode(mode: 'ALL' | 'GRADE' | 'CLASSROOM' | 'MANUAL') {
  setFieldValue('targetMode', mode)
  if (mode !== 'GRADE') setFieldValue('gradeId', '')
  if (mode !== 'CLASSROOM') setFieldValue('classroomId', '')
  if (mode !== 'MANUAL') setFieldValue('userIds', [])
}

function toggleManualStudent(userId: string, checked: boolean) {
  const current = new Set(values.userIds ?? [])
  if (checked) current.add(userId)
  else current.delete(userId)
  setFieldValue('userIds', [...current])
}

const onSubmit = handleSubmit((form) => {
  emit('submit', {
    feeTypeId: form.feeTypeId,
    academicYearId: form.academicYearId,
    semesterId: form.semesterId || null,
    periodYear: Number(form.periodYear),
    periodMonth: Number(form.periodMonth),
    ...(form.issueDate ? { issueDate: form.issueDate } : {}),
    dueDate: form.dueDate || null,
    ...(form.targetMode === 'GRADE' ? { gradeId: form.gradeId } : {}),
    ...(form.targetMode === 'CLASSROOM'
      ? { classroomId: form.classroomId }
      : {}),
    ...(form.targetMode === 'MANUAL' ? { userIds: form.userIds } : {}),
    note: form.note?.trim() || null,
  })
})
</script>

<template>
  <Dialog
    :open="open"
    @update:open="emit('update:open', $event)"
  >
    <DialogContent
      size="xl"
      data-testid="bulk-spp-dialog"
    >
      <DialogHeader standard>
        <DialogTitle>Generate Tagihan SPP Massal</DialogTitle>
        <DialogDescription>
          Terbitkan tagihan bulanan secara idempoten dengan penerapan otomatis
          keringanan santri yang berlaku.
        </DialogDescription>
      </DialogHeader>

      <div
        v-if="result"
        class="flex min-h-0 flex-1 flex-col"
      >
        <DialogBody
          class="space-y-4"
          data-testid="bulk-spp-result"
        >
          <Alert>
            <CheckCircle2 aria-hidden="true" />
            <AlertTitle>Generate SPP Selesai</AlertTitle>
            <AlertDescription>
              {{ result.createdCount }} tagihan berhasil diterbitkan dan
              {{ result.skippedCount }} santri dilewati karena sudah tertagih
              pada periode tersebut.
            </AlertDescription>
          </Alert>

          <div
            v-if="result.bills.length > 0"
            class="max-h-60 space-y-1.5 overflow-y-auto rounded-md border p-3"
          >
            <p class="font-medium text-foreground">Tagihan Baru:</p>
            <div
              v-for="bill in result.bills"
              :key="bill.id"
              class="flex items-center justify-between text-control"
            >
              <span class="tabular-nums">
                {{ bill.billNumber }} - {{ bill.payerNameSnapshot }}
              </span>
              <span class="font-medium tabular-nums">
                {{ formatRupiah(bill.remainingAmount) }}
              </span>
            </div>
          </div>
        </DialogBody>

        <DialogFooter
          standard
          class="justify-between"
        >
          <Button
            type="button"
            variant="outline"
            @click="emit('resetResult')"
          >
            Generate Periode Lain
          </Button>
          <Button
            type="button"
            @click="emit('update:open', false)"
          >
            Tutup
          </Button>
        </DialogFooter>
      </div>

      <form
        v-else
        class="flex min-h-0 flex-1 flex-col"
        @submit.prevent="onSubmit"
      >
        <DialogBody class="grid gap-4 sm:grid-cols-2">
          <Alert
            v-if="errorMessage"
            variant="destructive"
            role="alert"
            class="sm:col-span-2"
          >
            <AlertDescription>{{ errorMessage }}</AlertDescription>
          </Alert>

          <FloatingField
            v-slot="{ value, handleChange }"
            name="feeTypeId"
            label="Jenis Biaya Bulanan (SPP)"
            required
          >
            <Select
              :model-value="value"
              :disabled="submitting"
              data-testid="bulk-spp-fee-type-select"
              @update:model-value="handleChange"
            >
              <FormControl>
                <SelectTrigger class="w-full">
                  <SelectValue placeholder="Pilih jenis biaya bulanan" />
                </SelectTrigger>
              </FormControl>
              <SelectContent>
                <SelectItem
                  v-for="ft in monthlyFeeTypes"
                  :key="ft.id"
                  :value="ft.id"
                >
                  {{ ft.name }} ({{ formatRupiah(ft.defaultAmount) }})
                </SelectItem>
              </SelectContent>
            </Select>
          </FloatingField>

          <FloatingField
            v-slot="{ value }"
            name="academicYearId"
            label="Tahun Ajaran"
            required
          >
            <Select
              :model-value="value"
              :disabled="submitting"
              data-testid="bulk-spp-academic-year-select"
              @update:model-value="handleAcademicYearChange"
            >
              <FormControl>
                <SelectTrigger class="w-full">
                  <SelectValue placeholder="Pilih tahun ajaran" />
                </SelectTrigger>
              </FormControl>
              <SelectContent>
                <SelectItem
                  v-for="year in academicYears"
                  :key="year.id"
                  :value="year.id"
                >
                  {{ year.name }}
                </SelectItem>
              </SelectContent>
            </Select>
          </FloatingField>

          <FloatingField
            v-slot="{ value, handleChange }"
            name="semesterId"
            label="Semester (Opsional)"
          >
            <Select
              :model-value="value || 'NONE'"
              :disabled="submitting"
              data-testid="bulk-spp-semester-select"
              @update:model-value="
                (val) => handleChange(val === 'NONE' ? '' : val)
              "
            >
              <FormControl>
                <SelectTrigger class="w-full">
                  <SelectValue />
                </SelectTrigger>
              </FormControl>
              <SelectContent>
                <SelectItem value="NONE">Semua Semester</SelectItem>
                <SelectItem
                  v-for="sem in filteredSemesters"
                  :key="sem.id"
                  :value="sem.id"
                >
                  {{ sem.typeName ?? `Semester ${sem.sequence}` }}
                </SelectItem>
              </SelectContent>
            </Select>
          </FloatingField>

          <div class="grid grid-cols-2 gap-3">
            <FloatingField
              v-slot="{ value, handleChange }"
              name="periodMonth"
              label="Bulan"
              required
            >
              <Select
                :model-value="value"
                :disabled="submitting"
                data-testid="bulk-spp-period-month-select"
                @update:model-value="handleChange"
              >
                <FormControl>
                  <SelectTrigger class="w-full">
                    <SelectValue />
                  </SelectTrigger>
                </FormControl>
                <SelectContent>
                  <SelectItem
                    v-for="(name, idx) in MONTH_NAMES"
                    :key="idx + 1"
                    :value="String(idx + 1)"
                  >
                    {{ name }}
                  </SelectItem>
                </SelectContent>
              </Select>
            </FloatingField>

            <FloatingField
              v-slot="{ value, handleChange }"
              name="periodYear"
              label="Tahun"
              required
              always-float
            >
              <FormControl>
                <FormattedNumberInput
                  :model-value="value"
                  numeric
                  :max-digits="4"
                  :disabled="submitting"
                  data-testid="bulk-spp-period-year-input"
                  @update:model-value="handleChange"
                />
              </FormControl>
            </FloatingField>
          </div>

          <FloatingField
            v-slot="{ value, handleChange }"
            name="issueDate"
            label="Tanggal Terbit"
            always-float
          >
            <FormControl>
              <DatePicker
                :model-value="value ?? ''"
                allow-future-dates
                :disabled="submitting"
                @update:model-value="handleChange"
              />
            </FormControl>
          </FloatingField>

          <FloatingField
            v-slot="{ value, handleChange }"
            name="dueDate"
            label="Jatuh Tempo (Opsional)"
            always-float
          >
            <FormControl>
              <DatePicker
                :model-value="value ?? ''"
                allow-future-dates
                :disabled="submitting"
                data-testid="bulk-spp-due-date-input"
                @update:model-value="handleChange"
              />
            </FormControl>
          </FloatingField>

          <div class="space-y-3 sm:col-span-2">
            <div
              role="group"
              aria-label="Target Santri"
              class="flex flex-wrap gap-2"
            >
              <Button
                type="button"
                :variant="values.targetMode === 'ALL' ? 'default' : 'outline'"
                :disabled="submitting"
                data-testid="bulk-target-all"
                @click="selectTargetMode('ALL')"
              >
                Semua Santri Aktif
              </Button>
              <Button
                type="button"
                :variant="values.targetMode === 'GRADE' ? 'default' : 'outline'"
                :disabled="submitting"
                data-testid="bulk-target-grade"
                @click="selectTargetMode('GRADE')"
              >
                Per Tingkat Kelas
              </Button>
              <Button
                type="button"
                :variant="
                  values.targetMode === 'CLASSROOM' ? 'default' : 'outline'
                "
                :disabled="submitting"
                data-testid="bulk-target-classroom"
                @click="selectTargetMode('CLASSROOM')"
              >
                Per Kelas
              </Button>
              <Button
                type="button"
                :variant="
                  values.targetMode === 'MANUAL' ? 'default' : 'outline'
                "
                :disabled="submitting"
                data-testid="bulk-target-manual"
                @click="selectTargetMode('MANUAL')"
              >
                Pilih Santri Manual
              </Button>
            </div>

            <FloatingField
              v-if="values.targetMode === 'GRADE'"
              v-slot="{ value, handleChange }"
              name="gradeId"
              label="Tingkat Kelas"
              required
            >
              <Select
                :model-value="value"
                :disabled="submitting"
                data-testid="bulk-spp-grade-select"
                @update:model-value="handleChange"
              >
                <FormControl>
                  <SelectTrigger class="w-full">
                    <SelectValue placeholder="Pilih tingkat kelas" />
                  </SelectTrigger>
                </FormControl>
                <SelectContent>
                  <SelectItem
                    v-for="grade in grades"
                    :key="grade.id"
                    :value="grade.id"
                  >
                    {{ grade.name ?? `Tingkat ${grade.level}` }}
                  </SelectItem>
                </SelectContent>
              </Select>
            </FloatingField>

            <FloatingField
              v-if="values.targetMode === 'CLASSROOM'"
              v-slot="{ value, handleChange }"
              name="classroomId"
              label="Kelas"
              required
            >
              <Select
                :model-value="value"
                :disabled="submitting"
                data-testid="bulk-spp-classroom-select"
                @update:model-value="handleChange"
              >
                <FormControl>
                  <SelectTrigger class="w-full">
                    <SelectValue placeholder="Pilih kelas" />
                  </SelectTrigger>
                </FormControl>
                <SelectContent>
                  <SelectItem
                    v-for="cls in filteredClassrooms"
                    :key="cls.id"
                    :value="cls.id"
                  >
                    {{ cls.name ?? cls.code }}
                  </SelectItem>
                </SelectContent>
              </Select>
            </FloatingField>

            <div
              v-if="values.targetMode === 'MANUAL'"
              class="space-y-2 rounded-md border p-3"
              data-testid="bulk-spp-manual-students"
            >
              <div class="flex flex-wrap items-center justify-between gap-2">
                <span class="font-medium text-foreground">
                  Santri Terpilih ({{ values.userIds?.length ?? 0 }})
                </span>
                <SearchInput
                  v-model="studentSearch"
                  class="sm:w-56"
                  label="Cari santri"
                />
              </div>

              <div class="max-h-44 space-y-1.5 overflow-y-auto">
                <label
                  v-for="stu in filteredStudents"
                  :key="stu.userId"
                  class="flex cursor-pointer items-center gap-2 rounded px-2 py-1 hover:bg-muted/50"
                >
                  <Checkbox
                    :model-value="(values.userIds ?? []).includes(stu.userId)"
                    :disabled="submitting"
                    @update:model-value="
                      (val) => toggleManualStudent(stu.userId, Boolean(val))
                    "
                  />
                  <span class="text-control">
                    {{ stu.fullName?.trim() || stu.nis }}
                    <span class="text-muted-foreground tabular-nums">
                      ({{ stu.nis }})
                    </span>
                  </span>
                </label>
              </div>

              <p
                v-if="errors.userIds"
                role="alert"
                class="text-control text-destructive"
              >
                {{ errors.userIds }}
              </p>
            </div>
          </div>

          <FloatingField
            v-slot="{ componentField }"
            name="note"
            label="Catatan (Opsional)"
            class="sm:col-span-2"
          >
            <FormControl>
              <Textarea
                v-bind="componentField"
                name="note"
                rows="2"
                :disabled="submitting"
              />
            </FormControl>
          </FloatingField>
        </DialogBody>

        <DialogFooter
          standard
          class="justify-between"
        >
          <Button
            type="button"
            variant="outline"
            :disabled="submitting"
            @click="emit('update:open', false)"
          >
            Batal
          </Button>
          <Button
            type="submit"
            :disabled="submitting"
          >
            {{ submitting ? 'Memproses...' : 'Generate Tagihan' }}
          </Button>
        </DialogFooter>
      </form>
    </DialogContent>
  </Dialog>
</template>
