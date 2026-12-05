<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { useQuery } from '@tanstack/vue-query'
import { useForm } from 'vee-validate'
import {
  AppCombobox,
  DatePicker,
  FileDropzone,
  FormattedNumberInput,
} from '@mts241alikhlash/ui'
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
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyTitle,
} from '@mts241alikhlash/ui/empty'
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
import { Skeleton } from '@mts241alikhlash/ui/skeleton'
import { Textarea } from '@mts241alikhlash/ui/textarea'
import { billsService } from '../../bills/services/billsService'
import { PAYER_KINDS, PAYMENT_METHOD_LABELS } from '../../shared/config'
import {
  formatAccountingDate,
  formatRupiah,
  todayIsoDate,
} from '../../shared/format'
import { validateProofFileSelection } from '../../shared/schemas/proofSchema'
import type {
  ApplicantRefItem,
  BillLineItem,
  CashAccountItem,
  CreatePaymentPayload,
  StudentBillItem,
  StudentRefItem,
} from '../../shared/types'
import {
  paymentFormSchema,
  validatePaymentAllocations,
} from '../schemas/paymentSchema'

const props = defineProps<{
  open: boolean
  canReadBills: boolean
  cashAccounts: CashAccountItem[]
  students: StudentRefItem[]
  applicants: ApplicantRefItem[]
  submitting?: boolean
  errorMessage?: string | null
}>()

const emit = defineEmits<{
  'update:open': [value: boolean]
  submit: [payload: { data: CreatePaymentPayload; proofFile: File | null }]
}>()

const defaultCashAccountId = computed(
  () =>
    props.cashAccounts.find((item) => item.isActive && item.isDefault)?.id ??
    props.cashAccounts.find((item) => item.isActive)?.id ??
    '',
)

const cashAccountOptions = computed(() =>
  props.cashAccounts
    .filter((item) => item.isActive)
    .map((item) => ({
      value: item.id,
      label: `${item.code} - ${item.name}`,
    })),
)

const { handleSubmit, resetForm, values, setFieldValue } = useForm({
  validationSchema: paymentFormSchema,
  initialValues: {
    payerKind: PAYER_KINDS.STUDENT,
    payerUserId: '',
    paymentDate: todayIsoDate(),
    cashAccountId: defaultCashAccountId.value,
    paymentMethod: 'CASH' as 'CASH' | 'TRANSFER',
    note: '',
  },
})

const allocations = ref<Record<string, number>>({})
const allocationSubmitted = ref(false)
const proofFile = ref<File | null>(null)
const proofError = ref<string | null>(null)

const payerOptions = computed(() => {
  if (values.payerKind === 'APPLICANT') {
    return props.applicants.map((applicant) => ({
      value: applicant.userId,
      label: `${applicant.fullName} (${applicant.registrationNumber})`,
    }))
  }
  return props.students.map((student) => ({
    value: student.userId,
    label: `${student.fullName?.trim() || student.nis} (${student.nis})`,
  }))
})

const selectedPayerUserId = computed(() => values.payerUserId || '')

const billsQuery = useQuery({
  queryKey: ['finance', 'bills', 'payable', selectedPayerUserId],
  queryFn: () =>
    billsService.list({
      payerUserId: selectedPayerUserId.value,
      limit: 100,
    }),
  enabled: computed(
    () =>
      props.open && props.canReadBills && Boolean(selectedPayerUserId.value),
  ),
})

const payableBills = computed<StudentBillItem[]>(() =>
  (billsQuery.data.value?.data ?? []).filter(
    (bill) =>
      (bill.status === 'OPEN' || bill.status === 'PARTIAL') &&
      bill.remainingAmount > 0 &&
      bill.items.some((item) => !item.isVoided && item.remainingAmount > 0),
  ),
)

const payableItemsById = computed(() => {
  const map = new Map<string, BillLineItem>()
  for (const bill of payableBills.value) {
    for (const item of bill.items) {
      if (!item.isVoided && item.remainingAmount > 0) {
        map.set(item.id, item)
      }
    }
  }
  return map
})

const allocationValidation = computed(() =>
  validatePaymentAllocations(allocations.value, payableItemsById.value),
)

watch(defaultCashAccountId, (nextDefault) => {
  if (props.open && !values.cashAccountId && nextDefault) {
    setFieldValue('cashAccountId', nextDefault, false)
  }
})

watch(
  () => props.open,
  (isOpen) => {
    if (!isOpen) return
    allocations.value = {}
    allocationSubmitted.value = false
    proofFile.value = null
    proofError.value = null
    resetForm({
      values: {
        payerKind: PAYER_KINDS.STUDENT,
        payerUserId: '',
        paymentDate: todayIsoDate(),
        cashAccountId: defaultCashAccountId.value,
        paymentMethod: 'CASH',
        note: '',
      },
    })
  },
  { immediate: true },
)

function handlePayerKindChange(nextKind: StudentBillItem['payerKind']) {
  if (values.payerKind === nextKind) return
  setFieldValue('payerKind', nextKind)
  setFieldValue('payerUserId', '', false)
  allocations.value = {}
  allocationSubmitted.value = false
}

