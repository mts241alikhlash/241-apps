<script setup lang="ts">
import { computed, ref, useId, watch } from 'vue'
import { useMutation, useQueryClient } from '@tanstack/vue-query'
import { toast } from 'vue-sonner'
import { DatePicker, FormattedNumberInput } from '@mts241alikhlash/ui'
import { Alert, AlertDescription } from '@mts241alikhlash/ui/alert'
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
import { Input } from '@mts241alikhlash/ui/input'
import { Label } from '@mts241alikhlash/ui/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@mts241alikhlash/ui/select'
import { billsService } from '../../bills/services/billsService'
import { MONTH_NAMES } from '../../shared/config'
import {
  extractFinanceError,
  formatRupiah,
  todayIsoDate,
} from '../../shared/format'
import type {
  AcademicYearRefItem,
  FeePackageItem,
  FeeTypeItem,
  IssueBillPayload,
  SemesterRefItem,
  StudentBillItem,
} from '../../shared/types'

const props = defineProps<{
  open: boolean
  payerKind: StudentBillItem['payerKind']
  payerUserId: string
  payerLabel: string
  feeTypes: FeeTypeItem[]
  feePackages: FeePackageItem[]
  academicYears: AcademicYearRefItem[]
  semesters: SemesterRefItem[]
}>()

const emit = defineEmits<{
  'update:open': [value: boolean]
  issued: [bill: StudentBillItem]
}>()

const queryClient = useQueryClient()

const mode = ref<'FEE_TYPE' | 'FEE_PACKAGE'>('FEE_TYPE')
const feeTypeId = ref('')
const feePackageId = ref('')
const academicYearId = ref('')
const semesterId = ref('NONE')
const periodMonth = ref(String(Number(todayIsoDate().slice(5, 7))))
const periodYear = ref(Number(todayIsoDate().slice(0, 4)))
const issueDate = ref(todayIsoDate())
const amount = ref(0)
const note = ref('')
const submitError = ref<string | null>(null)

const feeTypeSelectId = useId()
const packageSelectId = useId()
const yearSelectId = useId()
const semesterSelectId = useId()
const monthSelectId = useId()
const periodYearInputId = useId()
const amountInputId = useId()
const issueDateId = useId()
const noteInputId = useId()

const activeFeeTypes = computed(() =>
  props.feeTypes.filter((item) => item.isActive),
)
const activeFeePackages = computed(() =>
  props.feePackages.filter((item) => item.isActive),
)

const selectedFeeType = computed(
  () =>
    activeFeeTypes.value.find((item) => item.id === feeTypeId.value) ?? null,
)
const selectedFeePackage = computed(
  () =>
    activeFeePackages.value.find((item) => item.id === feePackageId.value) ??
    null,
)

const filteredSemesters = computed(() => {
  if (!academicYearId.value) return props.semesters
  return props.semesters.filter(
    (sem) => sem.academicYearId === academicYearId.value,
  )
})

function defaultAcademicYearId(): string {
  return (
    props.academicYears.find((year) => year.isActive)?.id ??
    props.academicYears[0]?.id ??
    ''
  )
}

watch(
  () => props.open,
  (isOpen) => {
    if (!isOpen) return
    const today = todayIsoDate()
    mode.value = 'FEE_TYPE'
    feeTypeId.value = ''
    feePackageId.value = ''
    academicYearId.value = defaultAcademicYearId()
    semesterId.value = 'NONE'
    periodMonth.value = String(Number(today.slice(5, 7)))
    periodYear.value = Number(today.slice(0, 4))
    issueDate.value = today
    amount.value = 0
    note.value = ''
    submitError.value = null
  },
)

watch(
  () => props.academicYears,
  () => {
    if (props.open && !academicYearId.value) {
      academicYearId.value = defaultAcademicYearId()
    }
  },
)

watch(feeTypeId, (nextId) => {
  const ft = activeFeeTypes.value.find((item) => item.id === nextId)
  if (!ft) return
  amount.value = ft.defaultAmount
  if (ft.billingCycle === 'SEMESTER') {
    const activeSem = filteredSemesters.value.find((sem) => sem.isActive)
    semesterId.value = activeSem?.id ?? 'NONE'
  } else {
    semesterId.value = 'NONE'
  }
})

watch(academicYearId, (nextYearId) => {
  if (
    semesterId.value !== 'NONE' &&
    !props.semesters.some(
      (sem) => sem.id === semesterId.value && sem.academicYearId === nextYearId,
    )
  ) {
    semesterId.value = 'NONE'
  }
})

const issueMutation = useMutation({
  mutationFn: (payload: IssueBillPayload) => billsService.issue(payload),
  onSuccess: async (bill) => {
    toast.success(`Tagihan ${bill.billNumber} berhasil diterbitkan.`)
    await queryClient.invalidateQueries({ queryKey: ['finance', 'bills'] })
    emit('issued', bill)
    emit('update:open', false)
  },
  onError: (error: unknown) => {
    submitError.value = extractFinanceError(
      error,
      'Gagal menerbitkan tagihan cepat.',
    )
  },
})

