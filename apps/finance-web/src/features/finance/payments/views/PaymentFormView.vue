<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useMutation, useQuery, useQueryClient } from '@tanstack/vue-query'
import { Plus, Printer } from '@lucide/vue'
import { useAuthSession } from '@mts241alikhlash/platform/auth'
import { useForm } from 'vee-validate'
import { toast } from 'vue-sonner'
import {
  AppCombobox,
  BackButton,
  DatePicker,
  FileDropzone,
  FormattedNumberInput,
} from '@mts241alikhlash/ui'
import { Alert, AlertDescription } from '@mts241alikhlash/ui/alert'
import { Badge } from '@mts241alikhlash/ui/badge'
import { Button } from '@mts241alikhlash/ui/button'
import {
  Card,
  CardContent,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@mts241alikhlash/ui/card'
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
import { feeConfigsService } from '../../fee-configs/services/feeConfigsService'
import { accountsService } from '../../settings/services/accountsService'
import ReceiptPrintDialog from '../../shared/components/ReceiptPrintDialog.vue'
import {
  PAYER_KINDS,
  PAYMENT_METHOD_LABELS,
  PAYMENT_STATUS_LABELS,
} from '../../shared/config'
import {
  extractFinanceError,
  formatAccountingDate,
  formatRupiah,
  todayIsoDate,
} from '../../shared/format'
import { invalidateFinanceLedgerQueries } from '../../shared/invalidate'
import { validateProofFileSelection } from '../../shared/schemas/proofSchema'
import { referencesService } from '../../shared/services/referencesService'
import type {
  BillLineItem,
  CreatePaymentPayload,
  FeeTypeItem,
  StudentBillItem,
  StudentPaymentItem,
} from '../../shared/types'
import QuickIssueBillDialog from '../components/QuickIssueBillDialog.vue'
import {
  paymentFormSchema,
  validatePaymentAllocations,
} from '../schemas/paymentSchema'
import { paymentsService } from '../services/paymentsService'
import {
  ACTIVITY_GROUP_LABELS,
  ACTIVITY_GROUP_ORDER,
  type ActivityGroupKey,
  classifyActivityGroup,
} from '../utils/activityGroup'

const route = useRoute()
const router = useRouter()
const queryClient = useQueryClient()
const { hasPermission } = useAuthSession()

const canReadBills = computed(() => hasPermission('finance-bills.read'))
const canCreateBills = computed(() => hasPermission('finance-bills.create'))
const canReadFeeConfigs = computed(() =>
  hasPermission('finance-fee-configs.read'),
)
const canReadPayments = computed(() => hasPermission('finance-payments.read'))
const canReadReferences = computed(() => hasPermission('finance-reports.read'))
const canQuickIssueBill = computed(
  () =>
    canCreateBills.value && canReadReferences.value && canReadFeeConfigs.value,
)

const cashAccountsQuery = useQuery({
  queryKey: ['finance', 'cash-accounts'],
  queryFn: () => accountsService.listCashAccounts(),
})

const feeTypesQuery = useQuery({
  queryKey: ['finance', 'fee-types'],
  queryFn: () => feeConfigsService.listFeeTypes(),
  enabled: canReadFeeConfigs,
})

const feePackagesQuery = useQuery({
  queryKey: ['finance', 'fee-packages'],
  queryFn: () => feeConfigsService.listFeePackages(),
  enabled: computed(() => canReadFeeConfigs.value && canCreateBills.value),
})

const academicYearsQuery = useQuery({
  queryKey: ['finance', 'references', 'academic-years'],
  queryFn: () => referencesService.listAcademicYears(),
  enabled: computed(() => canReadReferences.value && canCreateBills.value),
})

const semestersQuery = useQuery({
  queryKey: ['finance', 'references', 'semesters'],
  queryFn: () => referencesService.listSemesters(),
  enabled: computed(() => canReadReferences.value && canCreateBills.value),
})

const studentsQuery = useQuery({
  queryKey: ['finance', 'references', 'students', 'all'],
  queryFn: () => referencesService.searchStudents({ limit: 1000 }),
  enabled: canReadReferences,
})

const applicantsQuery = useQuery({
  queryKey: ['finance', 'references', 'applicants', 'all'],
  queryFn: () => referencesService.searchApplicants({ limit: 1000 }),
  enabled: canReadReferences,
})

const cashAccounts = computed(() => cashAccountsQuery.data.value ?? [])
const feeTypes = computed(() => feeTypesQuery.data.value ?? [])
const feePackages = computed(() => feePackagesQuery.data.value ?? [])
const academicYears = computed(() => academicYearsQuery.data.value ?? [])
const semesters = computed(() => semestersQuery.data.value ?? [])
const students = computed(() => studentsQuery.data.value ?? [])
const applicants = computed(() => applicantsQuery.data.value ?? [])

const feeTypesById = computed(
  () => new Map<string, FeeTypeItem>(feeTypes.value.map((ft) => [ft.id, ft])),
)

const defaultCashAccountId = computed(
  () =>
    cashAccounts.value.find((item) => item.isActive && item.isDefault)?.id ??
    cashAccounts.value.find((item) => item.isActive)?.id ??
    '',
)

const cashAccountOptions = computed(() =>
  cashAccounts.value
    .filter((item) => item.isActive)
    .map((item) => ({
      value: item.id,
      label: `${item.code} - ${item.name}`,
    })),
)

const initialPayerKind =
  route.query.payerKind === PAYER_KINDS.APPLICANT
    ? PAYER_KINDS.APPLICANT
    : PAYER_KINDS.STUDENT
const initialPayerUserId =
  typeof route.query.payerUserId === 'string' ? route.query.payerUserId : ''

const { handleSubmit, values, setFieldValue } = useForm({
  validationSchema: paymentFormSchema,
  initialValues: {
    payerKind: initialPayerKind,
    payerUserId: initialPayerUserId,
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
const formError = ref<string | null>(null)
const receiptPaymentId = ref<string | null>(null)
const receiptOpen = ref(false)
const selectedActivityGroup = ref<'ALL' | ActivityGroupKey>('ALL')
const quickIssueOpen = ref(false)

watch(defaultCashAccountId, (nextDefault) => {
  if (!values.cashAccountId && nextDefault) {
    setFieldValue('cashAccountId', nextDefault, false)
  }
})

const payerOptions = computed(() => {
  if (values.payerKind === PAYER_KINDS.APPLICANT) {
    return applicants.value.map((applicant) => ({
      value: applicant.userId,
      label: `${applicant.fullName} (${applicant.registrationNumber})`,
    }))
  }
  return students.value.map((student) => ({
    value: student.userId,
    label: `${student.fullName?.trim() || student.nis} (${student.nis})`,
  }))
})

const selectedPayerUserId = computed(() => values.payerUserId || '')
const selectedPayerLabel = computed(
  () =>
    payerOptions.value.find((opt) => opt.value === selectedPayerUserId.value)
      ?.label ?? '',
)

const billsQuery = useQuery({
  queryKey: ['finance', 'bills', 'payable', selectedPayerUserId],
  queryFn: () =>
    billsService.list({
      payerUserId: selectedPayerUserId.value,
      limit: 100,
    }),
  enabled: computed(
    () => canReadBills.value && Boolean(selectedPayerUserId.value),
  ),
})

const payerPaymentsQuery = useQuery({
  queryKey: ['finance', 'payments', 'by-payer', selectedPayerUserId],
  queryFn: () =>
    paymentsService.list({
      payerUserId: selectedPayerUserId.value,
      limit: 10,
      sortBy: 'paymentDate',
      sortOrder: 'desc',
    }),
  enabled: computed(
    () => canReadPayments.value && Boolean(selectedPayerUserId.value),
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

const payerPayments = computed<StudentPaymentItem[]>(
  () => payerPaymentsQuery.data.value?.data ?? [],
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

interface GroupedPayableEntry {
  bill: StudentBillItem
  item: BillLineItem
}

interface PayableActivityGroup {
  key: ActivityGroupKey
  label: string
  entries: GroupedPayableEntry[]
  totalRemaining: number
}

const payableActivityGroups = computed<PayableActivityGroup[]>(() => {
  const buckets = new Map<ActivityGroupKey, GroupedPayableEntry[]>()
  for (const bill of payableBills.value) {
    for (const item of bill.items) {
      if (item.isVoided || item.remainingAmount <= 0) continue
      const groupKey = classifyActivityGroup(item, feeTypesById.value)
      const list = buckets.get(groupKey)
      if (list) {
        list.push({ bill, item })
      } else {
        buckets.set(groupKey, [{ bill, item }])
      }
    }
  }
  const result: PayableActivityGroup[] = []
  for (const key of ACTIVITY_GROUP_ORDER) {
    const entries = buckets.get(key)
    if (!entries || entries.length === 0) continue
    result.push({
      key,
      label: ACTIVITY_GROUP_LABELS[key],
      entries,
      totalRemaining: entries.reduce(
        (sum, entry) => sum + entry.item.remainingAmount,
        0,
      ),
    })
  }
  return result
})

const visibleActivityGroups = computed(() => {
  if (selectedActivityGroup.value === 'ALL') {
    return payableActivityGroups.value
  }
  return payableActivityGroups.value.filter(
    (group) => group.key === selectedActivityGroup.value,
  )
})

watch(payableActivityGroups, (groups) => {
  if (
    selectedActivityGroup.value !== 'ALL' &&
    !groups.some((group) => group.key === selectedActivityGroup.value)
  ) {
    selectedActivityGroup.value = 'ALL'
  }
})

const allocationValidation = computed(() =>
  validatePaymentAllocations(allocations.value, payableItemsById.value),
)

async function invalidateAll() {
  await invalidateFinanceLedgerQueries(queryClient, [
    ['finance', 'payments'],
    ['finance', 'bills'],
  ])
}

const createMutation = useMutation({
  mutationFn: async ({
    payload,
    file,
  }: {
    payload: CreatePaymentPayload
    file?: File | null
  }): Promise<{ payment: StudentPaymentItem; proofFailed: boolean }> => {
    const created = await paymentsService.create(payload)
    if (!file) {
      return { payment: created, proofFailed: false }
    }
    try {
      return {
        payment: await paymentsService.uploadProof(created.id, file),
        proofFailed: false,
      }
    } catch (uploadError: unknown) {
      await invalidateAll()
      const detail = extractFinanceError(
        uploadError,
        'Silakan unggah ulang dari daftar pembayaran.',
      )
      toast.error(
        `Pembayaran ${created.receiptNumber} tercatat, namun bukti gagal diunggah: ${detail}`,
      )
      return { payment: created, proofFailed: true }
    }
  },
  onSuccess: async ({ payment, proofFailed }) => {
    if (!proofFailed) {
      toast.success(`Kuitansi ${payment.receiptNumber} berhasil dicatat.`)
    }
    await invalidateAll()
  },
  onError: (error: unknown) => {
    toast.error(extractFinanceError(error, 'Gagal mencatat pembayaran loket.'))
  },
})

const isSubmitting = computed(() => createMutation.isPending.value)

function goBack() {
  void router.push({ name: 'finance-payments' })
}

function handlePayerKindChange(nextValue: AcceptableValue) {
  const nextKind =
    nextValue === PAYER_KINDS.APPLICANT
      ? PAYER_KINDS.APPLICANT
      : PAYER_KINDS.STUDENT
  if (values.payerKind === nextKind) return
  setFieldValue('payerKind', nextKind, false)
  setFieldValue('payerUserId', '', false)
  allocations.value = {}
  allocationSubmitted.value = false
  selectedActivityGroup.value = 'ALL'
}

function handlePayerChange(nextUserId: string | null | undefined) {
  setFieldValue('payerUserId', nextUserId ?? '')
  allocations.value = {}
  allocationSubmitted.value = false
  selectedActivityGroup.value = 'ALL'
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

function fillGroupRemaining(group: PayableActivityGroup) {
  const next = { ...allocations.value }
  for (const entry of group.entries) {
    next[entry.item.id] = entry.item.remainingAmount
  }
  allocations.value = next
}

function fillAllRemaining() {
  const next = { ...allocations.value }
  for (const bill of payableBills.value) {
    for (const item of bill.items) {
      if (!item.isVoided && item.remainingAmount > 0) {
        next[item.id] = item.remainingAmount
      }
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

function openReceipt(paymentId: string) {
  receiptPaymentId.value = paymentId
  receiptOpen.value = true
}

const onSubmit = handleSubmit(async (form) => {
  allocationSubmitted.value = true
  if (proofError.value || !allocationValidation.value.valid) return

  formError.value = null
  try {
    const result = await createMutation.mutateAsync({
      payload: {
        payerUserId: form.payerUserId,
        paymentDate: form.paymentDate,
        cashAccountId: form.cashAccountId,
        paymentMethod: form.paymentMethod,
        allocations: allocationValidation.value.entries,
        note: form.note?.trim() || null,
      },
      file: proofFile.value,
    })
    allocations.value = {}
    allocationSubmitted.value = false
    proofFile.value = null
    proofError.value = null
    setFieldValue('note', '', false)
    openReceipt(result.payment.id)
  } catch (error: unknown) {
    formError.value = extractFinanceError(
      error,
      'Gagal mencatat pembayaran loket.',
    )
  }
})
</script>

<template>
  <div class="flex min-h-0 flex-1 flex-col">
    <Card
      gap="none"
      class="flex min-h-0 flex-1 flex-col overflow-hidden"
    >
      <CardHeader standard>
        <div class="flex min-w-0 items-center gap-2">
          <BackButton
            label="Kembali ke pembayaran loket"
            @click="goBack"
          />
          <CardTitle size="lg">Catat Pembayaran Loket</CardTitle>
        </div>
      </CardHeader>

      <CardContent
        class="flex min-h-0 flex-1 flex-col space-y-4 overflow-auto p-4"
      >
        <form
          id="payment-form"
          class="w-full max-w-4xl space-y-4"
          data-testid="payment-form-page"
          @submit.prevent="onSubmit"
        >
          <Alert
            v-if="formError"
            variant="destructive"
            role="alert"
          >
            <AlertDescription>{{ formError }}</AlertDescription>
          </Alert>

          <div class="grid gap-4 sm:grid-cols-2">
            <FloatingField
              v-slot="{ value }"
              name="payerKind"
              label="Jenis Pembayar"
              required
            >
              <Select
                :model-value="value"
                :disabled="isSubmitting"
                data-testid="payment-payer-kind-select"
                @update:model-value="handlePayerKindChange"
              >
                <FormControl>
                  <SelectTrigger class="w-full">
                    <SelectValue />
                  </SelectTrigger>
                </FormControl>
                <SelectContent>
                  <SelectItem :value="PAYER_KINDS.STUDENT">
                    Santri Aktif
                  </SelectItem>
                  <SelectItem :value="PAYER_KINDS.APPLICANT">
                    Pendaftar PSB
                  </SelectItem>
                </SelectContent>
              </Select>
            </FloatingField>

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
                  :disabled="isSubmitting"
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
                  :disabled="isSubmitting"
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
                  :disabled="isSubmitting"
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
                :disabled="isSubmitting"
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
          </div>

          <Card gap="none">
            <CardHeader standard>
              <CardTitle size="md">Tagihan Belum Lunas</CardTitle>
              <div class="flex flex-wrap items-center gap-2">
                <span
                  class="text-control font-semibold text-foreground tabular-nums"
                  data-testid="payment-total-allocated"
                >
                  Total: {{ formatRupiah(allocationValidation.totalAllocated) }}
                </span>
                <Button
                  v-if="selectedPayerUserId && canQuickIssueBill"
                  type="button"
                  variant="outline"
                  size="sm"
                  :disabled="isSubmitting"
                  data-testid="quick-issue-bill-button"
                  @click="quickIssueOpen = true"
                >
                  <Plus aria-hidden="true" />
                  Tagihan Cepat
                </Button>
                <Button
                  v-if="payableBills.length > 0"
                  type="button"
                  variant="outline"
                  size="sm"
                  :disabled="isSubmitting"
                  @click="fillAllRemaining"
                >
                  Bayar Semua
                </Button>
              </div>
            </CardHeader>

            <CardContent
              variant="standard"
              class="space-y-3"
            >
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
                class="rounded-md border border-dashed px-3 py-6 text-center text-control text-muted-foreground"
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
                <AlertDescription
                  class="flex items-center justify-between gap-2"
                >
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
                  class="flex flex-wrap items-center gap-2"
                  role="group"
                  aria-label="Filter kelompok kegiatan"
                >
                  <Button
                    type="button"
                    size="xs"
                    :variant="
                      selectedActivityGroup === 'ALL' ? 'default' : 'outline'
                    "
                    data-testid="activity-chip-ALL"
                    @click="selectedActivityGroup = 'ALL'"
                  >
                    Semua ({{ payableItemsById.size }})
                  </Button>
                  <Button
                    v-for="group in payableActivityGroups"
                    :key="group.key"
                    type="button"
                    size="xs"
                    :variant="
                      selectedActivityGroup === group.key
                        ? 'default'
                        : 'outline'
                    "
                    :data-testid="`activity-chip-${group.key}`"
                    @click="selectedActivityGroup = group.key"
                  >
                    {{ group.label }} ({{ group.entries.length }})
                  </Button>
                </div>

                <div
                  v-for="group in visibleActivityGroups"
                  :key="group.key"
                  class="space-y-2 rounded-md border p-3"
                  :data-testid="`activity-group-${group.key}`"
                >
                  <div
                    class="flex flex-wrap items-center justify-between gap-2"
                  >
                    <div>
                      <p class="font-medium text-foreground">
                        {{ group.label }}
                      </p>
                      <p
                        class="text-control text-muted-foreground tabular-nums"
                      >
                        {{ group.entries.length }} item · Sisa
                        {{ formatRupiah(group.totalRemaining) }}
                      </p>
                    </div>
                    <Button
                      type="button"
                      variant="outline"
                      size="xs"
                      :disabled="isSubmitting"
                      :data-testid="`fill-group-${group.key}`"
                      @click="fillGroupRemaining(group)"
                    >
                      Bayar Penuh
                    </Button>
                  </div>

                  <div class="divide-y divide-border">
                    <div
                      v-for="entry in group.entries"
                      :key="entry.item.id"
                      class="grid items-center gap-2 py-2 first:pt-1 last:pb-0 sm:grid-cols-[1fr_13rem]"
                    >
                      <div class="min-w-0">
                        <div class="flex flex-wrap items-center gap-1.5">
                          <p class="font-medium text-foreground">
                            {{ entry.item.description }}
                          </p>
                          <Badge
                            variant="outline"
                            class="text-xs tabular-nums"
                          >
                            {{ entry.bill.billNumber }}
                          </Badge>
                        </div>
                        <p
                          class="text-control text-muted-foreground tabular-nums"
                        >
                          Terbit
                          {{ formatAccountingDate(entry.bill.issueDate) }} ·
                          Sisa: {{ formatRupiah(entry.item.remainingAmount) }}
                        </p>
                        <p
                          v-if="allocationValidation.itemErrors[entry.item.id]"
                          role="alert"
                          class="text-control text-destructive"
                          :data-testid="`alloc-error-${entry.item.id}`"
                        >
                          {{ allocationValidation.itemErrors[entry.item.id] }}
                        </p>
                      </div>
                      <div>
                        <label
                          :for="`alloc-input-${entry.item.id}`"
                          class="sr-only"
                        >
                          Alokasi {{ entry.item.description }}
                        </label>
                        <FormattedNumberInput
                          :id="`alloc-input-${entry.item.id}`"
                          :model-value="allocations[entry.item.id] ?? 0"
                          prefix="Rp "
                          thousands
                          numeric
                          :disabled="isSubmitting"
                          :data-testid="`alloc-input-${entry.item.id}`"
                          @update:model-value="
                            (val) => setItemAllocation(entry.item.id, val)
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
            </CardContent>
          </Card>

          <Card
            v-if="selectedPayerUserId && canReadPayments"
            gap="none"
          >
            <CardHeader standard>
              <CardTitle size="md">Riwayat Pembayaran Terakhir</CardTitle>
            </CardHeader>

            <CardContent
              variant="standard"
              class="space-y-2"
            >
              <div
                v-if="payerPaymentsQuery.isPending.value"
                class="space-y-2"
              >
                <Skeleton class="h-10 w-full" />
              </div>

              <p
                v-else-if="payerPayments.length === 0"
                class="text-control text-muted-foreground"
              >
                Belum ada riwayat pembayaran untuk pembayar ini.
              </p>

              <div
                v-else
                class="divide-y divide-border rounded-md border"
              >
                <div
                  v-for="payment in payerPayments"
                  :key="payment.id"
                  class="flex flex-wrap items-center justify-between gap-2 px-3 py-2"
                >
                  <div class="min-w-0">
                    <div class="flex items-center gap-2">
                      <span class="font-medium text-foreground tabular-nums">
                        {{ payment.receiptNumber }}
                      </span>
                      <Badge
                        :variant="
                          payment.status === 'POSTED'
                            ? 'success'
                            : 'destructive'
                        "
                      >
                        {{ PAYMENT_STATUS_LABELS[payment.status] }}
                      </Badge>
                    </div>
                    <p class="text-control text-muted-foreground tabular-nums">
                      {{ formatAccountingDate(payment.paymentDate) }} ·
                      {{ PAYMENT_METHOD_LABELS[payment.paymentMethod] }}
                    </p>
                  </div>
                  <div class="flex items-center gap-2">
                    <span class="font-semibold text-foreground tabular-nums">
                      {{ formatRupiah(payment.totalAmount) }}
                    </span>
                    <Button
                      type="button"
                      variant="outline"
                      size="xs"
                      @click="openReceipt(payment.id)"
                    >
                      <Printer aria-hidden="true" />
                      Kuitansi
                    </Button>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          <FloatingField
            v-slot="{ componentField }"
            name="note"
            label="Catatan"
          >
            <FormControl>
              <Textarea
                v-bind="componentField"
                name="note"
                rows="2"
                :disabled="isSubmitting"
              />
            </FormControl>
          </FloatingField>

          <div class="space-y-2">
            <Label>Bukti Pembayaran</Label>
            <FileDropzone
              accept=".pdf,.jpg,.jpeg,.png"
              hint="Format PDF, JPG, atau PNG (maks. 5 MB)"
              :file-name="proofFile?.name ?? null"
              :clearable="Boolean(proofFile)"
              :invalid="Boolean(proofError)"
              :disabled="isSubmitting"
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
        </form>
      </CardContent>

      <CardFooter class="justify-between">
        <Button
          type="button"
          variant="outline"
          :disabled="isSubmitting"
          @click="goBack"
        >
          Batal
        </Button>
        <Button
          type="submit"
          form="payment-form"
          :disabled="isSubmitting"
          data-testid="submit-payment-form"
        >
          {{ isSubmitting ? 'Menyimpan...' : 'Simpan' }}
        </Button>
      </CardFooter>
    </Card>

    <ReceiptPrintDialog
      :open="receiptOpen"
      :payment-id="receiptPaymentId"
      :fetch-receipt="paymentsService.getReceipt"
      query-key-scope="payments"
      @update:open="receiptOpen = $event"
    />

    <QuickIssueBillDialog
      v-if="selectedPayerUserId && canQuickIssueBill"
      v-model:open="quickIssueOpen"
      :payer-kind="values.payerKind"
      :payer-user-id="selectedPayerUserId"
      :payer-label="selectedPayerLabel"
      :fee-types="feeTypes"
      :fee-packages="feePackages"
      :academic-years="academicYears"
      :semesters="semesters"
    />
  </div>
</template>
