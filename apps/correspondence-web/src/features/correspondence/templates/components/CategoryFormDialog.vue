<script setup lang="ts">
import { useId, watch } from 'vue'
import { useForm } from 'vee-validate'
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@mts241alikhlash/ui/select'
import { Switch } from '@mts241alikhlash/ui/switch'
import { Textarea } from '@mts241alikhlash/ui/textarea'
import { LAYOUT_TYPE_LABELS } from '../config/placeholders'
import { categoryFormSchema } from '../schemas/templatesSchemas'
import type {
  CreateCategoryPayload,
  LetterCategory,
  LetterLayoutType,
  UpdateCategoryPayload,
} from '../services/templatesService'

const props = defineProps<{
  open: boolean
  editing: LetterCategory | null
  submitting?: boolean
  errorMessage?: string | null
}>()

const emit = defineEmits<{
  'update:open': [value: boolean]
  create: [payload: CreateCategoryPayload]
  update: [payload: { id: string; data: UpdateCategoryPayload }]
}>()

const activeSwitchId = useId()

const { handleSubmit, resetForm, values, setFieldValue } = useForm({
  validationSchema: categoryFormSchema,
  initialValues: {
    code: '',
    name: '',
    defaultLayout: 'FORMAL_LETTER' as LetterLayoutType,
    numberPattern: '',
    sequencePadding: 3,
    sortOrder: 0,
    description: '',
    isActive: true,
  },
})

watch(
  () => [props.open, props.editing] as const,
  ([isOpen, editing]) => {
    if (!isOpen) return
    resetForm({
      values: {
        code: editing?.code ?? '',
        name: editing?.name ?? '',
        defaultLayout: editing?.defaultLayout ?? 'FORMAL_LETTER',
        numberPattern: editing?.numberPattern ?? '',
        sequencePadding: editing?.sequencePadding ?? 3,
        sortOrder: editing?.sortOrder ?? 0,
        description: editing?.description ?? '',
        isActive: editing?.isActive ?? true,
      },
    })
  },
  { immediate: true },
)

const onSubmit = handleSubmit((form) => {
  const payload = {
    code: form.code.trim(),
    name: form.name.trim(),
    defaultLayout: form.defaultLayout,
    numberPattern: form.numberPattern.trim() || null,
    sequencePadding: Number(form.sequencePadding) || 3,
    sortOrder: Number(form.sortOrder) || 0,
    description: form.description.trim() || null,
    isActive: form.isActive,
  }
  if (props.editing) {
    emit('update', { id: props.editing.id, data: payload })
    return
  }
  emit('create', payload)
})
</script>

<template>
  <Dialog
    :open="open"
    @update:open="emit('update:open', $event)"
  >
    <DialogContent
      size="xl"
      data-testid="category-form-dialog"
    >
      <DialogHeader standard>
        <DialogTitle>
          {{ editing ? 'Ubah Kategori Surat' : 'Tambah Kategori Surat' }}
        </DialogTitle>
        <DialogDescription>
          Atur kode klasifikasi, tata letak bawaan, pola penomoran, dan status
          aktif kategori surat.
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
            name="code"
            label="Kode Klasifikasi"
            required
          >
            <FormControl>
              <Input
                v-bind="componentField"
                name="code"
                class="tabular-nums"
                :disabled="submitting"
              />
            </FormControl>
          </FloatingField>

          <FloatingField
            v-slot="{ componentField }"
            name="name"
            label="Nama Kategori"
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
            v-slot="{ value, handleChange }"
            name="defaultLayout"
            label="Tata Letak Default"
            required
          >
            <Select
              :model-value="value"
              :disabled="submitting"
              @update:model-value="handleChange"
            >
              <FormControl>
                <SelectTrigger class="w-full">
                  <SelectValue />
                </SelectTrigger>
              </FormControl>
              <SelectContent>
                <SelectItem
                  v-for="(label, key) in LAYOUT_TYPE_LABELS"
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
            name="sequencePadding"
            label="Jumlah Digit Urutan"
            required
          >
            <FormControl>
              <Input
                v-bind="componentField"
                name="sequencePadding"
                type="number"
                min="1"
                max="8"
                class="tabular-nums"
                :disabled="submitting"
              />
            </FormControl>
          </FloatingField>

          <FloatingField
            v-slot="{ componentField }"
            name="numberPattern"
            label="Override Pola Nomor (Opsional)"
          >
            <FormControl>
              <Input
                v-bind="componentField"
                name="numberPattern"
                class="tabular-nums"
                :disabled="submitting"
              />
            </FormControl>
          </FloatingField>

          <FloatingField
            v-slot="{ componentField }"
            name="sortOrder"
            label="Urutan Tampil"
          >
            <FormControl>
              <Input
                v-bind="componentField"
                name="sortOrder"
                type="number"
                min="0"
                max="9999"
                class="tabular-nums"
                :disabled="submitting"
              />
            </FormControl>
          </FloatingField>

          <FloatingField
            v-slot="{ componentField }"
            name="description"
            label="Keterangan (Opsional)"
            always-float
            class="sm:col-span-2"
          >
            <FormControl>
              <Textarea
                v-bind="componentField"
                name="description"
                rows="2"
                :disabled="submitting"
              />
            </FormControl>
          </FloatingField>

          <div
            class="flex items-center justify-between rounded-md border px-3 py-2 sm:col-span-2"
          >
            <div>
              <Label :for="activeSwitchId">Status Aktif</Label>
              <p class="text-control text-muted-foreground">
                Nonaktifkan jika kategori tidak lagi dipakai untuk surat baru.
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