async function handleSubmit() {
  submitError.value = null
  if (!academicYearId.value) {
    submitError.value = 'Tahun ajaran wajib dipilih.'
    return
  }

  if (mode.value === 'FEE_TYPE') {
    if (!selectedFeeType.value) {
      submitError.value = 'Jenis biaya wajib dipilih.'
      return
    }
    if (amount.value <= 0) {
      submitError.value = 'Nominal tagihan harus lebih besar dari 0.'
      return
    }
    const isMonthly = selectedFeeType.value.billingCycle === 'MONTHLY'
    const isSemester = selectedFeeType.value.billingCycle === 'SEMESTER'
    const parsedYear = Number(periodYear.value)
    if (
      isMonthly &&
      (!Number.isInteger(parsedYear) || parsedYear < 2000 || parsedYear > 2100)
    ) {
      submitError.value =
        'Tahun periode tagihan bulanan harus antara 2000 dan 2100.'
      return
    }
    const includeAmountOverride =
      amount.value !== selectedFeeType.value.defaultAmount

    await issueMutation.mutateAsync({
      payerKind: props.payerKind,
      payerUserId: props.payerUserId,
      feeTypeId: selectedFeeType.value.id,
      ...(includeAmountOverride ? { amount: amount.value } : {}),
      academicYearId: academicYearId.value,
      semesterId:
        isSemester && semesterId.value !== 'NONE' ? semesterId.value : null,
      periodYear: isMonthly ? parsedYear : null,
      periodMonth: isMonthly ? Number(periodMonth.value) : null,
      issueDate: issueDate.value || todayIsoDate(),
      dueDate: null,
      isOpeningBalance: false,
      note: note.value.trim() || null,
    })
    return
  }

  if (!selectedFeePackage.value) {
    submitError.value = 'Paket biaya wajib dipilih.'
    return
  }

  await issueMutation.mutateAsync({
    payerKind: props.payerKind,
    payerUserId: props.payerUserId,
    feePackageId: selectedFeePackage.value.id,
    academicYearId: academicYearId.value,
    semesterId: null,
    periodYear: null,
    periodMonth: null,
    issueDate: issueDate.value || todayIsoDate(),
    dueDate: null,
    isOpeningBalance: false,
    note: note.value.trim() || null,
  })
}
</script>

