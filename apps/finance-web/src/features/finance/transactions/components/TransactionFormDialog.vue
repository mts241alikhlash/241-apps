<script setup lang="ts">
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@mts241alikhlash/ui/dialog'
import type {
  CashAccountItem,
  CashTransactionItem,
  CreateCashTransactionPayload,
  FundItem,
  UpdateCashTransactionPayload,
} from '../../shared/types'
import TransactionForm from './TransactionForm.vue'

defineProps<{
  open: boolean
  editing: CashTransactionItem | null
  cashAccounts: CashAccountItem[]
  funds: FundItem[]
  canSubmit: boolean
  canApprove: boolean
  submitting?: boolean
  errorMessage?: string | null
  overBudgetRequired?: boolean
}>()

const emit = defineEmits<{
  'update:open': [value: boolean]
  create: [
    payload: {
      data: CreateCashTransactionPayload
      proofFile: File | null
    },
  ]
  update: [
    payload: {
      id: string
      data: UpdateCashTransactionPayload
      proofFile: File | null
    },
  ]
}>()
</script>

<template>
  <Dialog
    :open="open"
    @update:open="emit('update:open', $event)"
  >
    <DialogContent
      size="xl"
      data-testid="transaction-form-dialog"
    >
      <DialogHeader standard>
        <DialogTitle>
          {{ editing ? 'Ubah Transaksi Kas' : 'Tambah Transaksi Kas' }}
        </DialogTitle>
        <DialogDescription>
          Catat pemasukan atau pengeluaran kas beserta pos, kategori, dan bukti.
        </DialogDescription>
      </DialogHeader>

      <TransactionForm
        v-if="open"
        :key="editing?.id ?? 'new'"
        :editing="editing"
        :cash-accounts="cashAccounts"
        :funds="funds"
        :can-submit="canSubmit"
        :can-approve="canApprove"
        :submitting="submitting"
        :error-message="errorMessage"
        :over-budget-required="overBudgetRequired"
        @cancel="emit('update:open', false)"
        @create="emit('create', $event)"
        @update="emit('update', $event)"
      />
    </DialogContent>
  </Dialog>
</template>
