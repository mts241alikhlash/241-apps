<script setup lang="ts">
import { computed } from 'vue'
import { useFieldArray, useForm } from 'vee-validate'
import { AlertCircle, CheckCircle2, Plus } from '@lucide/vue'
import { DatePicker } from '@mts241alikhlash/ui'
import { Alert, AlertDescription } from '@mts241alikhlash/ui/alert'
import { Button } from '@mts241alikhlash/ui/button'
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from '@mts241alikhlash/ui/card'
import { FloatingField, FormControl } from '@mts241alikhlash/ui/form'
import { Input } from '@mts241alikhlash/ui/input'
import { formatRupiah, todayIsoDate } from '../../shared/format'
import type {
  AccountItem,
  CashAccountItem,
  FundItem,
  PostOpeningBalancePayload,
} from '../../shared/types'
import {
  computeOpeningBalanceTotals,
  createOpeningBalanceSchema,
  type OpeningBalanceDraftLine,
} from '../schemas/openingBalanceSchema'
import OpeningBalanceLineRow from './OpeningBalanceLineRow.vue'

const props = defineProps<{
  accounts: AccountItem[]
  cashAccounts: CashAccountItem[]
  funds: FundItem[]
  submitting?: boolean
  errorMessage?: string | null
}>()

const emit = defineEmits<{
  submit: [payload: PostOpeningBalancePayload]
}>()

const accountsById = computed(
  () => new Map(props.accounts.map((item) => [item.id, item])),
)
const fundsById = computed(
  () => new Map(props.funds.map((item) => [item.id, item])),
)
const cashCoaAccountIds = computed(
  () => new Set(props.cashAccounts.map((item) => item.coaAccountId)),
)

const accountOptions = computed(() =>
  props.accounts
    .filter(
      (acc) =>
        acc.isActive &&
        acc.isPosting &&
        acc.code !== '3101' &&
        acc.code !== '3201',
    )
    .map((acc) => ({
      value: acc.id,
      label: `${acc.code} - ${acc.name}`,
    })),
)

const operationalFundOptions = computed(() =>
  props.funds
    .filter(
      (fund) =>
        fund.isActive && fund.kind !== 'SAVINGS' && fund.code !== 'TABUNGAN',
    )
    .map((fund) => ({
      value: fund.id,
      label: `${fund.code} - ${fund.name}`,
    })),
)

function createEmptyLine(): OpeningBalanceDraftLine {
  return { accountId: '', fundId: '', debit: 0, credit: 0, memo: '' }
}

const validationSchema = createOpeningBalanceSchema(() => ({
  accountsById: accountsById.value,
  fundsById: fundsById.value,
  cashCoaAccountIds: cashCoaAccountIds.value,
}))

const { handleSubmit, values, errors, resetForm } = useForm({
  validationSchema,
  initialValues: {
    entryDate: todayIsoDate(),
    description: '',
    lines: [createEmptyLine(), createEmptyLine()],
  },
})

const lineArray = useFieldArray<OpeningBalanceDraftLine>('lines')

const totals = computed(() => computeOpeningBalanceTotals(values.lines ?? []))

const onSubmit = handleSubmit((form) => {
  emit('submit', {
    entryDate: form.entryDate,
    description: form.description.trim(),
    lines: form.lines.map((line) => ({
      accountId: line.accountId,
      fundId: line.fundId || null,
      debit: Number(line.debit) || 0,
      credit: Number(line.credit) || 0,
      memo: line.memo.trim() || null,
    })),
  })
})

function resetEntry() {
  resetForm({
    values: {
      entryDate: todayIsoDate(),
      description: '',
      lines: [createEmptyLine(), createEmptyLine()],
    },
  })
}

defineExpose({ resetEntry })
</script>

