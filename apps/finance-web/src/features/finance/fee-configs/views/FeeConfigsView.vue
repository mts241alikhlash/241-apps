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
</script>

<template>
  <div class="space-y-4 px-4 pb-4 pt-1 sm:px-6 sm:pb-6 sm:pt-2">
    <Tabs v-model="activeTab">
      <TabsList>
        <TabsTrigger value="types">Jenis Biaya</TabsTrigger>
        <TabsTrigger value="packages">Paket Biaya PPDB</TabsTrigger>
        <TabsTrigger value="concessions">Keringanan Santri</TabsTrigger>
      </TabsList>

      <TabsContent
        value="types"
        class="pt-4"
      >
        <FeeTypesTab
          :fee-types="feeTypes"
          :funds="funds"
          :accounts="accounts"
          :is-loading="feeTypesPending"
          :is-error="feeTypesError"
          :can-manage="canManage"
          @add="openCreateFeeType"
          @edit="openEditFeeType"
          @toggle-status="toggleFeeTypeStatus"
          @retry="() => void refetchFeeTypes()"
        />
      </TabsContent>

      <TabsContent
        value="packages"
        class="pt-4"
      >
        <FeePackagesTab
          :fee-packages="feePackages"
          :is-loading="feePackagesPending"
          :is-error="feePackagesError"
          :can-manage="canManage"
          @add="openCreateFeePackage"
          @edit="openEditFeePackage"
          @toggle-status="toggleFeePackageStatus"
          @retry="() => void refetchFeePackages()"
        />
      </TabsContent>

      <TabsContent
        value="concessions"
        class="pt-4"
      >
        <ConcessionsTab
          :concessions="concessions"
          :fee-types="feeTypes"
          :payers-by-user-id="payersByUserId"
          :is-loading="concessionsPending"
          :is-error="concessionsError"
          :can-manage="canManage"
          @add="openCreateConcession"
          @edit="openEditConcession"
          @toggle-status="toggleConcessionStatus"
          @retry="() => void refetchConcessions()"
        />
      </TabsContent>
    </Tabs>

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
