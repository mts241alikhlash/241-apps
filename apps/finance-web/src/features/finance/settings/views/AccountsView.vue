<script setup lang="ts">
import { ref } from 'vue'
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from '@mts241alikhlash/ui/tabs'
import { extractFinanceError } from '../../shared/format'
import type {
  AccountItem,
  CashAccountItem,
  CreateAccountPayload,
  CreateCashAccountPayload,
  UpdateAccountPayload,
  UpdateCashAccountPayload,
} from '../../shared/types'
import AccountFormDialog from '../components/AccountFormDialog.vue'
import CashAccountFormDialog from '../components/CashAccountFormDialog.vue'
import CashAccountsTab from '../components/CashAccountsTab.vue'
import CoaTab from '../components/CoaTab.vue'
import { useAccountsSettings } from '../composables/useAccountsSettings'

const {
  accounts,
  accountsPending,
  accountsError,
  refetchAccounts,
  cashAccounts,
  cashAccountsPending,
  cashAccountsError,
  refetchCashAccounts,
  createAccountMutation,
  updateAccountMutation,
  setAccountStatusMutation,
  removeAccountMutation,
  createCashAccountMutation,
  updateCashAccountMutation,
  setCashAccountStatusMutation,
} = useAccountsSettings()

const activeTab = ref('coa')

const accountDialogOpen = ref(false)
const editingAccount = ref<AccountItem | null>(null)
const accountError = ref<string | null>(null)

const cashDialogOpen = ref(false)
const editingCash = ref<CashAccountItem | null>(null)
const cashError = ref<string | null>(null)

function openCreateAccount() {
  editingAccount.value = null
  accountError.value = null
  accountDialogOpen.value = true
}

function openEditAccount(account: AccountItem) {
  editingAccount.value = account
  accountError.value = null
  accountDialogOpen.value = true
}

async function handleCreateAccount(payload: CreateAccountPayload) {
  accountError.value = null
  try {
    await createAccountMutation.mutateAsync(payload)
    accountDialogOpen.value = false
  } catch (error: unknown) {
    accountError.value = extractFinanceError(
      error,
      'Gagal menambahkan akun COA.',
    )
  }
}

async function handleUpdateAccount(payload: {
  id: string
  data: UpdateAccountPayload
}) {
  accountError.value = null
  try {
    await updateAccountMutation.mutateAsync({
      id: payload.id,
      payload: payload.data,
    })
    accountDialogOpen.value = false
  } catch (error: unknown) {
    accountError.value = extractFinanceError(
      error,
      'Gagal memperbarui akun COA.',
    )
  }
}

function openCreateCashAccount() {
  editingCash.value = null
  cashError.value = null
  cashDialogOpen.value = true
}

function openEditCashAccount(cashAccount: CashAccountItem) {
  editingCash.value = cashAccount
  cashError.value = null
  cashDialogOpen.value = true
}

async function handleCreateCashAccount(payload: CreateCashAccountPayload) {
  cashError.value = null
  try {
    await createCashAccountMutation.mutateAsync(payload)
    cashDialogOpen.value = false
  } catch (error: unknown) {
    cashError.value = extractFinanceError(error, 'Gagal menambahkan akun kas.')
  }
}

async function handleUpdateCashAccount(payload: {
  id: string
  data: UpdateCashAccountPayload
}) {
  cashError.value = null
  try {
    await updateCashAccountMutation.mutateAsync({
      id: payload.id,
      payload: payload.data,
    })
    cashDialogOpen.value = false
  } catch (error: unknown) {
    cashError.value = extractFinanceError(error, 'Gagal memperbarui akun kas.')
  }
}
</script>

<template>
  <div class="space-y-4 px-4 pb-4 pt-1 sm:px-6 sm:pb-6 sm:pt-2">
    <Tabs v-model="activeTab">
      <TabsList>
        <TabsTrigger value="coa">Bagan Akun (COA)</TabsTrigger>
        <TabsTrigger value="cash">Kas &amp; Bank</TabsTrigger>
      </TabsList>

      <TabsContent
        value="coa"
        class="pt-4"
      >
        <CoaTab
          :accounts="accounts"
          :is-loading="accountsPending"
          :is-error="accountsError"
          :delete-account="(acc) => removeAccountMutation.mutateAsync(acc.id)"
          @add="openCreateAccount"
          @edit="openEditAccount"
          @toggle-status="
            (acc) =>
              void setAccountStatusMutation.mutateAsync({
                id: acc.id,
                isActive: !acc.isActive,
              })
          "
          @retry="() => void refetchAccounts()"
        />
      </TabsContent>

      <TabsContent
        value="cash"
        class="pt-4"
      >
        <CashAccountsTab
          :cash-accounts="cashAccounts"
          :accounts="accounts"
          :is-loading="cashAccountsPending"
          :is-error="cashAccountsError"
          @add="openCreateCashAccount"
          @edit="openEditCashAccount"
          @toggle-status="
            (ca) =>
              void setCashAccountStatusMutation.mutateAsync({
                id: ca.id,
                isActive: !ca.isActive,
              })
          "
          @retry="() => void refetchCashAccounts()"
        />
      </TabsContent>
    </Tabs>

    <AccountFormDialog
      v-model:open="accountDialogOpen"
      :accounts="accounts"
      :editing="editingAccount"
      :submitting="
        createAccountMutation.isPending.value ||
        updateAccountMutation.isPending.value
      "
      :error-message="accountError"
      @create="handleCreateAccount"
      @update="handleUpdateAccount"
    />

    <CashAccountFormDialog
      v-model:open="cashDialogOpen"
      :accounts="accounts"
      :cash-accounts="cashAccounts"
      :editing="editingCash"
      :submitting="
        createCashAccountMutation.isPending.value ||
        updateCashAccountMutation.isPending.value
      "
      :error-message="cashError"
      @create="handleCreateCashAccount"
      @update="handleUpdateCashAccount"
    />
  </div>
</template>