<template>
  <form
    class="space-y-4"
    data-testid="opening-balance-form"
    @submit.prevent="onSubmit"
  >
    <Alert
      v-if="errorMessage"
      variant="destructive"
      role="alert"
    >
      <AlertDescription>{{ errorMessage }}</AlertDescription>
    </Alert>

    <div class="grid gap-4 sm:grid-cols-2">
      <FloatingField
        v-slot="{ value, handleChange }"
        name="entryDate"
        label="Tanggal Saldo Awal"
        required
        always-float
      >
        <FormControl>
          <DatePicker
            :model-value="value"
            allow-future-dates
            :disabled="submitting"
            @update:model-value="handleChange"
          />
        </FormControl>
      </FloatingField>

      <FloatingField
        v-slot="{ componentField }"
        name="description"
        label="Keterangan"
        required
      >
        <FormControl>
          <Input
            v-bind="componentField"
            name="description"
            :disabled="submitting"
          />
        </FormControl>
      </FloatingField>
    </div>

    <Card gap="none">
      <CardHeader standard>
        <CardTitle size="md">Baris Akun Saldo Awal</CardTitle>
        <Button
          type="button"
          class="shrink-0"
          :disabled="submitting"
          data-testid="add-opening-line"
          @click="lineArray.push(createEmptyLine())"
        >
          <Plus aria-hidden="true" />
          Tambah
        </Button>
      </CardHeader>

      <CardContent
        variant="standard"
        class="space-y-3"
      >
        <OpeningBalanceLineRow
          v-for="(field, index) in lineArray.fields.value"
          :key="field.key"
          :index="index"
          :account-options="accountOptions"
          :fund-options="operationalFundOptions"
          :fund-required="
            cashCoaAccountIds.has(values.lines?.[index]?.accountId ?? '')
          "
          :can-remove="lineArray.fields.value.length > 2"
          :disabled="submitting"
          @remove="lineArray.remove(index)"
        />

        <div
          class="flex flex-col gap-2 rounded-md border bg-muted/30 p-3 sm:flex-row sm:items-center sm:justify-between"
        >
          <div class="flex flex-wrap items-center gap-4 tabular-nums">
            <div>
              <span class="text-control text-muted-foreground"
                >Total Debit:
              </span>
              <span class="font-semibold text-foreground">
                {{ formatRupiah(totals.totalDebit) }}
              </span>
            </div>
            <div>
              <span class="text-control text-muted-foreground"
                >Total Kredit:
              </span>
              <span class="font-semibold text-foreground">
                {{ formatRupiah(totals.totalCredit) }}
              </span>
            </div>
            <div v-if="totals.totalDebit !== totals.totalCredit">
              <span class="text-control text-muted-foreground">Selisih: </span>
              <span class="font-semibold text-destructive">
                {{
                  formatRupiah(Math.abs(totals.totalDebit - totals.totalCredit))
                }}
              </span>
            </div>
          </div>

          <div
            data-testid="balance-indicator"
            class="flex items-center gap-1.5 font-medium"
            :class="
              totals.totalDebit === 0 && totals.totalCredit === 0
                ? 'text-muted-foreground'
                : totals.isBalanced
                  ? 'text-success'
                  : 'text-destructive'
            "
          >
            <component
              :is="totals.isBalanced ? CheckCircle2 : AlertCircle"
              v-if="totals.totalDebit > 0 || totals.totalCredit > 0"
              class="size-4 shrink-0"
              aria-hidden="true"
            />
            <span>
              {{
                totals.totalDebit === 0 && totals.totalCredit === 0
                  ? 'Belum ada nominal'
                  : totals.isBalanced
                    ? 'Seimbang'
                    : 'Belum Seimbang'
              }}
            </span>
          </div>
        </div>

        <Alert
          v-if="
            errors.lines &&
            errors.lines !== 'Total Debit harus sama dengan Total Kredit.'
          "
          variant="destructive"
          role="alert"
        >
          <AlertDescription>{{ errors.lines }}</AlertDescription>
        </Alert>
      </CardContent>
    </Card>

    <div class="flex items-center justify-end gap-2">
      <Button
        type="button"
        variant="outline"
        :disabled="submitting"
        @click="resetEntry"
      >
        Reset
      </Button>
      <Button
        type="submit"
        :disabled="submitting"
        data-testid="submit-opening-balance"
      >
        {{ submitting ? 'Memposting...' : 'Posting' }}
      </Button>
    </div>
  </form>
</template>
