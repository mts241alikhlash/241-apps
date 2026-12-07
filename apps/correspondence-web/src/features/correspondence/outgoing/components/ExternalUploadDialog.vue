<script setup lang="ts">
import { computed, ref, useId, watch } from 'vue'
import { useForm } from 'vee-validate'
import { FileDropzone } from '@mts241alikhlash/ui'
import { DatePicker } from '@mts241alikhlash/ui'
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
import {
  FloatingField,
  FloatingLabelField,
  FormControl,
} from '@mts241alikhlash/ui/form'
import { Input } from '@mts241alikhlash/ui/input'
import { Label } from '@mts241alikhlash/ui/label'
import {
  type AcceptableValue,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@mts241alikhlash/ui/select'
import { Switch } from '@mts241alikhlash/ui/switch'
import { Textarea } from '@mts241alikhlash/ui/textarea'
import { toast } from 'vue-sonner'
import type { LetterCategory } from '@/features/correspondence/templates/services/templatesService'
import { extractFirstFile } from '@/shared/api/imageUpload'
import {
  externalUploadSchema,
  validateArchiveUpload,
} from '../schemas/outgoingSchemas'
import type { CreateOutgoingLetterPayload } from '../services/outgoingService'
import { todayIsoDate } from '../utils/hijriDate'

const props = defineProps<{
  open: boolean
  categories: LetterCategory[]
  defaultCity: string
  submitting?: boolean
  errorMessage?: string | null
}>()

const emit = defineEmits<{
  'update:open': [value: boolean]
  submit: [
    payload: {
      data: CreateOutgoingLetterPayload
      archiveFile: File | null
    },
  ]
}>()

const issueSwitchId = useId()
const selectedFile = ref<File | null>(null)
const activeCategories = computed(() =>
  props.categories.filter((cat) => cat.isActive),
)

const { handleSubmit, resetForm, values, setFieldValue } = useForm({
  validationSchema: externalUploadSchema,
  initialValues: {
    categoryId: '',
    letterDate: todayIsoDate(),
    city: props.defaultCity || 'Bandung',
    subject: '',
    recipientSummary: '',
    notes: '',
    issueImmediately: true,
  },
})

watch(
  () => props.open,
  (isOpen) => {
    if (!isOpen) return
    selectedFile.value = null
    resetForm({
      values: {
        categoryId: activeCategories.value[0]?.id ?? '',
        letterDate: todayIsoDate(),
        city: props.defaultCity || 'Bandung',
        subject: '',
        recipientSummary: '',
        notes: '',
        issueImmediately: true,
      },
    })
  },
  { immediate: true },
)

function handleCategoryChange(value: AcceptableValue): void {
  if (typeof value === 'string') {
    setFieldValue('categoryId', value)
  }
}

function handleFileSelect(event: Event): void {
  const file = extractFirstFile(event)
  if (!file) return
  const validationError = validateArchiveUpload(file)
  if (validationError) {
    toast.error(validationError)
    return
  }
  selectedFile.value = file
}

const onSubmit = handleSubmit((form) => {
  emit('submit', {
    data: {
      categoryId: form.categoryId,
      mode: 'EXTERNAL_UPLOAD',
      layoutType: 'FORMAL_LETTER',
      letterDate: form.letterDate,
      city: form.city.trim(),
      subject: form.subject.trim(),
      recipientSummary: form.recipientSummary.trim() || null,
      attachmentLabel: '-',
      showRecipientBlock: false,
      showBasmalah: false,
      showHijriDate: true,
      showClosingMotto: false,
      hasAppendix: false,
      useDigitalSignature: false,
      useDigitalStamp: false,
      notes: form.notes.trim() || null,
      issueImmediately: form.issueImmediately,
    },
    archiveFile: selectedFile.value,
  })
})
</script>

<template>
  <Dialog
    :open="open"
    @update:open="emit('update:open', $event)"
  >
    <DialogContent
      size="xl"
      data-testid="external-upload-dialog"
    >
      <DialogHeader standard>
        <DialogTitle>Arsip Surat Keluar Eksternal</DialogTitle>
        <DialogDescription>
          Catat surat keluar yang dibuat di luar aplikasi beserta berkas scan
          PDF atau gambar arsipnya.
        </DialogDescription>
      </DialogHeader>

      <form
        class="flex min-h-0 flex-1 flex-col"
        @submit.prevent="onSubmit"
      >
        <DialogBody class="grid gap-4 sm:grid-cols-2">
          <Alert
            v-if="errorMessage"
            variant="destructive"
            role="alert"
            class="sm:col-span-2"
          >
            <AlertDescription>{{ errorMessage }}</AlertDescription>
          </Alert>

          <FloatingField
            v-slot="{ value }"
            name="categoryId"
            label="Kategori Surat"
            required
          >
            <Select
              :model-value="value"
              :disabled="submitting"
              @update:model-value="handleCategoryChange"
            >
              <FormControl>
                <SelectTrigger class="w-full">
                  <SelectValue placeholder="Pilih kategori" />
                </SelectTrigger>
              </FormControl>
              <SelectContent>
                <SelectItem
                  v-for="cat in activeCategories"
                  :key="cat.id"
                  :value="cat.id"
                >
                  {{ cat.code }} — {{ cat.name }}
                </SelectItem>
              </SelectContent>
            </Select>
          </FloatingField>

          <FloatingLabelField
            label="Tanggal Surat"
            required
            floating
          >
            <DatePicker
              :model-value="values.letterDate"
              allow-future-dates
              :disabled="submitting"
              @update:model-value="(val) => setFieldValue('letterDate', val)"
            />
          </FloatingLabelField>

          <FloatingField
            v-slot="{ componentField }"
            name="subject"
            label="Perihal Surat"
            required
            class="sm:col-span-2"
          >
            <FormControl>
              <Input
                v-bind="componentField"
                name="subject"
                :disabled="submitting"
              />
            </FormControl>
          </FloatingField>

          <FloatingField
            v-slot="{ componentField }"
            name="recipientSummary"
            label="Ringkasan Tujuan (Opsional)"
          >
            <FormControl>
              <Input
                v-bind="componentField"
                name="recipientSummary"
                :disabled="submitting"
              />
            </FormControl>
          </FloatingField>

          <FloatingField
            v-slot="{ componentField }"
            name="city"
            label="Kota"
            required
          >
            <FormControl>
              <Input
                v-bind="componentField"
                name="city"
                :disabled="submitting"
              />
            </FormControl>
          </FloatingField>

          <FloatingField
            v-slot="{ componentField }"
            name="notes"
            label="Catatan (Opsional)"
            always-float
            class="sm:col-span-2"
          >
            <FormControl>
              <Textarea
                v-bind="componentField"
                name="notes"
                rows="2"
                :disabled="submitting"
              />
            </FormControl>
          </FloatingField>

          <div
            class="flex items-center justify-between rounded-md border px-3 py-2 sm:col-span-2"
          >
            <div>
              <Label :for="issueSwitchId">Langsung Terbitkan Nomor</Label>
              <p class="text-control text-muted-foreground">
                Alokasikan nomor resmi secara otomatis saat arsip disimpan.
              </p>
            </div>
            <Switch
              :id="issueSwitchId"
              :model-value="values.issueImmediately"
              :disabled="submitting"
              @update:model-value="
                (val: boolean) => setFieldValue('issueImmediately', val)
              "
            />
          </div>

          <div class="space-y-2 sm:col-span-2">
            <Label>Berkas Scan PDF / Gambar (Opsional)</Label>
            <FileDropzone
              accept=".pdf,.png,.jpg,.jpeg,.webp"
              aria-label="Unggah berkas arsip surat eksternal"
              placeholder="Klik atau tarik PDF/gambar arsip ke sini"
              hint="PDF, PNG, JPG, atau WebP (maks 5 MB)"
              :file-name="selectedFile?.name ?? null"
              clearable
              :disabled="submitting"
              @change="handleFileSelect"
              @clear="selectedFile = null"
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
            {{ submitting ? 'Menyimpan...' : 'Simpan Arsip' }}
          </Button>
        </DialogFooter>
      </form>
    </DialogContent>
  </Dialog>
</template>
