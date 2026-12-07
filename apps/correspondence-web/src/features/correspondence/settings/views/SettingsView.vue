<script setup lang="ts">
import { ref } from 'vue'
import { toast } from 'vue-sonner'
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from '@mts241alikhlash/ui/tabs'
import { extractCorrespondenceError } from '@/shared/api/errorMessage'
import LetterheadSettingsTab from '../components/LetterheadSettingsTab.vue'
import SignerFormDialog from '../components/SignerFormDialog.vue'
import SignersSettingsTab from '../components/SignersSettingsTab.vue'
import { useCorrespondenceSettings } from '../composables/useCorrespondenceSettings'
import type {
  CorrespondenceSigner,
  CreateSignerPayload,
  SettingAssetSlot,
  UpdateSettingPayload,
  UpdateSignerPayload,
} from '../services/settingsService'

const {
  canManage,
  setting,
  settingPending,
  settingError,
  refetchSetting,
  signers,
  signersPending,
  signersError,
  refetchSigners,
  assetUrls,
  uploadingSlot,
  updateSettingMutation,
  uploadAssetMutation,
  createSignerMutation,
  updateSignerMutation,
  deleteSignerMutation,
} = useCorrespondenceSettings()

const activeTab = ref('letterhead')

const signerDialogOpen = ref(false)
const editingSigner = ref<CorrespondenceSigner | null>(null)
const signerError = ref<string | null>(null)

function handleSaveSetting(payload: UpdateSettingPayload): void {
  updateSettingMutation.mutate(payload)
}

function handleUploadAsset(payload: {
  slot: SettingAssetSlot
  file: File
}): void {
  uploadAssetMutation.mutate(payload)
}

function openCreateSigner(): void {
  editingSigner.value = null
  signerError.value = null
  signerDialogOpen.value = true
}

function openEditSigner(signer: CorrespondenceSigner): void {
  editingSigner.value = signer
  signerError.value = null
  signerDialogOpen.value = true
}

async function handleCreateSigner(payload: {
  data: CreateSignerPayload
  signatureFile: File | null
}): Promise<void> {
  signerError.value = null
  try {
    const result = await createSignerMutation.mutateAsync({
      payload: payload.data,
      signatureFile: payload.signatureFile,
    })
    if (result.uploadError) {
      const message = extractCorrespondenceError(
        result.uploadError,
        'Penandatangan berhasil ditambahkan, tetapi unggah tanda tangan gagal. Klik Simpan untuk mengunggah ulang.',
      )
      editingSigner.value = result.signer
      signerError.value = message
      ;(toast.warning ?? toast.error)(message)
      return
    }
    signerDialogOpen.value = false
  } catch (error: unknown) {
    signerError.value = extractCorrespondenceError(
      error,
      'Gagal menambahkan penandatangan.',
    )
  }
}

async function handleUpdateSigner(payload: {
  id: string
  data: UpdateSignerPayload
  signatureFile: File | null
}): Promise<void> {
  signerError.value = null
  try {
    await updateSignerMutation.mutateAsync({
      id: payload.id,
      payload: payload.data,
      signatureFile: payload.signatureFile,
    })
    signerDialogOpen.value = false
  } catch (error: unknown) {
    signerError.value = extractCorrespondenceError(
      error,
      'Gagal memperbarui penandatangan.',
    )
  }
}

function handleSetDefaultSigner(signer: CorrespondenceSigner): void {
  updateSignerMutation.mutate(
    {
      id: signer.id,
      payload: { isDefault: true },
    },
    {
      onError: (error: unknown) => {
        toast.error(
          extractCorrespondenceError(
            error,
            'Gagal menjadikan penandatangan default.',
          ),
        )
      },
    },
  )
}

function handleToggleSignerActive(signer: CorrespondenceSigner): void {
  updateSignerMutation.mutate(
    {
      id: signer.id,
      payload: { isActive: !signer.isActive },
    },
    {
      onError: (error: unknown) => {
        toast.error(
          extractCorrespondenceError(
            error,
            'Gagal mengubah status penandatangan.',
          ),
        )
      },
    },
  )
}
</script>

<template>
  <div class="space-y-4 px-4 pb-4 pt-1 sm:px-6 sm:pb-6 sm:pt-2">
    <Tabs v-model="activeTab">
      <TabsList>
        <TabsTrigger
          value="letterhead"
          data-testid="tab-letterhead"
        >
          Pengaturan Kop &amp; Yayasan
        </TabsTrigger>
        <TabsTrigger
          value="signers"
          data-testid="tab-signers"
        >
          Penandatangan
        </TabsTrigger>
      </TabsList>

      <TabsContent
        value="letterhead"
        class="pt-4"
      >
        <LetterheadSettingsTab
          :setting="setting"
          :is-loading="settingPending"
          :is-error="settingError"
          :can-manage="canManage"
          :saving="updateSettingMutation.isPending.value"
          :uploading-slot="uploadingSlot"
          :asset-urls="assetUrls"
          @save="handleSaveSetting"
          @upload-asset="handleUploadAsset"
          @retry="() => void refetchSetting()"
        />
      </TabsContent>

      <TabsContent
        value="signers"
        class="pt-4"
      >
        <SignersSettingsTab
          :signers="signers"
          :is-loading="signersPending"
          :is-error="signersError"
          :can-manage="canManage"
          :delete-signer="
            (signer) => deleteSignerMutation.mutateAsync(signer.id)
          "
          @add="openCreateSigner"
          @edit="openEditSigner"
          @set-default="handleSetDefaultSigner"
          @toggle-active="handleToggleSignerActive"
          @retry="() => void refetchSigners()"
        />
      </TabsContent>
    </Tabs>

    <SignerFormDialog
      v-model:open="signerDialogOpen"
      :editing="editingSigner"
      :submitting="
        createSignerMutation.isPending.value ||
        updateSignerMutation.isPending.value
      "
      :error-message="signerError"
      @create="handleCreateSigner"
      @update="handleUpdateSigner"
    />
  </div>
</template>
