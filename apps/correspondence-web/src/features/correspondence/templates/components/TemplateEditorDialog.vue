<script setup lang="ts">
import { computed, ref, useId, watch } from 'vue'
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
  type AcceptableValue,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@mts241alikhlash/ui/select'
import { Switch } from '@mts241alikhlash/ui/switch'
import {
  ENTITY_SOURCE_LABELS,
  LAYOUT_TYPE_LABELS,
  placeholdersForEntitySource,
} from '../config/placeholders'
import {
  createEmptyDecreeSections,
  decreeSectionsObjectSchema,
  sanitizeDecreeSections,
  templateFormSchema,
} from '../schemas/templatesSchemas'
import type {
  CreateTemplatePayload,
  DecreeSections,
  LetterCategory,
  LetterLayoutType,
  LetterTemplate,
  TemplateEntitySource,
  UpdateTemplatePayload,
} from '../services/templatesService'
import DecreeSectionsEditor from './DecreeSectionsEditor.vue'
import RichTextEditor from './RichTextEditor.vue'

const props = defineProps<{
  open: boolean
  categories: LetterCategory[]
  editing: LetterTemplate | null
  submitting?: boolean
  errorMessage?: string | null
}>()

const emit = defineEmits<{
  'update:open': [value: boolean]
  create: [payload: CreateTemplatePayload]
  update: [payload: { id: string; data: UpdateTemplatePayload }]
}>()

const recipientSwitchId = useId()
const basmalahSwitchId = useId()
const hijriSwitchId = useId()
const mottoSwitchId = useId()
const appendixSwitchId = useId()
const activeSwitchId = useId()

const bodyHtml = ref('<p></p>')
const defaultRecipientHtml = ref('')
const appendixHtml = ref('')
const decreeSections = ref<DecreeSections>(createEmptyDecreeSections())
const sectionError = ref<string | null>(null)

const categoryOptions = computed(() =>
  props.categories.filter(
    (cat) => cat.isActive || cat.id === props.editing?.categoryId,
  ),
)

const { handleSubmit, resetForm, values, setFieldValue } = useForm({
  validationSchema: templateFormSchema,
  initialValues: {
    categoryId: '',
    name: '',
    layoutType: 'FORMAL_LETTER' as LetterLayoutType,
    entitySource: 'NONE' as TemplateEntitySource,
    defaultSubject: '',
    defaultAttachmentLabel: '-',
    showRecipientBlock: true,
    showBasmalah: false,
    showHijriDate: true,
    showClosingMotto: true,
    hasAppendix: false,
    appendixTitle: '',
    isActive: true,
  },
})

const activePlaceholders = computed(() =>
  placeholdersForEntitySource(values.entitySource),
)

const combinedError = computed(() => sectionError.value ?? props.errorMessage)

watch(
  () => [props.open, props.editing] as const,
  ([isOpen, editing]) => {
    if (!isOpen) return
    sectionError.value = null
    const defaultCategory = categoryOptions.value[0]
    resetForm({
      values: {
        categoryId: editing?.categoryId ?? defaultCategory?.id ?? '',
        name: editing?.name ?? '',
        layoutType:
          editing?.layoutType ??
          defaultCategory?.defaultLayout ??
          'FORMAL_LETTER',
        entitySource: editing?.entitySource ?? 'NONE',
        defaultSubject: editing?.defaultSubject ?? '',
        defaultAttachmentLabel: editing?.defaultAttachmentLabel ?? '-',
        showRecipientBlock: editing?.showRecipientBlock ?? true,
        showBasmalah: editing?.showBasmalah ?? false,
        showHijriDate: editing?.showHijriDate ?? true,
        showClosingMotto: editing?.showClosingMotto ?? true,
        hasAppendix: editing?.hasAppendix ?? false,
        appendixTitle: editing?.appendixTitle ?? '',
        isActive: editing?.isActive ?? true,
      },
    })
    bodyHtml.value = editing?.bodyHtml ?? '<p></p>'
    defaultRecipientHtml.value = editing?.defaultRecipientHtml ?? ''
    appendixHtml.value = editing?.appendixHtml ?? ''
    decreeSections.value = editing?.decreeSections
      ? {
          headerTitle: editing.decreeSections.headerTitle,
          aboutTitle: editing.decreeSections.aboutTitle,
          considering: [...editing.decreeSections.considering],
          recalling: [...editing.decreeSections.recalling],
          noticing: [...editing.decreeSections.noticing],
          decisions: editing.decreeSections.decisions.map((item) => ({
            ...item,
          })),
          copies: [...editing.decreeSections.copies],
        }
      : createEmptyDecreeSections()
  },
  { immediate: true },
)

