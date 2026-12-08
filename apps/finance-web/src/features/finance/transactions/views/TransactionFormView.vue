<script setup lang="ts">
import { computed, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useMutation, useQuery, useQueryClient } from '@tanstack/vue-query'
import { toast } from 'vue-sonner'
import { useAuthSession } from '@mts241alikhlash/platform/auth'
import { BackButton } from '@mts241alikhlash/ui'
import { Alert, AlertDescription, AlertTitle } from '@mts241alikhlash/ui/alert'
import { Button } from '@mts241alikhlash/ui/button'
import {
  Card,
  CardContent,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@mts241alikhlash/ui/card'
import { Skeleton } from '@mts241alikhlash/ui/skeleton'
import { useBreadcrumbs } from '@mts241alikhlash/web-shared/composables/useBreadcrumbs'
import { accountsService } from '../../settings/services/accountsService'
import { fundsService } from '../../settings/services/fundsService'
import {
  extractFinanceError,
  extractFinanceErrorCode,
  extractOverBudgetDetails,
  type OverBudgetDetails,
} from '../../shared/format'
import { invalidateFinanceLedgerQueries } from '../../shared/invalidate'
import type {
  CashTransactionItem,
  CreateCashTransactionPayload,
  UpdateCashTransactionPayload,
} from '../../shared/types'
import OverBudgetConfirmDialog from '../components/OverBudgetConfirmDialog.vue'
import TransactionForm from '../components/TransactionForm.vue'
import { transactionsService } from '../services/transactionsService'

const route = useRoute()
const router = useRouter()
const queryClient = useQueryClient()
const { hasPermission } = useAuthSession()

const canSubmit = computed(() => hasPermission('finance-transactions.submit'))
const canApprove = computed(() => hasPermission('finance-transactions.approve'))

const txId = computed(() =>
  typeof route.params.id === 'string' && route.params.id.length > 0
    ? route.params.id
    : null,
)
const isEdit = computed(() => Boolean(txId.value))

const cashAccountsQuery = useQuery({
  queryKey: ['finance', 'cash-accounts'],
  queryFn: () => accountsService.listCashAccounts(),
})

const fundsQuery = useQuery({
  queryKey: ['finance', 'funds'],
  queryFn: () => fundsService.listFunds(),
})

const transactionQuery = useQuery({
  queryKey: computed(() => ['finance', 'transactions', 'detail', txId.value]),
  queryFn: () => transactionsService.getById(txId.value!),
  enabled: isEdit,
})

const editingTx = computed(() => transactionQuery.data.value ?? null)
const cashAccounts = computed(() => cashAccountsQuery.data.value ?? [])
const funds = computed(() => fundsQuery.data.value ?? [])

useBreadcrumbs(() => {
  if (!isEdit.value || !editingTx.value) return undefined
  return [
    { title: 'Kas & Bank', href: '#' },
    { title: 'Kas Harian', href: '/transactions' },
    { title: editingTx.value.documentNumber },
    { title: 'Ubah' },
  ]
})

const isEditable = computed(
  () =>
    !editingTx.value ||
    editingTx.value.status === 'DRAFT' ||
    editingTx.value.status === 'REJECTED',
)

const showForm = computed(
  () =>
    !isEdit.value ||
    (!transactionQuery.isPending.value &&
      !transactionQuery.isError.value &&
      editingTx.value !== null &&
      isEditable.value),
)

const formError = ref<string | null>(null)
const overBudgetRequired = ref(false)
const overBudgetCreateState = ref<{
  payload: CreateCashTransactionPayload
  proofFile: File | null
  details: OverBudgetDetails
} | null>(null)

const overBudgetCategoriesQuery = useQuery({
  queryKey: computed(() => [
    'finance',
    'categories',
    overBudgetCreateState.value?.payload.fundId ?? '',
  ]),
  queryFn: () =>
    fundsService.listCategories(
      overBudgetCreateState.value?.payload.fundId ?? '',
    ),
  enabled: computed(() => Boolean(overBudgetCreateState.value?.payload.fundId)),
})

const fundsById = computed(
  () => new Map(funds.value.map((item) => [item.id, item])),
)

const overBudgetFundName = computed(() => {
  const fundId = overBudgetCreateState.value?.payload.fundId
  if (!fundId) return null
  return fundsById.value.get(fundId)?.name ?? null
})

const overBudgetCategoryName = computed(() => {
  const categoryId = overBudgetCreateState.value?.payload.categoryId
  if (!categoryId) return null
  return (
    overBudgetCategoriesQuery.data.value?.find((cat) => cat.id === categoryId)
      ?.name ?? null
  )
})

async function invalidateAll() {
  await invalidateFinanceLedgerQueries(queryClient, [
    ['finance', 'transactions'],
  ])
}

async function uploadOptionalProof(
  tx: CashTransactionItem,
  proofFile: File | null | undefined,
  partialErrorMessage: string,
): Promise<{ transaction: CashTransactionItem; proofFailed: boolean }> {
  if (!proofFile) return { transaction: tx, proofFailed: false }
  try {
    return {
      transaction: await transactionsService.uploadProof(tx.id, proofFile),
      proofFailed: false,
    }
  } catch (uploadError: unknown) {
    await invalidateAll()
    toast.error(extractFinanceError(uploadError, partialErrorMessage))
    return { transaction: tx, proofFailed: true }
  }
}

const createMutation = useMutation({
  mutationFn: async ({
    payload,
    proofFile,
  }: {
    payload: CreateCashTransactionPayload
    proofFile?: File | null
  }) => {
    const created = await transactionsService.create(payload)
    return uploadOptionalProof(
      created,
      proofFile,
      'Transaksi disimpan, namun bukti gagal diunggah.',
    )
  },
  onSuccess: async ({ transaction, proofFailed }) => {
    if (proofFailed) return
    toast.success(`Transaksi ${transaction.documentNumber} berhasil disimpan.`)
    await invalidateAll()
  },
  onError: (error: unknown) => {
    if (
      extractFinanceErrorCode(error) === 'OVER_BUDGET_CONFIRMATION_REQUIRED'
    ) {
      return
    }
    toast.error(extractFinanceError(error, 'Gagal menyimpan transaksi kas.'))
  },
})

const updateMutation = useMutation({
  mutationFn: async ({
    id,
    payload,
    proofFile,
  }: {
    id: string
    payload: UpdateCashTransactionPayload
    proofFile?: File | null
  }) => {
    const updated = await transactionsService.update(id, payload)
    return uploadOptionalProof(
      updated,
      proofFile,
      'Transaksi diperbarui, namun bukti gagal diunggah.',
    )
  },
  onSuccess: async ({ transaction, proofFailed }) => {
    if (proofFailed) return
    toast.success(
      `Transaksi ${transaction.documentNumber} berhasil diperbarui.`,
    )
    await invalidateAll()
  },
  onError: (error: unknown) => {
    toast.error(extractFinanceError(error, 'Gagal memperbarui transaksi kas.'))
  },
})

const isSubmitting = computed(
  () => createMutation.isPending.value || updateMutation.isPending.value,
)

function goBack() {
  void router.push({ name: 'finance-transactions' })
}

async function handleCreate(payload: {
  data: CreateCashTransactionPayload
  proofFile: File | null
}) {
  formError.value = null
  try {
    await createMutation.mutateAsync({
      payload: payload.data,
      proofFile: payload.proofFile,
    })
    overBudgetRequired.value = false
    overBudgetCreateState.value = null
    await router.push({ name: 'finance-transactions' })
  } catch (error: unknown) {
    if (
      extractFinanceErrorCode(error) === 'OVER_BUDGET_CONFIRMATION_REQUIRED'
    ) {
      overBudgetRequired.value = true
      overBudgetCreateState.value = {
        payload: payload.data,
        proofFile: payload.proofFile,
        details: extractOverBudgetDetails(error, payload.data.amount),
      }
    } else {
      overBudgetRequired.value = false
      overBudgetCreateState.value = null
    }
    formError.value = extractFinanceError(
      error,
      'Gagal menyimpan transaksi kas.',
    )
  }
}

async function handleConfirmOverBudgetCreate() {
  const pending = overBudgetCreateState.value
  if (!pending) return
  formError.value = null
  try {
    await createMutation.mutateAsync({
      payload: { ...pending.payload, confirmOverBudget: true },
      proofFile: pending.proofFile,
    })
    overBudgetCreateState.value = null
    overBudgetRequired.value = false
    await router.push({ name: 'finance-transactions' })
  } catch (error: unknown) {
    overBudgetCreateState.value = null
    formError.value = extractFinanceError(
      error,
      'Gagal menyimpan transaksi kas.',
    )
  }
}

async function handleUpdate(payload: {
  id: string
  data: UpdateCashTransactionPayload
  proofFile: File | null
}) {
  formError.value = null
  try {
    await updateMutation.mutateAsync({
      id: payload.id,
      payload: payload.data,
      proofFile: payload.proofFile,
    })
    await router.push({ name: 'finance-transactions' })
  } catch (error: unknown) {
    formError.value = extractFinanceError(
      error,
      'Gagal memperbarui transaksi kas.',
    )
  }
}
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
            label="Kembali ke kas harian"
            @click="goBack"
          />
          <CardTitle size="lg">
            {{ isEdit ? 'Ubah Transaksi Kas' : 'Tambah Transaksi Kas' }}
          </CardTitle>
        </div>
      </CardHeader>

      <CardContent
        class="flex min-h-0 flex-1 flex-col space-y-4 overflow-auto px-4 pt-2 pb-4"
      >
        <div
          v-if="isEdit && transactionQuery.isPending.value"
          class="space-y-3 shrink-0"
          data-testid="transaction-form-loading"
        >
          <Skeleton class="h-10 w-1/2" />
          <Skeleton class="h-28 w-full" />
        </div>

        <Alert
          v-else-if="isEdit && (transactionQuery.isError.value || !editingTx)"
          variant="destructive"
          role="alert"
          class="shrink-0"
        >
          <AlertTitle>Transaksi tidak ditemukan</AlertTitle>
          <AlertDescription class="flex items-center justify-between gap-2">
            <span>
              Terjadi gangguan saat memuat transaksi kas atau data tidak
              tersedia.
            </span>
            <Button
              type="button"
              variant="outline"
              @click="() => void transactionQuery.refetch()"
            >
              Muat Ulang
            </Button>
          </AlertDescription>
        </Alert>

        <Alert
          v-else-if="isEdit && !isEditable"
          variant="destructive"
          role="alert"
          class="shrink-0"
          data-testid="transaction-not-editable-alert"
        >
          <AlertTitle>Transaksi tidak dapat diubah</AlertTitle>
          <AlertDescription>
            Hanya transaksi dengan status Draf atau Ditolak yang dapat diubah.
          </AlertDescription>
        </Alert>

        <div
          v-else
          class="w-full max-w-3xl shrink-0"
          data-testid="transaction-form-page"
        >
          <TransactionForm
            :key="editingTx?.id ?? 'new'"
            :editing="editingTx"
            :cash-accounts="cashAccounts"
            :funds="funds"
            :can-submit="canSubmit"
            :can-approve="canApprove"
            :submitting="isSubmitting"
            :error-message="formError"
            :over-budget-required="overBudgetRequired"
            @create="handleCreate"
            @update="handleUpdate"
          />
        </div>
      </CardContent>

      <CardFooter
        v-if="showForm"
        class="justify-between"
      >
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
          form="transaction-form"
          :disabled="isSubmitting"
          data-testid="submit-transaction-form"
        >
          {{ isSubmitting ? 'Menyimpan...' : 'Simpan' }}
        </Button>
      </CardFooter>
      <CardFooter
        v-else
        plain
      />
    </Card>

    <OverBudgetConfirmDialog
      :open="overBudgetCreateState !== null"
      :fund-name="overBudgetFundName"
      :category-name="overBudgetCategoryName"
      :details="overBudgetCreateState?.details ?? null"
      :submitting="createMutation.isPending.value"
      @update:open="(val) => val || (overBudgetCreateState = null)"
      @confirm="() => void handleConfirmOverBudgetCreate()"
    />
  </div>
</template>
