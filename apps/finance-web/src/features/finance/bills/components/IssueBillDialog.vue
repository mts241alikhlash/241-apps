<script setup lang="ts">
import { computed, useId, watch } from 'vue'
import { useForm } from 'vee-validate'
import {
  AppCombobox,
  DatePicker,
  FormattedNumberInput,
} from '@mts241alikhlash/ui'
import { Alert, AlertDescription } from '@mts241alikhlash/ui/alert'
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
import { Label } from '@mts241alikhlash/ui/label'
import {
  type AcceptableValue,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@mts241alikhlash/ui/select'
import { Textarea } from '@mts241alikhlash/ui/textarea'
import { MONTH_NAMES, PAYER_KINDS } from '../../shared/config'
import { formatRupiah, todayIsoDate } from '../../shared/format'
import type {
  AcademicYearRefItem,
  ApplicantRefItem,
  FeePackageItem,
  FeeTypeItem,
  IssueBillPayload,
  SemesterRefItem,
  StudentBillItem,
  StudentRefItem,
} from '../../shared/types'
import { issueBillFormSchema } from '../schemas/billSchemas'

const props = defineProps<{
  open: boolean
  feeTypes: FeeTypeItem[]
  feePackages: FeePackageItem[]
  academicYears: AcademicYearRefItem[]
  semesters: SemesterRefItem[]
  students: StudentRefItem[]
  applicants: ApplicantRefItem[]
  submitting?: boolean
  errorMessage?: string | null
}>()

const emit = defineEmits<{
  'update:open': [value: boolean]
  submit: [payload: IssueBillPayload]
}>()

const openingBalanceId = useId()

const feeTypeById = computed(
  () => new Map(props.feeTypes.map((ft) => [ft.id, ft])),
)
const feePackageById = computed(
  () => new Map(props.feePackages.map((pkg) => [pkg.id, pkg])),
)

const activeFeeTypeOptions = computed(() =>
  props.feeTypes
    .filter((ft) => ft.isActive)
    .map((ft) => ({
      value: ft.id,
      label: `${ft.code} - ${ft.name} (${formatRupiah(ft.defaultAmount)})`,
    })),
)

const activeFeePackageOptions = computed(() =>
  props.feePackages
    .filter((pkg) => pkg.isActive)
    .map((pkg) => {
      const total = pkg.items.reduce((sum, item) => sum + item.amount, 0)
      return {
        value: pkg.id,
        label: `${pkg.code} - ${pkg.name} (${formatRupiah(total)})`,
      }
    }),
)

const { handleSubmit, resetForm, values, setFieldValue } = useForm({
  validationSchema: issueBillFormSchema,
  initialValues: {
    payerKind: PAYER_KINDS.STUDENT,
    payerUserId: '',
    mode: 'FEE_TYPE' as 'FEE_TYPE' | 'FEE_PACKAGE',
    feeTypeId: '',
    feePackageId: '',
    academicYearId: '',
    semesterId: '',
    periodMonth: 'NONE',
    periodYear: Number(todayIsoDate().slice(0, 4)),
    issueDate: todayIsoDate(),
    dueDate: '',
    isOpeningBalance: false,
    amount: 0,
    note: '',
  },
})

const payerOptions = computed(() => {
  if (values.payerKind === 'APPLICANT') {
    return props.applicants.map((app) => ({
      value: app.userId,
      label: `${app.fullName} (${app.registrationNumber})`,
    }))
  }
  return props.students.map((stu) => ({
    value: stu.userId,
    label: `${stu.fullName?.trim() || stu.nis} (${stu.nis})`,
  }))
})

const semesterOptions = computed(() => {
  if (!values.academicYearId) return props.semesters
  return props.semesters.filter(
    (sem) => sem.academicYearId === values.academicYearId,
  )
})

const selectedFeePackage = computed(() =>
  values.feePackageId ? feePackageById.value.get(values.feePackageId) : null,
)

const selectedPackageTotal = computed(
  () =>
    selectedFeePackage.value?.items.reduce(
      (sum, item) => sum + item.amount,
      0,
    ) ?? 0,
)

watch(
  () => props.open,
  (isOpen) => {
    if (!isOpen) return
    const today = todayIsoDate()
    const defaultYear = props.academicYears[0]?.id ?? ''
    resetForm({
      values: {
        payerKind: PAYER_KINDS.STUDENT,
        payerUserId: '',
        mode: 'FEE_TYPE',
        feeTypeId: '',
        feePackageId: '',
        academicYearId: defaultYear,
        semesterId: '',
        periodMonth: 'NONE',
        periodYear: Number(today.slice(0, 4)),
        issueDate: today,
        dueDate: '',
        isOpeningBalance: false,
        amount: 0,
        note: '',
      },
    })
  },
  { immediate: true },
)

function handleFeeTypeChange(nextValue: string | null | undefined) {
  const nextFeeTypeId = nextValue ?? ''
  setFieldValue('feeTypeId', nextFeeTypeId)
  if (!nextFeeTypeId) return
  const ft = feeTypeById.value.get(nextFeeTypeId)
  if (!ft) return
  setFieldValue('amount', ft.defaultAmount)
  if (ft.billingCycle === 'MONTHLY') {
    if (values.periodMonth === 'NONE') {
      const today = todayIsoDate()
      setFieldValue('periodMonth', String(Number(today.slice(5, 7))))
      setFieldValue('periodYear', Number(today.slice(0, 4)))
    }
  } else {
    setFieldValue('periodMonth', 'NONE')
  }
}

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
}

