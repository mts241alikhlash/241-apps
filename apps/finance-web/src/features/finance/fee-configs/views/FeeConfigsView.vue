<script setup lang="ts">
import { computed, ref } from 'vue'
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
  CreateConcessionPayload,
  CreateFeePackagePayload,
  CreateFeeTypePayload,
  FeePackageItem,
  FeeTypeItem,
  StudentFeeConcessionItem,
  UpdateConcessionPayload,
  UpdateFeePackagePayload,
  UpdateFeeTypePayload,
} from '../../shared/types'
import ConcessionFormDialog from '../components/ConcessionFormDialog.vue'
import ConcessionsTab from '../components/ConcessionsTab.vue'
import FeePackageFormDialog from '../components/FeePackageFormDialog.vue'
import FeePackagesTab from '../components/FeePackagesTab.vue'
import FeeTypeFormDialog from '../components/FeeTypeFormDialog.vue'
import FeeTypesTab from '../components/FeeTypesTab.vue'
import { useFeeConfigs } from '../composables/useFeeConfigs'

const {
  canManage,
  feeTypes,
  feeTypesPending,
  feeTypesError,
  refetchFeeTypes,
  feePackages,
  feePackagesPending,
  feePackagesError,
  refetchFeePackages,
  concessions,
  concessionsPending,
  concessionsError,
  refetchConcessions,
  funds,
  accounts,
  students,
  applicants,
  payersByUserId,
  createFeeTypeMutation,
  updateFeeTypeMutation,
  createFeePackageMutation,
  updateFeePackageMutation,
  createConcessionMutation,
  updateConcessionMutation,
} = useFeeConfigs()

const activeTab = ref('types')

const feeTypeDialogOpen = ref(false)
const editingFeeType = ref<FeeTypeItem | null>(null)
const feeTypeFormError = ref<string | null>(null)

const feePackageDialogOpen = ref(false)
const editingFeePackage = ref<FeePackageItem | null>(null)
const feePackageFormError = ref<string | null>(null)

const concessionDialogOpen = ref(false)
const editingConcession = ref<StudentFeeConcessionItem | null>(null)
const concessionFormError = ref<string | null>(null)

function openCreateFeeType() {
  editingFeeType.value = null
  feeTypeFormError.value = null
  feeTypeDialogOpen.value = true
}

function openEditFeeType(row: FeeTypeItem) {
  editingFeeType.value = row
  feeTypeFormError.value = null
  feeTypeDialogOpen.value = true
}

async function handleCreateFeeType(payload: CreateFeeTypePayload) {
  feeTypeFormError.value = null
  try {
    await createFeeTypeMutation.mutateAsync(payload)
    feeTypeDialogOpen.value = false
  } catch (error: unknown) {
    feeTypeFormError.value = extractFinanceError(
      error,
      'Gagal menyimpan jenis biaya.',
    )
  }
}

async function handleUpdateFeeType(payload: {
  id: string
  data: UpdateFeeTypePayload
}) {
  feeTypeFormError.value = null
  try {
    await updateFeeTypeMutation.mutateAsync({
      id: payload.id,
      payload: payload.data,
    })
    feeTypeDialogOpen.value = false
  } catch (error: unknown) {
    feeTypeFormError.value = extractFinanceError(
      error,
      'Gagal memperbarui jenis biaya.',
    )
  }
}

function toggleFeeTypeStatus(row: FeeTypeItem) {
  updateFeeTypeMutation.mutate({
    id: row.id,
    payload: { isActive: !row.isActive },
  })
}

function openCreateFeePackage() {
  editingFeePackage.value = null
  feePackageFormError.value = null
  feePackageDialogOpen.value = true
}

function openEditFeePackage(row: FeePackageItem) {
  editingFeePackage.value = row
  feePackageFormError.value = null
  feePackageDialogOpen.value = true
}

async function handleCreateFeePackage(payload: CreateFeePackagePayload) {
  feePackageFormError.value = null
  try {
    await createFeePackageMutation.mutateAsync(payload)
    feePackageDialogOpen.value = false
  } catch (error: unknown) {
    feePackageFormError.value = extractFinanceError(
      error,
      'Gagal menyimpan paket biaya.',
    )
  }
}

async function handleUpdateFeePackage(payload: {
  id: string
  data: UpdateFeePackagePayload
}) {
  feePackageFormError.value = null
  try {
    await updateFeePackageMutation.mutateAsync({
      id: payload.id,
      payload: payload.data,
    })
    feePackageDialogOpen.value = false
  } catch (error: unknown) {
    feePackageFormError.value = extractFinanceError(
      error,
      'Gagal memperbarui paket biaya.',
    )
  }
}

function toggleFeePackageStatus(row: FeePackageItem) {
  updateFeePackageMutation.mutate({
    id: row.id,
    payload: { isActive: !row.isActive },
  })
}

function openCreateConcession() {
  editingConcession.value = null
  concessionFormError.value = null
  concessionDialogOpen.value = true
}

function openEditConcession(row: StudentFeeConcessionItem) {
  editingConcession.value = row
  concessionFormError.value = null
  concessionDialogOpen.value = true
}

