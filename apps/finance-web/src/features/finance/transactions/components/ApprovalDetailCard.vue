<script setup lang="ts">
import { CheckCircle2, Download, XCircle } from '@lucide/vue'
import { Badge } from '@mts241alikhlash/ui/badge'
import { Button } from '@mts241alikhlash/ui/button'
import {
  Card,
  CardContent,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@mts241alikhlash/ui/card'
import { formatAccountingDate, formatRupiah } from '../../shared/format'
import type {
  CashAccountItem,
  CashTransactionItem,
  FundItem,
} from '../../shared/types'

defineProps<{
  transaction: CashTransactionItem
  cashAccountsById: ReadonlyMap<string, CashAccountItem>
  fundsById: ReadonlyMap<string, FundItem>
  approving?: boolean
  rejecting?: boolean
}>()

const emit = defineEmits<{
  approve: [tx: CashTransactionItem]
  reject: [tx: CashTransactionItem]
  downloadProof: [tx: CashTransactionItem]
}>()
</script>

<template>
  <Card
    gap="none"
    data-testid="approval-detail-card"
  >
    <CardHeader standard>
      <CardTitle size="md">
        Ringkasan Pengajuan {{ transaction.documentNumber }}
      </CardTitle>
      <Badge variant="warning">Menunggu Persetujuan</Badge>
    </CardHeader>

    <CardContent
      variant="standard"
      class="space-y-4"
    >
      <dl
        class="flex flex-wrap items-start justify-between gap-x-6 gap-y-2 rounded-md border bg-muted/30 px-4 py-2"
      >
        <div class="flex flex-col gap-0.5">
          <dt class="text-control text-muted-foreground">Tanggal</dt>
          <dd class="font-medium tabular-nums">
            {{ formatAccountingDate(transaction.transactionDate) }}
          </dd>
        </div>
        <div class="flex flex-col gap-0.5">
          <dt class="text-control text-muted-foreground">Pos Dana</dt>
          <dd class="font-medium">
            {{ fundsById.get(transaction.fundId)?.name ?? transaction.fundId }}
          </dd>
        </div>
        <div class="flex flex-col gap-0.5">
          <dt class="text-control text-muted-foreground">Akun Kas</dt>
          <dd class="font-medium">
            {{
              cashAccountsById.get(transaction.cashAccountId)?.name ??
              transaction.cashAccountId
            }}
          </dd>
        </div>
        <div class="flex flex-col gap-0.5">
          <dt class="text-control text-muted-foreground">Pihak Terkait</dt>
          <dd class="font-medium">{{ transaction.counterparty || '-' }}</dd>
        </div>
        <div class="flex flex-col gap-0.5">
          <dt class="text-control text-muted-foreground">Nominal</dt>
          <dd class="font-semibold tabular-nums">
            {{ formatRupiah(transaction.amount) }}
          </dd>
        </div>
      </dl>

      <div class="space-y-1">
        <p class="text-control text-muted-foreground">Uraian Pengeluaran</p>
        <p class="font-medium">{{ transaction.description }}</p>
      </div>

      <div
        class="flex flex-wrap items-center justify-between gap-2 rounded-md border px-3 py-2"
      >
        <div>
          <p class="font-medium">Bukti Lampiran</p>
          <p class="text-control text-muted-foreground">
            {{
              transaction.proofFile?.originalName ??
              'Tidak ada lampiran bukti pada pengajuan ini.'
            }}
          </p>
        </div>
        <Button
          v-if="transaction.proofFileId"
          type="button"
          variant="outline"
          data-testid="download-approval-proof"
          @click="emit('downloadProof', transaction)"
        >
          <Download aria-hidden="true" />
          Unduh Bukti
        </Button>
      </div>
    </CardContent>

    <CardFooter>
      <Button
        type="button"
        variant="destructive"
        :disabled="rejecting || approving"
        data-testid="reject-transaction-button"
        @click="emit('reject', transaction)"
      >
        <XCircle aria-hidden="true" />
        Tolak
      </Button>
      <Button
        type="button"
        :disabled="approving || rejecting"
        data-testid="approve-transaction-button"
        @click="emit('approve', transaction)"
      >
        <CheckCircle2 aria-hidden="true" />
        {{ approving ? 'Menyetujui...' : 'Setujui' }}
      </Button>
    </CardFooter>
  </Card>
</template>
