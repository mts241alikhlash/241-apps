<script setup lang="ts">
import { computed, onBeforeUnmount, ref, useId, watch } from 'vue'
import { useForm } from 'vee-validate'
import { ImageOff } from '@lucide/vue'
import { FileDropzone } from '@mts241alikhlash/ui'
import { Alert, AlertDescription } from '@mts241alikhlash/ui/alert'
import { Button } from '@mts241alikhlash/ui/button'
import {
  Dialog,
  DialogBody,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@mts241alikhlash/ui/dialog'
import { FloatingField, FormControl } from '@mts241alikhlash/ui/form'
import { Input } from '@mts241alikhlash/ui/input'
import { Label } from '@mts241alikhlash/ui/label'
import { Switch } from '@mts241alikhlash/ui/switch'
import { toast } from 'vue-sonner'
import { extractFirstFile, validateImageUpload } from '@/shared/api/imageUpload'
import { useAuthenticatedAsset } from '@/shared/api/useAuthenticatedAsset'
import { signerFormSchema } from '../schemas/settingsSchemas'
import {
  type CorrespondenceSigner,
  type CreateSignerPayload,
  settingsService,
  type UpdateSignerPayload,
} from '../services/settingsService'

const props = defineProps<{
  open: boolean
  editing: CorrespondenceSigner | null
  submitting?: boolean
  errorMessage?: string | null
}>()

const emit = defineEmits<{
  'update:open': [value: boolean]
  create: [payload: { data: CreateSignerPayload; signatureFile: File | null }]
  update: [
    payload: {
      id: string
      data: UpdateSignerPayload
      signatureFile: File | null
    },
  ]
}>()

const defaultSwitchId = useId()
const activeSwitchId = useId()

const pendingFile = ref<File | null>(null)
const pendingPreviewUrl = ref<string | null>(null)

function clearPendingFile(): void {
  if (pendingPreviewUrl.value) {
    URL.revokeObjectURL(pendingPreviewUrl.value)
    pendingPreviewUrl.value = null
  }
  pendingFile.value = null
}

onBeforeUnmount(() => {
  clearPendingFile()
})

const existingSignatureAsset = useAuthenticatedAsset(
  () => {
    const signer = props.editing
    if (!signer?.signatureStorageKey) {
      return Promise.resolve(null)
    }
    return settingsService.downloadSignatureOrNull(signer.id, true)
  },
  { immediate: false },
)

const activePreviewUrl = computed(
  () => pendingPreviewUrl.value ?? existingSignatureAsset.objectUrl.value,
)

const { handleSubmit, resetForm, values, setFieldValue } = useForm({
  validationSchema: signerFormSchema,
  initialValues: {
    name: '',
    title: '',
    nip: '',
    isDefault: false,
    isActive: true,
  },
})

watch(
  () => [props.open, props.editing] as const,
  ([isOpen, editing], prev) => {
    const wasOpen = prev?.[0] ?? false
    const prevEditing = prev?.[1] ?? null
    if (isOpen && wasOpen && prevEditing === null && editing !== null) {
      return
    }
    clearPendingFile()
    if (!isOpen) {
      existingSignatureAsset.clear()
      return
    }
    resetForm({
      values: {
        name: editing?.name ?? '',
        title: editing?.title ?? '',
        nip: editing?.nip ?? '',
        isDefault: editing?.isDefault ?? false,
        isActive: editing?.isActive ?? true,
      },
    })
    if (editing?.signatureStorageKey) {
      void existingSignatureAsset.reload()
    } else {
      existingSignatureAsset.clear()
    }
  },
  { immediate: true },
)

function handleSignatureSelect(event: Event): void {
  const file = extractFirstFile(event)
  if (!file) return
  const validationError = validateImageUpload(file)
  if (validationError) {
    toast.error(validationError)
    return
  }
  clearPendingFile()
  pendingFile.value = file
  if (typeof URL.createObjectURL === 'function') {
    pendingPreviewUrl.value = URL.createObjectURL(file)
  }
}

const onSubmit = handleSubmit((form) => {
  const payload = {
    name: form.name.trim(),
    title: form.title.trim(),
    nip: form.nip.trim() || null,
    isDefault: form.isDefault,
    isActive: form.isActive,
  }
  if (props.editing) {
    emit('update', {
      id: props.editing.id,
      data: payload,
      signatureFile: pendingFile.value,
    })
    return
  }
  emit('create', {
    data: payload,
    signatureFile: pendingFile.value,
  })
})
</script>

<template>
  <Dialog
    :open="open"
    @update:open="emit('update:open', $event)"
  >
    <DialogContent
      size="md"
      data-testid="signer-form-dialog"
    >
      <DialogHeader standard>
        <DialogTitle>
          {{ editing ? 'Ubah Penandatangan' : 'Tambah Penandatangan' }}
        </DialogTitle>
        <DialogDescription>
          Kelola data pejabat penandatangan dan gambar tanda tangan digital.
        </DialogDescription>
      </DialogHeader>

      <form
        class="flex min-h-0 flex-1 flex-col"
        @submit.prevent="onSubmit"
      >
        <DialogBody class="space-y-3">
          <Alert
            v-if="errorMessage"
            variant="destructive"
            role="alert"
          >
            <AlertDescription>{{ errorMessage }}</AlertDescription>
          </Alert>

          <FloatingField
            v-slot="{ componentField }"
            name="name"
            label="Nama Lengkap & Gelar"
            required
          >
            <FormControl>
              <Input
                v-bind="componentField"
                name="name"
                :disabled="submitting"
              />
            </FormControl>
          </FloatingField>

          <FloatingField
            v-slot="{ componentField }"
            name="title"
            label="Jabatan Tampil"
            required
          >
            <FormControl>
              <Input
                v-bind="componentField"
                name="title"
                :disabled="submitting"
              />
            </FormControl>
          </FloatingField>

          <FloatingField
            v-slot="{ componentField }"
            name="nip"
            label="NIP / NIY (Opsional)"
          >
            <FormControl>
              <Input
                v-bind="componentField"
                name="nip"
                class="tabular-nums"
                :disabled="submitting"
              />
            </FormControl>
          </FloatingField>

          <div
            class="flex items-center justify-between rounded-md border px-3 py-2"
          >
            <div>
              <Label :for="defaultSwitchId">Penandatangan Default</Label>
              <p class="text-control text-muted-foreground">
                Dipilih otomatis saat membuat surat keluar baru.
              </p>
            </div>
            <Switch
              :id="defaultSwitchId"
              :model-value="values.isDefault"
              :disabled="submitting"
              @update:model-value="
                (val: boolean) => setFieldValue('isDefault', val)
              "
            />
          </div>

          <div
            class="flex items-center justify-between rounded-md border px-3 py-2"
          >
            <div>
              <Label :for="activeSwitchId">Status Aktif</Label>
              <p class="text-control text-muted-foreground">
                Nonaktifkan jika pejabat sudah tidak menandatangani surat baru.
              </p>
            </div>
            <Switch
              :id="activeSwitchId"
              :model-value="values.isActive"
              :disabled="submitting"
              @update:model-value="
                (val: boolean) => setFieldValue('isActive', val)
              "
            />
          </div>

          <div class="space-y-2">
            <Label>Gambar Tanda Tangan (Opsional)</Label>
            <div
              class="flex h-24 items-center justify-center rounded-md border bg-muted/30 p-2"
            >
              <img
                v-if="activePreviewUrl"
                :src="activePreviewUrl"
                alt="Pratinjau tanda tangan"
                class="max-h-full max-w-full object-contain"
              />
              <div
                v-else
                class="flex flex-col items-center gap-1 text-muted-foreground"
              >
                <ImageOff
                  class="size-4"
                  aria-hidden="true"
                />
                <span class="text-control">Belum ada tanda tangan</span>
              </div>
            </div>
            <FileDropzone
              accept=".png,.jpg,.jpeg,.webp"
              aria-label="Unggah tanda tangan penandatangan"
              placeholder="Klik atau tarik gambar tanda tangan ke sini"
              hint="PNG transparan disarankan (maks 5 MB)"
              :file-name="pendingFile?.name ?? null"
              clearable
              :disabled="submitting"
              @change="handleSignatureSelect"
              @clear="clearPendingFile"
            />
          </div>
        </DialogBody>

        <DialogFooter
          standard
          class="justify-between"
        >
          <Button
            type="button"
            variant="outline"
            :disabled="submitting"
            @click="emit('update:open', false)"
          >
            Batal
          </Button>
          <Button
            type="submit"
            :disabled="submitting"
          >
            {{ submitting ? 'Menyimpan...' : 'Simpan' }}
          </Button>
        </DialogFooter>
      </form>
    </DialogContent>
  </Dialog>
</template>