function selectPayerKind(kind: StudentBillItem['payerKind']) {
  if (values.payerKind === kind) return
  setFieldValue('payerKind', kind)
  setFieldValue('payerUserId', '')
}

function selectMode(mode: 'FEE_TYPE' | 'FEE_PACKAGE') {
  if (values.mode === mode) return
  setFieldValue('mode', mode)
  if (mode === 'FEE_TYPE') {
    setFieldValue('feePackageId', '')
  } else {
    setFieldValue('feeTypeId', '')
    setFieldValue('amount', 0)
    setFieldValue('periodMonth', 'NONE')
  }
}

const onSubmit = handleSubmit((form) => {
  const selectedFt = form.feeTypeId
    ? feeTypeById.value.get(form.feeTypeId)
    : undefined
  const supportsPeriod =
    form.mode === 'FEE_TYPE' && selectedFt?.billingCycle !== 'ONE_TIME'
  const hasPeriod = supportsPeriod && form.periodMonth !== 'NONE'
  const includeAmountOverride =
    form.mode === 'FEE_TYPE' &&
    Number(form.amount) !== selectedFt?.defaultAmount

  emit('submit', {
    payerKind: form.payerKind,
    payerUserId: form.payerUserId,
    ...(form.mode === 'FEE_TYPE'
      ? {
          feeTypeId: form.feeTypeId,
          ...(includeAmountOverride ? { amount: Number(form.amount) } : {}),
        }
      : { feePackageId: form.feePackageId }),
    academicYearId: form.academicYearId,
    semesterId: form.semesterId || null,
    periodYear: hasPeriod ? Number(form.periodYear) : null,
    periodMonth: hasPeriod ? Number(form.periodMonth) : null,
    issueDate: form.issueDate,
    dueDate: form.dueDate || null,
    isOpeningBalance: form.isOpeningBalance,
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
      data-testid="issue-bill-dialog"
    >
      <DialogHeader standard>
        <DialogTitle>Terbitkan Tagihan</DialogTitle>
        <DialogDescription>
          Terbitkan tagihan per jenis biaya, paket biaya PPDB, atau saldo awal
          piutang untuk santri atau pendaftar.
        </DialogDescription>
      </DialogHeader>

      <form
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

          <div
            role="group"
            aria-label="Jenis Pembayar"
            class="flex flex-wrap gap-2"
          >
            <Button
              type="button"
              :variant="
                values.payerKind === PAYER_KINDS.STUDENT ? 'default' : 'outline'
              "
              :disabled="submitting"
              data-testid="issue-payer-student"
              @click="selectPayerKind(PAYER_KINDS.STUDENT)"
            >
              Santri Aktif
            </Button>
            <Button
              type="button"
              :variant="
                values.payerKind === PAYER_KINDS.APPLICANT
                  ? 'default'
                  : 'outline'
              "
              :disabled="submitting"
              data-testid="issue-payer-applicant"
              @click="selectPayerKind(PAYER_KINDS.APPLICANT)"
            >
              Pendaftar PSB
            </Button>
          </div>

          <div
            role="group"
            aria-label="Sumber Item Tagihan"
            class="flex flex-wrap gap-2"
          >
            <Button
              type="button"
              :variant="values.mode === 'FEE_TYPE' ? 'default' : 'outline'"
              :disabled="submitting"
              data-testid="issue-mode-fee-type"
              @click="selectMode('FEE_TYPE')"
            >
              Jenis Biaya Tunggal
            </Button>
            <Button
              type="button"
              :variant="values.mode === 'FEE_PACKAGE' ? 'default' : 'outline'"
              :disabled="submitting"
              data-testid="issue-mode-fee-package"
              @click="selectMode('FEE_PACKAGE')"
            >
              Paket Biaya PPDB
            </Button>
          </div>

          <FloatingField
            v-slot="{ value, handleChange }"
            name="payerUserId"
            :label="
              values.payerKind === 'APPLICANT'
                ? 'Pendaftar PSB'
                : 'Santri Aktif'
            "
            required
            always-float
          >
            <FormControl>
              <AppCombobox
                :model-value="value"
                :options="payerOptions"
                :disabled="submitting"
                placeholder="Cari nama atau kode"
                data-testid="issue-payer-select"
                @update:model-value="handleChange"
              />
            </FormControl>
          </FloatingField>

          <FloatingField
            v-if="values.mode === 'FEE_TYPE'"
            v-slot="{ value }"
            name="feeTypeId"
            label="Jenis Biaya"
            required
            always-float
          >
            <FormControl>
              <AppCombobox
                :model-value="value"
                :options="activeFeeTypeOptions"
                :disabled="submitting"
                placeholder="Pilih jenis biaya"
                data-testid="issue-fee-type-select"
                @update:model-value="handleFeeTypeChange"
              />
            </FormControl>
          </FloatingField>

          <FloatingField
            v-else
            v-slot="{ value, handleChange }"
            name="feePackageId"
            label="Paket Biaya PPDB"
            required
            always-float
          >
            <FormControl>
              <AppCombobox
                :model-value="value"
                :options="activeFeePackageOptions"
                :disabled="submitting"
                placeholder="Pilih paket biaya PPDB"
                data-testid="issue-fee-package-select"
                @update:model-value="handleChange"
              />
            </FormControl>
          </FloatingField>

          <FloatingField
            v-if="values.mode === 'FEE_TYPE'"
            v-slot="{ value, handleChange }"
            name="amount"
            label="Nominal Tagihan"
            required
            always-float
          >
            <FormControl>
              <FormattedNumberInput
                :model-value="value"
                prefix="Rp "
                thousands
                numeric
                :disabled="submitting"
                data-testid="issue-amount-input"
                @update:model-value="handleChange"
              />
            </FormControl>
          </FloatingField>

          <div
            v-else-if="selectedFeePackage"
            class="rounded-md border bg-muted/30 px-3 py-2 text-control"
          >
            <p class="font-medium text-foreground">
              {{ selectedFeePackage.items.length }} komponen biaya · Total
              <span class="tabular-nums">{{
                formatRupiah(selectedPackageTotal)
              }}</span>
            </p>
            <p class="text-muted-foreground">
              Maksimal cicilan: {{ selectedFeePackage.maxInstallmentSemesters }}
              semester
            </p>
          </div>

          <FloatingField
            v-slot="{ value }"
            name="academicYearId"
            label="Tahun Ajaran"
            required
          >
            <Select
              :model-value="value"
              :disabled="submitting"
              data-testid="issue-academic-year-select"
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
              data-testid="issue-semester-select"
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
                <SelectItem value="NONE">Tanpa Semester</SelectItem>
                <SelectItem
                  v-for="sem in semesterOptions"
                  :key="sem.id"
                  :value="sem.id"
                >
                  {{ sem.typeName ?? `Semester ${sem.sequence}` }}
                </SelectItem>
              </SelectContent>
            </Select>
          </FloatingField>

          <FloatingField
            v-if="values.mode === 'FEE_TYPE'"
            v-slot="{ value, handleChange }"
            name="periodMonth"
            label="Bulan Periode (Opsional)"
          >
            <Select
              :model-value="value"
              :disabled="submitting"
              data-testid="issue-period-month-select"
              @update:model-value="handleChange"
            >
              <FormControl>
                <SelectTrigger class="w-full">
                  <SelectValue />
                </SelectTrigger>
              </FormControl>
              <SelectContent>
                <SelectItem value="NONE">Tanpa Periode Bulanan</SelectItem>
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
            v-if="values.mode === 'FEE_TYPE' && values.periodMonth !== 'NONE'"
            v-slot="{ value, handleChange }"
            name="periodYear"
            label="Tahun Periode"
            always-float
          >
            <FormControl>
              <FormattedNumberInput
                :model-value="value"
                numeric
                :max-digits="4"
                :disabled="submitting"
                data-testid="issue-period-year-input"
                @update:model-value="handleChange"
              />
            </FormControl>
          </FloatingField>

          <FloatingField
            v-slot="{ value, handleChange }"
            name="issueDate"
            label="Tanggal Terbit"
            required
            always-float
          >
            <FormControl>
              <DatePicker
                :model-value="value"
                allow-future-dates
                :disabled="submitting"
                data-testid="issue-date-input"
                @update:model-value="handleChange"
              />
            </FormControl>
          </FloatingField>

          <div class="space-y-1.5">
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
                  data-testid="issue-due-date-input"
                  @update:model-value="handleChange"
                />
              </FormControl>
            </FloatingField>
            <Button
              v-if="values.dueDate"
              type="button"
              variant="ghost"
              size="xs"
              :disabled="submitting"
              @click="setFieldValue('dueDate', '')"
            >
              Hapus Jatuh Tempo
            </Button>
          </div>

          <div class="space-y-2 sm:col-span-2">
            <div class="flex items-start gap-2 rounded-md border px-3 py-2">
              <Checkbox
                :id="openingBalanceId"
                :model-value="values.isOpeningBalance"
                :disabled="submitting"
                data-testid="issue-opening-balance-checkbox"
                @update:model-value="
                  (val) => setFieldValue('isOpeningBalance', Boolean(val))
                "
              />
              <div class="space-y-0.5">
                <Label :for="openingBalanceId">
                  Catat sebagai Saldo Awal Piutang (Tunggakan Periode Lalu)
                </Label>
                <p class="text-control text-muted-foreground">
                  Gunakan opsi ini hanya untuk migrasi tunggakan historis.
                </p>
              </div>
            </div>

            <Alert
              v-if="values.isOpeningBalance"
              data-testid="opening-balance-note"
            >
              <AlertDescription>
                Saldo awal piutang akan mengkredit Akun Aset Neto (3101 Tidak
                Terikat / 3201 Terikat), bukan akun Pendapatan, dan tidak
                menerapkan keringanan otomatis.
              </AlertDescription>
            </Alert>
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
            {{ submitting ? 'Menerbitkan...' : 'Terbitkan Tagihan' }}
          </Button>
        </DialogFooter>
      </form>
    </DialogContent>
  </Dialog>
</template>