function handleCategoryChange(value: AcceptableValue): void {
  if (typeof value !== 'string') return
  setFieldValue('categoryId', value)
  if (!props.editing) {
    const selected = props.categories.find((cat) => cat.id === value)
    if (selected) {
      setFieldValue('layoutType', selected.defaultLayout)
    }
  }
}

const onSubmit = handleSubmit((form) => {
  sectionError.value = null

  let nextDecreeSections: DecreeSections | null = null
  if (form.layoutType === 'DECREE') {
    const cleaned = sanitizeDecreeSections(decreeSections.value)
    const parsed = decreeSectionsObjectSchema.safeParse(cleaned)
    if (!parsed.success) {
      sectionError.value =
        parsed.error.issues[0]?.message ?? 'Struktur SK belum lengkap.'
      return
    }
    nextDecreeSections = parsed.data
  }

  const payload = {
    categoryId: form.categoryId,
    name: form.name.trim(),
    layoutType: form.layoutType,
    entitySource: form.entitySource,
    defaultSubject: form.defaultSubject.trim(),
    defaultAttachmentLabel: form.defaultAttachmentLabel.trim() || '-',
    showRecipientBlock:
      form.layoutType === 'FORMAL_LETTER' ? form.showRecipientBlock : false,
    defaultRecipientHtml:
      form.layoutType === 'FORMAL_LETTER' && form.showRecipientBlock
        ? defaultRecipientHtml.value || null
        : null,
    showBasmalah: form.showBasmalah,
    showHijriDate: form.showHijriDate,
    showClosingMotto: form.showClosingMotto,
    bodyHtml: form.layoutType === 'FORMAL_LETTER' ? bodyHtml.value : '<p></p>',
    decreeSections: nextDecreeSections,
    hasAppendix: form.hasAppendix,
    appendixTitle: form.hasAppendix ? form.appendixTitle.trim() || null : null,
    appendixHtml: form.hasAppendix ? appendixHtml.value || null : null,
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
      data-testid="template-editor-dialog"
    >
      <DialogHeader standard>
        <DialogTitle>
          {{ editing ? 'Ubah Template Surat' : 'Tambah Template Surat' }}
        </DialogTitle>
        <DialogDescription>
          Atur kategori, tata letak, placeholder entitas, redaksi isi surat,
          serta lampiran opsional template.
        </DialogDescription>
      </DialogHeader>

      <form
        class="flex min-h-0 flex-1 flex-col"
        @submit.prevent="onSubmit"
      >
        <DialogBody class="space-y-4">
          <Alert
            v-if="combinedError"
            variant="destructive"
            role="alert"
          >
            <AlertDescription>{{ combinedError }}</AlertDescription>
          </Alert>

          <div class="grid gap-4 sm:grid-cols-2">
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
                    v-for="cat in categoryOptions"
                    :key="cat.id"
                    :value="cat.id"
                  >
                    {{ cat.code }} — {{ cat.name }}
                  </SelectItem>
                </SelectContent>
              </Select>
            </FloatingField>

            <FloatingField
              v-slot="{ componentField }"
              name="name"
              label="Nama Template"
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
              name="layoutType"
              label="Tata Letak Surat"
              required
            >
              <Select
                :model-value="value"
                :disabled="submitting"
                @update:model-value="handleChange"
              >
                <FormControl>
                  <SelectTrigger
                    class="w-full"
                    data-testid="template-layout-select"
                  >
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
              v-slot="{ value, handleChange }"
              name="entitySource"
              label="Sumber Data SIAKAD"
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
                    v-for="(label, key) in ENTITY_SOURCE_LABELS"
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
              name="defaultSubject"
              label="Perihal Default"
              required
            >
              <FormControl>
                <Input
                  v-bind="componentField"
                  name="defaultSubject"
                  :disabled="submitting"
                />
              </FormControl>
            </FloatingField>

            <FloatingField
              v-slot="{ componentField }"
              name="defaultAttachmentLabel"
              label="Label Lampiran Default"
              required
            >
              <FormControl>
                <Input
                  v-bind="componentField"
                  name="defaultAttachmentLabel"
                  :disabled="submitting"
                />
              </FormControl>
            </FloatingField>
          </div>

          <div class="grid gap-3 sm:grid-cols-2">
            <div
              v-if="values.layoutType === 'FORMAL_LETTER'"
              class="flex items-center justify-between rounded-md border px-3 py-2"
            >
              <Label :for="recipientSwitchId">Tampilkan Blok Kepada Yth.</Label>
              <Switch
                :id="recipientSwitchId"
                :model-value="values.showRecipientBlock"
                :disabled="submitting"
                @update:model-value="
                  (val: boolean) => setFieldValue('showRecipientBlock', val)
                "
              />
            </div>

            <div
              class="flex items-center justify-between rounded-md border px-3 py-2"
            >
              <Label :for="basmalahSwitchId">Tampilkan Basmalah</Label>
              <Switch
                :id="basmalahSwitchId"
                :model-value="values.showBasmalah"
                :disabled="submitting"
                @update:model-value="
                  (val: boolean) => setFieldValue('showBasmalah', val)
                "
              />
            </div>

            <div
              class="flex items-center justify-between rounded-md border px-3 py-2"
            >
              <Label :for="hijriSwitchId">Tampilkan Tanggal Hijriah</Label>
              <Switch
                :id="hijriSwitchId"
                :model-value="values.showHijriDate"
                :disabled="submitting"
                @update:model-value="
                  (val: boolean) => setFieldValue('showHijriDate', val)
                "
              />
            </div>

            <div
              class="flex items-center justify-between rounded-md border px-3 py-2"
            >
              <Label :for="mottoSwitchId">Tampilkan Motto Penutup Persis</Label>
              <Switch
                :id="mottoSwitchId"
                :model-value="values.showClosingMotto"
                :disabled="submitting"
                @update:model-value="
                  (val: boolean) => setFieldValue('showClosingMotto', val)
                "
              />
            </div>

            <div
              class="flex items-center justify-between rounded-md border px-3 py-2"
            >
              <Label :for="appendixSwitchId">Sertakan Halaman Lampiran</Label>
              <Switch
                :id="appendixSwitchId"
                :model-value="values.hasAppendix"
                :disabled="submitting"
                @update:model-value="
                  (val: boolean) => setFieldValue('hasAppendix', val)
                "
              />
            </div>

            <div
              class="flex items-center justify-between rounded-md border px-3 py-2"
            >
              <Label :for="activeSwitchId">Status Aktif</Label>
              <Switch
                :id="activeSwitchId"
                :model-value="values.isActive"
                :disabled="submitting"
                @update:model-value="
                  (val: boolean) => setFieldValue('isActive', val)
                "
              />
            </div>
          </div>

          <div
            v-if="
              values.layoutType === 'FORMAL_LETTER' && values.showRecipientBlock
            "
            class="space-y-2"
          >
            <Label>Blok Tujuan Default (Opsional)</Label>
            <RichTextEditor
              v-model="defaultRecipientHtml"
              label="Blok Tujuan Default"
              min-height-class="min-h-20"
              :placeholders="activePlaceholders"
              :disabled="submitting"
            />
          </div>

          <div
            v-if="values.layoutType === 'FORMAL_LETTER'"
            class="space-y-2"
          >
            <Label>Isi Template Surat</Label>
            <RichTextEditor
              v-model="bodyHtml"
              label="Isi Template Surat"
              :placeholders="activePlaceholders"
              :disabled="submitting"
            />
          </div>

          <div
            v-else
            class="space-y-2"
          >
            <Label>Struktur Surat Keputusan (SK)</Label>
            <DecreeSectionsEditor
              v-model="decreeSections"
              :placeholders="activePlaceholders"
              :disabled="submitting"
            />
          </div>

          <div
            v-if="values.hasAppendix"
            class="space-y-3 rounded-md border p-3"
          >
            <FloatingField
              v-slot="{ componentField }"
              name="appendixTitle"
              label="Judul Halaman Lampiran"
            >
              <FormControl>
                <Input
                  v-bind="componentField"
                  name="appendixTitle"
                  :disabled="submitting"
                />
              </FormControl>
            </FloatingField>

            <div class="space-y-2">
              <Label>Isi Lampiran Default</Label>
              <RichTextEditor
                v-model="appendixHtml"
                label="Isi Lampiran Default"
                :placeholders="activePlaceholders"
                :disabled="submitting"
              />
            </div>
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
