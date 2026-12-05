<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { useQuery } from '@tanstack/vue-query'
import { useForm } from 'vee-validate'
import {
  AppCombobox,
  DatePicker,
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
import { FloatingField, FormControl } from '@mts241alikhlash/ui/form'
import { Textarea } from '@mts241alikhlash/ui/textarea'
import { formatRupiah, todayIsoDate } from '../../shared/format'
import type {
  CashAccountItem,
  StudentRefItem,
  StudentSavingsAccountItem,
  WithdrawSavingsPayload,
} from '../../shared/types'
import { createWithdrawSavingsSchema } from '../schemas/savingsSchemas'
import { savingsService } from '../services/savingsService'

const props = defineProps<{
  open: boolean
  students: StudentRefItem[]
  accountsByUserId: ReadonlyMap<string, StudentSavingsAccountItem>
  cashAccounts: CashAccountItem[]
  canReadSavings: boolean
  fixedUserId?: string
  fixedStudentLabel?: string
  fixedBalance?: number
  submitting?: boolean
  errorMessage?: string | null
}>()

const emit = defineEmits<{
  'update:open': [value: boolean]
  submit: [payload: WithdrawSavingsPayload]
}>()

const studentOptions = computed(() => {
  const seen = new Set<string>()
  const options: { value: string; label: string }[] = []
  for (const account of props.accountsByUserId.values()) {
    seen.add(account.userId)
    options.push({
      value: account.userId,
      label: `${account.studentName ?? account.userId}${account.studentNis ? ` (${account.studentNis})` : ''} · ${formatRupiah(account.currentBalance)}`,
    })
  }
  for (const student of props.students) {
    if (seen.has(student.userId)) continue
    options.push({
      value: student.userId,
      label: `${student.fullName?.trim() || student.nis} (${student.nis})`,
    })
  }
  return options
})

const cashAccountOptions = computed(() =>
  props.cashAccounts
    .filter((item) => item.isActive)
    .map((item) => ({
      value: item.id,
      label: `${item.code} - ${item.name}`,
    })),
)

const defaultCashAccountId = computed(
  () =>
    props.cashAccounts.find((item) => item.isActive && item.isDefault)?.id ??
    props.cashAccounts.find((item) => item.isActive)?.id ??
    '',
)

const selectedUserId = ref(props.fixedUserId ?? '')

const studentBalanceQuery = useQuery({
  queryKey: ['finance', 'savings', 'student-balance', selectedUserId],
  queryFn: () =>
    savingsService.listTransactions(selectedUserId.value, {
      page: 1,
      limit: 1,
    }),
  enabled: computed(
    () =>
      props.open &&
      props.canReadSavings &&
      props.fixedBalance === undefined &&
      Boolean(selectedUserId.value),
  ),
})

const currentBalance = computed(() => {
  if (props.fixedBalance !== undefined) return props.fixedBalance
  const userId = selectedUserId.value
  if (!userId) return null
  const fromQuery = studentBalanceQuery.data.value?.meta.currentBalance
  if (fromQuery !== undefined) return fromQuery
  return props.accountsByUserId.get(userId)?.currentBalance ?? null
})

const balanceUnavailable = computed(
  () =>
    props.fixedBalance === undefined &&
    !props.canReadSavings &&
    currentBalance.value === null,
)

const validationSchema = createWithdrawSavingsSchema(() => currentBalance.value)

const { handleSubmit, resetForm, values, setFieldValue } = useForm({
  validationSchema,
  initialValues: {
    userId: props.fixedUserId ?? '',
    transactionDate: todayIsoDate(),
    cashAccountId: defaultCashAccountId.value,
    amount: 0,
    note: '',
  },
})

watch(defaultCashAccountId, (nextDefault) => {
  if (props.open && !values.cashAccountId && nextDefault) {
    setFieldValue('cashAccountId', nextDefault, false)
  }
})

watch(
  () => props.open,
  (isOpen) => {
    if (!isOpen) return
    const nextUserId = props.fixedUserId ?? ''
    selectedUserId.value = nextUserId
    resetForm({
      values: {
        userId: nextUserId,
        transactionDate: todayIsoDate(),
        cashAccountId: defaultCashAccountId.value,
        amount: 0,
        note: '',
      },
    })
  },
  { immediate: true },
)

function handleStudentChange(nextValue: string | null | undefined) {
  const nextUserId = nextValue ?? ''
  selectedUserId.value = nextUserId
  setFieldValue('userId', nextUserId)
}

const onSubmit = handleSubmit((form) => {
  emit('submit', {
    userId: form.userId,
    transactionDate: form.transactionDate,
    cashAccountId: form.cashAccountId,
    amount: Number(form.amount),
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
      size="md"
      data-testid="savings-withdraw-dialog"
    >
      <DialogHeader standard>
        <DialogTitle>Tarik Tabungan Santri</DialogTitle>
        <DialogDescription>
          Catat penarikan tabungan santri sesuai saldo tabungan yang tersedia.
        </DialogDescription>
      </DialogHeader>

      <form
        class="flex min-h-0 flex-1 flex-col"
        @submit.prevent="onSubmit"
      >
        <DialogBody class="space-y-3">
          <Alert
            v-if="errorMessage"
            variant="destructive"
            role="alert"
          >
            <AlertDescription>{{ errorMessage }}</AlertDescription>
          </Alert>

          <div
            v-if="fixedUserId"
            class="rounded-md border bg-muted/30 px-3 py-2 text-control"
          >
            <p class="text-muted-foreground">Santri</p>
            <p class="font-medium text-foreground">
              {{ fixedStudentLabel || fixedUserId }}
            </p>
          </div>

          <FloatingField
            v-else
            v-slot="{ value }"
            name="userId"
            label="Santri"
            required
            always-float
          >
            <FormControl>
              <AppCombobox
                :model-value="value"
                :options="studentOptions"
                :disabled="submitting"
                placeholder="Cari nama atau NIS santri"
                data-testid="withdraw-student-select"
                @update:model-value="handleStudentChange"
              />
            </FormControl>
          </FloatingField>

          <div
            v-if="values.userId && !balanceUnavailable"
            class="rounded-md border bg-muted/30 px-3 py-2 text-control"
            data-testid="withdraw-current-balance"
          >
            <div
              v-if="currentBalance !== null"
              class="flex items-center justify-between gap-2"
            >
              <span class="text-muted-foreground">Saldo tersedia</span>
              <span class="font-semibold text-foreground tabular-nums">
                {{ formatRupiah(currentBalance) }}
              </span>
            </div>
            <div
              v-else-if="studentBalanceQuery.isError.value"
              class="flex items-center justify-between gap-2 text-destructive"
              role="alert"
            >
              <span
                >Gagal memuat saldo tabungan atau rekening belum aktif.</span
              >
              <Button
                type="button"
                variant="outline"
                size="xs"
                data-testid="withdraw-balance-retry"
                @click="() => void studentBalanceQuery.refetch()"
              >
                Muat Ulang
              </Button>
            </div>
            <div
              v-else-if="studentBalanceQuery.isPending.value"
              class="flex items-center justify-between gap-2"
            >
              <span class="text-muted-foreground">Saldo tersedia</span>
              <span class="text-muted-foreground">Memuat saldo...</span>
            </div>
          </div>

          <FloatingField
            v-slot="{ value, handleChange }"
            name="transactionDate"
            label="Tanggal Transaksi"
            required
            always-float
          >
            <FormControl>
              <DatePicker
                :model-value="value"
                allow-future-dates
                :disabled="submitting"
                data-testid="withdraw-date-input"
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
                data-testid="withdraw-cash-account-select"
                @update:model-value="handleChange"
              />
            </FormControl>
          </FloatingField>

          <FloatingField
            v-slot="{ value, handleChange }"
            name="amount"
            label="Nominal Penarikan"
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
                data-testid="withdraw-amount-input"
                @update:model-value="handleChange"
              />
            </FormControl>
          </FloatingField>

          <FloatingField
            v-slot="{ componentField }"
            name="note"
            label="Catatan (Opsional)"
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
            data-testid="submit-withdraw-button"
          >
            {{ submitting ? 'Menyimpan...' : 'Simpan Penarikan' }}
          </Button>
        </DialogFooter>
      </form>
    </DialogContent>
  </Dialog>
</template>