function handlePayerChange(nextUserId: string | null | undefined) {
  setFieldValue('payerUserId', nextUserId ?? '')
  allocations.value = {}
  allocationSubmitted.value = false
}

function handlePaymentMethodChange(nextValue: AcceptableValue) {
  if (nextValue === 'CASH' || nextValue === 'TRANSFER') {
    setFieldValue('paymentMethod', nextValue)
  }
}

function setItemAllocation(
  itemId: string,
  rawValue: string | number | null | undefined,
) {
  const numeric = Number(rawValue) || 0
  allocations.value = {
    ...allocations.value,
    [itemId]: numeric > 0 ? numeric : 0,
  }
}

function fillBillRemaining(bill: StudentBillItem) {
  const next = { ...allocations.value }
  for (const item of bill.items) {
    if (!item.isVoided && item.remainingAmount > 0) {
      next[item.id] = item.remainingAmount
    }
  }
  allocations.value = next
}

function handleProofChange(event: Event) {
  const input = event.target as HTMLInputElement
  const selected = input.files?.[0]
  input.value = ''
  if (!selected) return
  const validationError = validateProofFileSelection(selected)
  if (validationError) {
    proofError.value = validationError
    proofFile.value = null
    return
  }
  proofError.value = null
  proofFile.value = selected
}

function clearProof() {
  proofFile.value = null
  proofError.value = null
}

