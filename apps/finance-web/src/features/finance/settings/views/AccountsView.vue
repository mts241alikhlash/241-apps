<script setup lang="ts">
import { ref } from 'vue'
import { Plus } from '@lucide/vue'
import { Button } from '@mts241alikhlash/ui/button'
import {
  Card,
  CardContent,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@mts241alikhlash/ui/card'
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
  <div class="flex min-h-0 flex-1 flex-col">
    <Card
      gap="none"
      class="flex min-h-0 flex-1 flex-col overflow-hidden"
    >
      <CardHeader standard>
        <CardTitle size="lg">Bagan Akun &amp; Kas</CardTitle>
      </CardHeader>

      <CardContent
        class="flex min-h-0 flex-1 flex-col space-y-4 overflow-auto p-4"
      >
        <Tabs
          v-model="activeTab"
          class="shrink-0"
        >
          <Card
            gap="none"
            class="overflow-hidden"
          >
            <CardHeader
              class="flex flex-row items-stretch justify-between gap-3 border-b bg-muted/30 px-4 py-0 [.border-b]:pb-0"
            >
              <TabsList class="-mb-px items-stretch border-b-0">
                <TabsTrigger value="coa">Bagan Akun (COA)</TabsTrigger>
                <TabsTrigger value="cash">Kas &amp; Bank</TabsTrigger>
              </TabsList>
              <Button
                v-if="activeTab === 'coa' ? !accountsError : !cashAccountsError"
                type="button"
                class="my-1.5 shrink-0 self-center"
                :data-testid="
                  activeTab === 'coa'
                    ? 'add-coa-button'
                    : 'add-cash-account-button'
                "
                @click="
                  activeTab === 'coa'
                    ? openCreateAccount()
                    : openCreateCashAccount()
                "
              >
                <Plus aria-hidden="true" />
                Tambah
              </Button>
            </CardHeader>

            <CardContent class="p-4">
              <TabsContent value="coa">
                <CoaTab
                  :accounts="accounts"
                  :is-loading="accountsPending"
                  :is-error="accountsError"
                  :delete-account="
                    (acc) => removeAccountMutation.mutateAsync(acc.id)
                  "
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

              <TabsContent value="cash">
                <CashAccountsTab
                  :cash-accounts="cashAccounts"
                  :accounts="accounts"
                  :is-loading="cashAccountsPending"
                  :is-error="cashAccountsError"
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
            </CardContent>
          </Card>
        </Tabs>
      </CardContent>
      <CardFooter plain />
    </Card>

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
