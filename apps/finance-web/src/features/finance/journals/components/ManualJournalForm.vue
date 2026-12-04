<script setup lang="ts">
import { computed } from 'vue'
import { useFieldArray, useForm } from 'vee-validate'
import { AlertCircle, CheckCircle2, Plus } from '@lucide/vue'
import { DatePicker } from '@mts241alikhlash/ui'
import { Alert, AlertDescription } from '@mts241alikhlash/ui/alert'
import { Button } from '@mts241alikhlash/ui/button'
import { DialogBody, DialogFooter } from '@mts241alikhlash/ui/dialog'
import { FloatingField, FormControl } from '@mts241alikhlash/ui/form'
import { Input } from '@mts241alikhlash/ui/input'
import {
  computeDebitCreditTotals,
  formatRupiah,
  todayIsoDate,
} from '../../shared/format'
import type {
  AccountItem,
  CashAccountItem,
  FundItem,
  PostManualJournalPayload,
} from '../../shared/types'
import {
  createManualJournalSchema,
  type ManualJournalDraftLine,
} from '../schemas/journalSchema'
import ManualJournalLineRow from './ManualJournalLineRow.vue'

const props = defineProps<{
  accounts: AccountItem[]
  cashAccounts: CashAccountItem[]
  funds: FundItem[]
  submitting?: boolean
  errorMessage?: string | null
}>()

const emit = defineEmits<{
  cancel: []
  submit: [payload: PostManualJournalPayload]
}>()

const cashCoaAccountIds = computed(
  () => new Set(props.cashAccounts.map((item) => item.coaAccountId)),
)

const accountOptions = computed(() =>
  props.accounts
    .filter((acc) => acc.isActive && acc.isPosting)
    .map((acc) => ({
      value: acc.id,
      label: `${acc.code} - ${acc.name}`,
    })),
)

const fundOptions = computed(() =>
  props.funds
    .filter((fund) => fund.isActive)
    .map((fund) => ({
      value: fund.id,
      label: `${fund.code} - ${fund.name}`,
    })),
)

function createEmptyLine(): ManualJournalDraftLine {
  return { accountId: '', fundId: '', debit: 0, credit: 0, memo: '' }
}

const validationSchema = createManualJournalSchema(() => ({
  cashCoaAccountIds: cashCoaAccountIds.value,
}))

const { handleSubmit, values, errors } = useForm({
  validationSchema,
  initialValues: {
    entryDate: todayIsoDate(),
    description: '',
    lines: [createEmptyLine(), createEmptyLine()],
  },
})

const lineArray = useFieldArray<ManualJournalDraftLine>('lines')

const totals = computed(() => computeDebitCreditTotals(values.lines ?? []))

const canSubmit = computed(
  () =>
    !props.submitting &&
    (values.lines?.length ?? 0) >= 2 &&
    totals.value.isBalanced,
)

const onSubmit = handleSubmit((form) => {
  emit('submit', {
    entryDate: form.entryDate,
    description: form.description.trim(),
    lines: form.lines.map((line) => ({
      accountId: line.accountId,
      fundId: line.fundId || null,
      categoryId: null,
      debit: Number(line.debit) || 0,
      credit: Number(line.credit) || 0,
      memo: line.memo.trim() || null,
    })),
  })
})
</script>

<template>
  <form
    class="flex min-h-0 flex-1 flex-col"
    @submit.prevent="onSubmit"
  >
    <DialogBody class="space-y-4">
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
          label="Tanggal Jurnal"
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
          label="Uraian Jurnal"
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

      <div class="space-y-3">
        <div class="flex flex-wrap items-center justify-between gap-2">
          <span class="font-medium text-foreground">Baris Jurnal</span>
          <Button
            type="button"
            variant="outline"
            :disabled="submitting"
            data-testid="add-journal-line"
            @click="lineArray.push(createEmptyLine())"
          >
            <Plus aria-hidden="true" />
            Tambah Baris
          </Button>
        </div>

        <ManualJournalLineRow
          v-for="(field, index) in lineArray.fields.value"
          :key="field.key"
          :index="index"
          :account-options="accountOptions"
          :fund-options="fundOptions"
          :fund-required="
            cashCoaAccountIds.has(values.lines?.[index]?.accountId ?? '')
          "
          :can-remove="lineArray.fields.value.length > 2"
          :disabled="submitting"
          @remove="lineArray.remove(index)"
        />
      </div>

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
        </div>

        <div
          data-testid="journal-balance-indicator"
          class="flex items-center gap-1.5 font-medium"
          :class="totals.isBalanced ? 'text-success' : 'text-destructive'"
        >
          <component
            :is="totals.isBalanced ? CheckCircle2 : AlertCircle"
            class="size-4 shrink-0"
            aria-hidden="true"
          />
          <span>
            {{
              totals.isBalanced
                ? 'Seimbang'
                : `Belum Seimbang (Selisih ${formatRupiah(
                    Math.abs(totals.totalDebit - totals.totalCredit),
                  )})`
            }}
          </span>
        </div>
      </div>

      <Alert
        v-if="errors.lines"
        variant="destructive"
        role="alert"
      >
        <AlertDescription>{{ errors.lines }}</AlertDescription>
      </Alert>
    </DialogBody>

    <DialogFooter
      standard
      class="justify-between"
    >
      <Button
        type="button"
        variant="outline"
        :disabled="submitting"
        @click="emit('cancel')"
      >
        Batal
      </Button>
      <Button
        type="submit"
        :disabled="!canSubmit"
        data-testid="submit-manual-journal"
      >
        {{ submitting ? 'Memposting...' : 'Posting Jurnal' }}
      </Button>
    </DialogFooter>
  </form>
</template>