const onSubmit = handleSubmit((form) => {
  allocationSubmitted.value = true
  if (proofError.value || !allocationValidation.value.valid) return

  emit('submit', {
    data: {
      payerUserId: form.payerUserId,
      paymentDate: form.paymentDate,
      cashAccountId: form.cashAccountId,
      paymentMethod: form.paymentMethod,
      allocations: allocationValidation.value.entries,
      note: form.note?.trim() || null,
    },
    proofFile: proofFile.value,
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
      data-testid="payment-form-dialog"
    >
      <DialogHeader standard>
        <DialogTitle>Catat Pembayaran Loket</DialogTitle>
        <DialogDescription>
          Pilih pembayar, alokasikan pembayaran ke satu atau beberapa item
          tagihan, dan unggah bukti opsional.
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
            class="flex flex-wrap gap-2 sm:col-span-2"
          >
            <Button
              type="button"
              :variant="
                values.payerKind === PAYER_KINDS.STUDENT ? 'default' : 'outline'
              "
              :disabled="submitting"
              data-testid="payment-payer-student"
              @click="handlePayerKindChange(PAYER_KINDS.STUDENT)"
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
              data-testid="payment-payer-applicant"
              @click="handlePayerKindChange(PAYER_KINDS.APPLICANT)"
            >
              Pendaftar PSB
            </Button>
          </div>

          <FloatingField
            v-slot="{ value }"
            name="payerUserId"
            :label="
              values.payerKind === PAYER_KINDS.APPLICANT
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
                data-testid="payment-payer-select"
                @update:model-value="handlePayerChange"
              />
            </FormControl>
          </FloatingField>

          <FloatingField
            v-slot="{ value, handleChange }"
            name="paymentDate"
            label="Tanggal Pembayaran"
            required
            always-float
          >
            <FormControl>
              <DatePicker
                :model-value="value"
                allow-future-dates
                :disabled="submitting"
                data-testid="payment-date-input"
                @update:model-value="handleChange"
              />
            </FormControl>
          </FloatingField>

          <FloatingField
            v-slot="{ value, handleChange }"
            name="cashAccountId"
            label="Akun Kas / Bank"
            required
            always-float
          >
            <FormControl>
              <AppCombobox
                :model-value="value"
                :options="cashAccountOptions"
                :disabled="submitting"
                placeholder="Pilih akun kas"
                data-testid="payment-cash-account-select"
                @update:model-value="handleChange"
              />
            </FormControl>
          </FloatingField>

          <FloatingField
            v-slot="{ value }"
            name="paymentMethod"
            label="Metode Pembayaran"
            required
          >
            <Select
              :model-value="value"
              :disabled="submitting"
              data-testid="payment-method-select"
              @update:model-value="handlePaymentMethodChange"
            >
              <FormControl>
                <SelectTrigger class="w-full">
                  <SelectValue />
                </SelectTrigger>
              </FormControl>
              <SelectContent>
                <SelectItem
                  v-for="(label, key) in PAYMENT_METHOD_LABELS"
                  :key="key"
                  :value="key"
                >
                  {{ label }}
                </SelectItem>
              </SelectContent>
            </Select>
          </FloatingField>

          <section
            class="space-y-3 sm:col-span-2"
            aria-label="Alokasi Tagihan"
          >
            <div class="flex flex-wrap items-center justify-between gap-2">
              <p class="font-medium text-foreground">
                Alokasi Tagihan Belum Lunas
              </p>
              <p
                class="text-md font-semibold text-foreground tabular-nums"
                data-testid="payment-total-allocated"
              >
                Total Dibayar:
                {{ formatRupiah(allocationValidation.totalAllocated) }}
              </p>
            </div>

            <Alert
              v-if="!canReadBills"
              variant="destructive"
              role="alert"
            >
              <AlertDescription>
                Izin finance-bills.read diperlukan untuk memuat tagihan
                pembayar.
              </AlertDescription>
            </Alert>

            <p
              v-else-if="!selectedPayerUserId"
              class="rounded-md border border-dashed px-3 py-4 text-center text-control text-muted-foreground"
            >
              Pilih santri atau pendaftar terlebih dahulu untuk menampilkan
              daftar tagihan.
            </p>

            <div
              v-else-if="billsQuery.isPending.value"
              class="space-y-2"
            >
              <Skeleton class="h-16 w-full" />
              <Skeleton class="h-16 w-full" />
            </div>

            <Alert
              v-else-if="billsQuery.isError.value"
              variant="destructive"
              role="alert"
            >
              <AlertDescription class="flex items-center justify-between gap-2">
                <span>Gagal memuat daftar tagihan pembayar.</span>
                <Button
                  type="button"
                  variant="outline"
                  size="xs"
                  @click="() => void billsQuery.refetch()"
                >
                  Muat Ulang
                </Button>
              </AlertDescription>
            </Alert>

            <Empty
              v-else-if="payableBills.length === 0"
              class="border"
            >
              <EmptyHeader>
                <EmptyTitle>Tidak ada tagihan belum lunas</EmptyTitle>
                <EmptyDescription>
                  Seluruh tagihan pembayar ini sudah lunas atau belum
                  diterbitkan.
                </EmptyDescription>
              </EmptyHeader>
            </Empty>

            <div
              v-else
              class="space-y-3"
            >
              <div
                v-for="bill in payableBills"
                :key="bill.id"
                class="space-y-2 rounded-md border p-3"
                :data-testid="`payable-bill-${bill.id}`"
              >
                <div class="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p class="font-medium text-foreground tabular-nums">
                      {{ bill.billNumber }}
                    </p>
                    <p class="text-control text-muted-foreground tabular-nums">
                      Terbit {{ formatAccountingDate(bill.issueDate) }} · Sisa
                      Tagihan {{ formatRupiah(bill.remainingAmount) }}
                    </p>
                  </div>
                  <Button
                    type="button"
                    variant="outline"
                    size="xs"
                    :disabled="submitting"
                    @click="fillBillRemaining(bill)"
                  >
                    Bayar Penuh Tagihan
                  </Button>
                </div>

                <div class="divide-y divide-border">
                  <div
                    v-for="item in bill.items.filter(
                      (candidate) =>
                        !candidate.isVoided && candidate.remainingAmount > 0,
                    )"
                    :key="item.id"
                    class="grid items-center gap-2 py-2 first:pt-1 last:pb-0 sm:grid-cols-[1fr_13rem]"
                  >
                    <div class="min-w-0">
                      <p class="font-medium text-foreground">
                        {{ item.description }}
                      </p>
                      <p
                        class="text-control text-muted-foreground tabular-nums"
                      >
                        Sisa item: {{ formatRupiah(item.remainingAmount) }}
                      </p>
                      <p
                        v-if="allocationValidation.itemErrors[item.id]"
                        role="alert"
                        class="text-control text-destructive"
                        :data-testid="`alloc-error-${item.id}`"
                      >
                        {{ allocationValidation.itemErrors[item.id] }}
                      </p>
                    </div>
                    <div>
                      <label
                        :for="`alloc-input-${item.id}`"
                        class="sr-only"
                      >
                        Alokasi {{ item.description }}
                      </label>
                      <FormattedNumberInput
                        :id="`alloc-input-${item.id}`"
                        :model-value="allocations[item.id] ?? 0"
                        prefix="Rp "
                        thousands
                        numeric
                        :disabled="submitting"
                        :data-testid="`alloc-input-${item.id}`"
                        @update:model-value="
                          (val) => setItemAllocation(item.id, val)
                        "
                      />
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <Alert
              v-if="allocationSubmitted && allocationValidation.summaryError"
              variant="destructive"
              role="alert"
              data-testid="payment-allocation-summary-error"
            >
              <AlertDescription>
                {{ allocationValidation.summaryError }}
              </AlertDescription>
            </Alert>
          </section>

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

          <div class="space-y-2 sm:col-span-2">
            <Label>Bukti Pembayaran (Opsional)</Label>
            <FileDropzone
              accept=".pdf,.jpg,.jpeg,.png"
              hint="Format PDF, JPG, atau PNG (maks. 5 MB)"
              :file-name="proofFile?.name ?? null"
              :clearable="Boolean(proofFile)"
              :invalid="Boolean(proofError)"
              :disabled="submitting"
              aria-label="Unggah bukti pembayaran"
              @change="handleProofChange"
              @clear="clearProof"
            />
            <p
              v-if="proofError"
              role="alert"
              class="text-control text-destructive"
            >
              {{ proofError }}
            </p>
          </div>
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
            data-testid="submit-payment-form"
          >
            {{ submitting ? 'Menyimpan...' : 'Simpan Pembayaran' }}
          </Button>
        </DialogFooter>
      </form>
    </DialogContent>
  </Dialog>
</template>