async function handleCreateConcession(payload: CreateConcessionPayload) {
  concessionFormError.value = null
  try {
    await createConcessionMutation.mutateAsync(payload)
    concessionDialogOpen.value = false
  } catch (error: unknown) {
    concessionFormError.value = extractFinanceError(
      error,
      'Gagal menyimpan keringanan santri.',
    )
  }
}

async function handleUpdateConcession(payload: {
  id: string
  data: UpdateConcessionPayload
}) {
  concessionFormError.value = null
  try {
    await updateConcessionMutation.mutateAsync({
      id: payload.id,
      payload: payload.data,
    })
    concessionDialogOpen.value = false
  } catch (error: unknown) {
    concessionFormError.value = extractFinanceError(
      error,
      'Gagal memperbarui keringanan santri.',
    )
  }
}

function toggleConcessionStatus(row: StudentFeeConcessionItem) {
  updateConcessionMutation.mutate({
    id: row.id,
    payload: { isActive: !row.isActive },
  })
}

const showAddButton = computed(() => {
  if (!canManage.value) return false
  if (activeTab.value === 'types') return !feeTypesError.value
  if (activeTab.value === 'packages') return !feePackagesError.value
  return !concessionsError.value
})

const addButtonTestId = computed(() => {
  if (activeTab.value === 'types') return 'add-fee-type-button'
  if (activeTab.value === 'packages') return 'add-fee-package-button'
  return 'add-concession-button'
})

function handleAddActiveTab() {
  if (activeTab.value === 'types') {
    openCreateFeeType()
    return
  }
  if (activeTab.value === 'packages') {
    openCreateFeePackage()
    return
  }
  openCreateConcession()
}
</script>

<template>
  <div class="flex min-h-0 flex-1 flex-col">
    <Card
      gap="none"
      class="flex min-h-0 flex-1 flex-col overflow-hidden"
    >
      <CardHeader standard>
        <CardTitle size="lg">Paket &amp; Tarif</CardTitle>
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
                <TabsTrigger value="types">Jenis Biaya</TabsTrigger>
                <TabsTrigger value="packages">Paket Biaya PPDB</TabsTrigger>
                <TabsTrigger value="concessions">Keringanan Santri</TabsTrigger>
              </TabsList>
              <Button
                v-if="showAddButton"
                type="button"
                class="my-1.5 shrink-0 self-center"
                :data-testid="addButtonTestId"
                @click="handleAddActiveTab"
              >
                <Plus aria-hidden="true" />
                Tambah
              </Button>
            </CardHeader>

            <CardContent class="p-4">
              <TabsContent value="types">
                <FeeTypesTab
                  :fee-types="feeTypes"
                  :funds="funds"
                  :accounts="accounts"
                  :is-loading="feeTypesPending"
                  :is-error="feeTypesError"
                  :can-manage="canManage"
                  @edit="openEditFeeType"
                  @toggle-status="toggleFeeTypeStatus"
                  @retry="() => void refetchFeeTypes()"
                />
              </TabsContent>

              <TabsContent value="packages">
                <FeePackagesTab
                  :fee-packages="feePackages"
                  :is-loading="feePackagesPending"
                  :is-error="feePackagesError"
                  :can-manage="canManage"
                  @edit="openEditFeePackage"
                  @toggle-status="toggleFeePackageStatus"
                  @retry="() => void refetchFeePackages()"
                />
              </TabsContent>

              <TabsContent value="concessions">
                <ConcessionsTab
                  :concessions="concessions"
                  :fee-types="feeTypes"
                  :payers-by-user-id="payersByUserId"
                  :is-loading="concessionsPending"
                  :is-error="concessionsError"
                  :can-manage="canManage"
                  @edit="openEditConcession"
                  @toggle-status="toggleConcessionStatus"
                  @retry="() => void refetchConcessions()"
                />
              </TabsContent>
            </CardContent>
          </Card>
        </Tabs>
      </CardContent>
      <CardFooter plain />
    </Card>

    <FeeTypeFormDialog
      v-model:open="feeTypeDialogOpen"
      :funds="funds"
      :accounts="accounts"
      :editing="editingFeeType"
      :submitting="
        createFeeTypeMutation.isPending.value ||
        updateFeeTypeMutation.isPending.value
      "
      :error-message="feeTypeFormError"
      @create="handleCreateFeeType"
      @update="handleUpdateFeeType"
    />

    <FeePackageFormDialog
      v-model:open="feePackageDialogOpen"
      :fee-types="feeTypes"
      :editing="editingFeePackage"
      :submitting="
        createFeePackageMutation.isPending.value ||
        updateFeePackageMutation.isPending.value
      "
      :error-message="feePackageFormError"
      @create="handleCreateFeePackage"
      @update="handleUpdateFeePackage"
    />

    <ConcessionFormDialog
      v-model:open="concessionDialogOpen"
      :fee-types="feeTypes"
      :students="students"
      :applicants="applicants"
      :payers-by-user-id="payersByUserId"
      :editing="editingConcession"
      :submitting="
        createConcessionMutation.isPending.value ||
        updateConcessionMutation.isPending.value
      "
      :error-message="concessionFormError"
      @create="handleCreateConcession"
      @update="handleUpdateConcession"
    />
  </div>
</template>
