<script setup lang="ts">
import { ref, watch } from 'vue'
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
import { Textarea } from '@mts241alikhlash/ui/textarea'
import { toast } from 'vue-sonner'
import {
  toDateInputValue,
  todayIsoDate,
} from '@/features/correspondence/outgoing/utils/hijriDate'
import { extractFirstFile } from '@/shared/api/imageUpload'
import {
  INCOMING_URGENCY_LABELS,
  incomingLetterFormSchema,
  validateArchiveUpload,
} from '../schemas/incomingSchemas'
import type {
  CreateIncomingLetterPayload,
  IncomingLetter,
  IncomingLetterUrgency,
  UpdateIncomingLetterPayload,
} from '../services/incomingService'

const props = withDefaults(
  defineProps<{
    open: boolean
    editing: IncomingLetter | null
    submitting?: boolean
    errorMessage?: string | null
    canUploadFile?: boolean
  }>(),
  {
    submitting: false,
    errorMessage: null,
    canUploadFile: true,
  },
)

const emit = defineEmits<{
  'update:open': [value: boolean]
  create: [payload: { data: CreateIncomingLetterPayload; file: File | null }]
  update: [
    payload: {
      id: string
      data: UpdateIncomingLetterPayload
      file: File | null
    },
  ]
}>()

const selectedFile = ref<File | null>(null)

function buildFormValues(letter: IncomingLetter | null) {
  return {
    originLetterNumber: letter?.originLetterNumber ?? '',
    senderName: letter?.senderName ?? '',
    letterDate: letter ? toDateInputValue(letter.letterDate) : todayIsoDate(),
    receivedDate: letter
      ? toDateInputValue(letter.receivedDate)
      : todayIsoDate(),
    subject: letter?.subject ?? '',
    urgency: letter?.urgency ?? 'NORMAL',
    summary: letter?.summary ?? '',
  }
}

const { handleSubmit, resetForm, values, setFieldValue } = useForm({
  validationSchema: incomingLetterFormSchema,
  initialValues: buildFormValues(props.editing),
})

watch(
  () => props.open,
  (isOpen) => {
    if (!isOpen) return
    selectedFile.value = null
    resetForm({ values: buildFormValues(props.editing) })
  },
  { immediate: true },
)

watch(
  () => props.editing?.id ?? null,
  (nextId, prevId) => {
    if (!props.open) return
    if (prevId === null && nextId !== null) return
    selectedFile.value = null
    resetForm({ values: buildFormValues(props.editing) })
  },
)

function handleUrgencyChange(value: AcceptableValue): void {
  if (value === 'NORMAL' || value === 'IMPORTANT' || value === 'URGENT') {
    setFieldValue('urgency', value)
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
  const payload = {
    originLetterNumber: form.originLetterNumber.trim(),
    senderName: form.senderName.trim(),
    letterDate: form.letterDate,
    receivedDate: form.receivedDate,
    subject: form.subject.trim(),
    urgency: form.urgency,
    summary: form.summary.trim() || null,
  }
  if (props.editing) {
    emit('update', {
      id: props.editing.id,
      data: payload,
      file: selectedFile.value,
    })
    return
  }
  emit('create', {
    data: payload,
    file: selectedFile.value,
  })
})

const URGENCY_OPTIONS = Object.entries(INCOMING_URGENCY_LABELS) as [
  IncomingLetterUrgency,
  string,
][]
</script>

<template>
  <Dialog
    :open="open"
    @update:open="emit('update:open', $event)"
  >
    <DialogContent
      size="xl"
      data-testid="incoming-form-dialog"
    >
      <DialogHeader standard>
        <DialogTitle>
          {{ editing ? 'Ubah Surat Masuk' : 'Catat Surat Masuk' }}
        </DialogTitle>
        <DialogDescription>
          Catat identitas surat masuk dan berkas scan opsional tanpa wajib
          mengisi disposisi terlebih dahulu.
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
            v-slot="{ componentField }"
            name="originLetterNumber"
            label="Nomor Surat Asal"
            required
          >
            <FormControl>
              <Input
                v-bind="componentField"
                name="originLetterNumber"
                class="tabular-nums"
                :disabled="submitting"
              />
            </FormControl>
          </FloatingField>

          <FloatingField
            v-slot="{ componentField }"
            name="senderName"
            label="Pengirim"
            required
          >
            <FormControl>
              <Input
                v-bind="componentField"
                name="senderName"
                :disabled="submitting"
              />
            </FormControl>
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
              @update:model-value="
                (val: string) => setFieldValue('letterDate', val)
              "
            />
          </FloatingLabelField>

          <FloatingLabelField
            label="Tanggal Terima"
            required
            floating
          >
            <DatePicker
              :model-value="values.receivedDate"
              allow-future-dates
              :disabled="submitting"
              @update:model-value="
                (val: string) => setFieldValue('receivedDate', val)
              "
            />
          </FloatingLabelField>

          <FloatingField
            v-slot="{ componentField }"
            name="subject"
            label="Perihal Surat"
            required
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
            v-slot="{ value }"
            name="urgency"
            label="Sifat Surat"
            required
          >
            <Select
              :model-value="value"
              :disabled="submitting"
              @update:model-value="handleUrgencyChange"
            >
              <FormControl>
                <SelectTrigger class="w-full">
                  <SelectValue />
                </SelectTrigger>
              </FormControl>
              <SelectContent>
                <SelectItem
                  v-for="[key, label] in URGENCY_OPTIONS"
                  :key="key"
                  :value="key"
                >
                  {{ label }}
                </SelectItem>
              </SelectContent>
            </Select>
          </FloatingField>

          <FloatingField
            v-slot="{ componentField }"
            name="summary"
            label="Ringkasan (Opsional)"
            always-float
            class="sm:col-span-2"
          >
            <FormControl>
              <Textarea
                v-bind="componentField"
                name="summary"
                rows="3"
                :disabled="submitting"
              />
            </FormControl>
          </FloatingField>

          <div
            v-if="canUploadFile"
            class="space-y-2 sm:col-span-2"
          >
            <Label>Berkas Scan PDF / Gambar (Opsional)</Label>
            <p
              v-if="editing?.fileOriginalName && !selectedFile"
              class="text-control text-muted-foreground"
            >
              Berkas saat ini:
              <span class="font-medium text-foreground">{{
                editing.fileOriginalName
              }}</span>
            </p>
            <FileDropzone
              accept=".pdf,.png,.jpg,.jpeg,.webp"
              aria-label="Unggah berkas scan surat masuk"
              placeholder="Klik atau tarik PDF/gambar scan ke sini"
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
            {{ submitting ? 'Menyimpan...' : 'Simpan' }}
          </Button>
        </DialogFooter>
      </form>
    </DialogContent>
  </Dialog>
</template>