<template>
  <Dialog
    :open="open"
    @update:open="emit('update:open', $event)"
  >
    <DialogContent
      size="md"
      data-testid="quick-issue-bill-dialog"
      @open-auto-focus.prevent
    >
      <DialogHeader standard>
        <DialogTitle>Terbitkan Tagihan Cepat</DialogTitle>
        <DialogDescription>
          Terbitkan tagihan baru untuk {{ payerLabel || 'pembayar terpilih' }}
          agar langsung muncul di daftar pembayaran loket.
        </DialogDescription>
      </DialogHeader>

      <DialogBody class="space-y-4">
        <Alert
          v-if="submitError"
          variant="destructive"
          role="alert"
        >
          <AlertDescription>{{ submitError }}</AlertDescription>
        </Alert>

        <div class="flex gap-2">
          <Button
            type="button"
            size="sm"
            :variant="mode === 'FEE_TYPE' ? 'default' : 'outline'"
            :disabled="issueMutation.isPending.value"
            @click="mode = 'FEE_TYPE'"
          >
            Jenis Biaya Satuan
          </Button>
          <Button
            type="button"
            size="sm"
            :variant="mode === 'FEE_PACKAGE' ? 'default' : 'outline'"
            :disabled="issueMutation.isPending.value"
            @click="mode = 'FEE_PACKAGE'"
          >
            Paket Biaya
          </Button>
        </div>

        <div class="grid gap-3 sm:grid-cols-2">
          <div class="space-y-1.5">
            <Label :for="yearSelectId">Tahun Ajaran</Label>
            <Select
              v-model="academicYearId"
              :disabled="issueMutation.isPending.value"
              data-testid="quick-issue-year-select"
            >
              <SelectTrigger
                :id="yearSelectId"
                class="w-full"
              >
                <SelectValue placeholder="Pilih tahun ajaran" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem
                  v-for="year in academicYears"
                  :key="year.id"
                  :value="year.id"
                >
                  {{ year.name }}{{ year.isActive ? ' (Aktif)' : '' }}
                </SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div class="space-y-1.5">
            <Label :for="issueDateId">Tanggal Terbit</Label>
            <DatePicker
              :id="issueDateId"
              v-model="issueDate"
              allow-future-dates
              :disabled="issueMutation.isPending.value"
            />
          </div>
        </div>

        <template v-if="mode === 'FEE_TYPE'">
          <div class="space-y-1.5">
            <Label :for="feeTypeSelectId">Jenis Biaya / Kegiatan</Label>
            <Select
              v-model="feeTypeId"
              :disabled="issueMutation.isPending.value"
              data-testid="quick-issue-fee-type-select"
            >
              <SelectTrigger
                :id="feeTypeSelectId"
                class="w-full"
              >
                <SelectValue placeholder="Pilih jenis biaya" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem
                  v-for="ft in activeFeeTypes"
                  :key="ft.id"
                  :value="ft.id"
                >
                  {{ ft.code }} - {{ ft.name }} ({{
                    formatRupiah(ft.defaultAmount)
                  }})
                </SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div
            v-if="selectedFeeType?.billingCycle === 'MONTHLY'"
            class="grid gap-3 sm:grid-cols-2"
          >
            <div class="space-y-1.5">
              <Label :for="monthSelectId">Bulan</Label>
              <Select
                v-model="periodMonth"
                :disabled="issueMutation.isPending.value"
              >
                <SelectTrigger
                  :id="monthSelectId"
                  class="w-full"
                >
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem
                    v-for="(label, idx) in MONTH_NAMES"
                    :key="label"
                    :value="String(idx + 1)"
                  >
                    {{ label }}
                  </SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div class="space-y-1.5">
              <Label :for="periodYearInputId">Tahun</Label>
              <Input
                :id="periodYearInputId"
                v-model.number="periodYear"
                type="number"
                min="2000"
                max="2100"
                :disabled="issueMutation.isPending.value"
              />
            </div>
          </div>

          <div
            v-if="selectedFeeType?.billingCycle === 'SEMESTER'"
            class="space-y-1.5"
          >
            <Label :for="semesterSelectId">Semester (Opsional)</Label>
            <Select
              v-model="semesterId"
              :disabled="issueMutation.isPending.value"
            >
              <SelectTrigger
                :id="semesterSelectId"
                class="w-full"
              >
                <SelectValue placeholder="Pilih semester" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="NONE">Tanpa semester spesifik</SelectItem>
                <SelectItem
                  v-for="sem in filteredSemesters"
                  :key="sem.id"
                  :value="sem.id"
                >
                  {{ sem.typeName || `Semester ${sem.sequence}` }}
                  {{ sem.isActive ? ' (Aktif)' : '' }}
                </SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div class="space-y-1.5">
            <Label :for="amountInputId">Nominal Tagihan</Label>
            <FormattedNumberInput
              :id="amountInputId"
              v-model="amount"
              prefix="Rp "
              thousands
              numeric
              :disabled="issueMutation.isPending.value"
              data-testid="quick-issue-amount-input"
            />
          </div>
        </template>

        <template v-else>
          <div class="space-y-1.5">
            <Label :for="packageSelectId">Paket Biaya</Label>
            <Select
              v-model="feePackageId"
              :disabled="issueMutation.isPending.value"
              data-testid="quick-issue-package-select"
            >
              <SelectTrigger
                :id="packageSelectId"
                class="w-full"
              >
                <SelectValue placeholder="Pilih paket biaya" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem
                  v-for="pkg in activeFeePackages"
                  :key="pkg.id"
                  :value="pkg.id"
                >
                  {{ pkg.code }} - {{ pkg.name }} ({{
                    formatRupiah(
                      pkg.items.reduce((sum, item) => sum + item.amount, 0),
                    )
                  }})
                </SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div
            v-if="selectedFeePackage"
            class="rounded-md border bg-muted/20 p-3 text-control"
          >
            <p class="font-medium text-foreground">
              Komponen Paket ({{ selectedFeePackage.items.length }} item)
            </p>
            <ul class="mt-1.5 space-y-1 text-muted-foreground">
              <li
                v-for="item in selectedFeePackage.items"
                :key="item.id"
                class="flex justify-between gap-2 tabular-nums"
              >
                <span>
                  {{
                    feeTypes.find((ft) => ft.id === item.feeTypeId)?.name ??
                    item.feeTypeId
                  }}
                </span>
                <span class="font-medium text-foreground">
                  {{ formatRupiah(item.amount) }}
                </span>
              </li>
            </ul>
          </div>
        </template>

        <div class="space-y-1.5">
          <Label :for="noteInputId">Catatan (Opsional)</Label>
          <Input
            :id="noteInputId"
            v-model="note"
            placeholder="Keterangan singkat tagihan"
            :disabled="issueMutation.isPending.value"
          />
        </div>
      </DialogBody>

      <DialogFooter standard>
        <Button
          type="button"
          variant="outline"
          :disabled="issueMutation.isPending.value"
          @click="emit('update:open', false)"
        >
          Batal
        </Button>
        <Button
          type="button"
          :disabled="issueMutation.isPending.value"
          data-testid="quick-issue-submit-button"
          @click="handleSubmit"
        >
          {{
            issueMutation.isPending.value
              ? 'Menerbitkan...'
              : 'Terbitkan Tagihan'
          }}
        </Button>
      </DialogFooter>
    </DialogContent>
  </Dialog>
</template>
