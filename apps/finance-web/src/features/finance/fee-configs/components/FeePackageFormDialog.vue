<script setup lang="ts">
import { computed, useId, watch } from 'vue'
import { useFieldArray, useForm } from 'vee-validate'
import { Plus, Trash2 } from '@lucide/vue'
import { AppCombobox, FormattedNumberInput } from '@mts241alikhlash/ui'
import { Alert, AlertDescription } from '@mts241alikhlash/ui/alert'
import { Button } from '@mts241alikhlash/ui/button'
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from '@mts241alikhlash/ui/card'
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@mts241alikhlash/ui/select'
import { Textarea } from '@mts241alikhlash/ui/textarea'
import { formatRupiah } from '../../shared/format'
import type {
  CreateFeePackagePayload,
  FeePackageItem,
  FeeTypeItem,
  UpdateFeePackagePayload,
} from '../../shared/types'
import {
  type FeePackageDraftItem,
  feePackageFormSchema,
} from '../schemas/feeConfigSchemas'

const props = defineProps<{
  open: boolean
  feeTypes: FeeTypeItem[]
  editing: FeePackageItem | null
  submitting?: boolean
  errorMessage?: string | null
}>()

const emit = defineEmits<{
  'update:open': [value: boolean]
  create: [payload: CreateFeePackagePayload]
  update: [payload: { id: string; data: UpdateFeePackagePayload }]
}>()

const switchId = useId()

const feeTypeById = computed(
  () => new Map(props.feeTypes.map((ft) => [ft.id, ft])),
)

const activeFeeTypeOptions = computed(() => {
  const editingIds = new Set(
    props.editing?.items.map((item) => item.feeTypeId) ?? [],
  )
  return props.feeTypes
    .filter((ft) => ft.isActive || editingIds.has(ft.id))
    .map((ft) => ({
      value: ft.id,
      label: `${ft.code} - ${ft.name}`,
    }))
})

function emptyItem(): FeePackageDraftItem {
  return { feeTypeId: '', amount: 0 }
}

const { handleSubmit, resetForm, values, errors, setFieldValue } = useForm({
  validationSchema: feePackageFormSchema,
  initialValues: {
    code: '',
    name: '',
    description: '',
    maxInstallmentSemesters: 1,
    isActive: true,
    items: [emptyItem()],
  },
})

const itemArray = useFieldArray<FeePackageDraftItem>('items')

watch(
  () => [props.open, props.editing] as const,
  ([isOpen, editing]) => {
    if (!isOpen) return
    const items = editing?.items.length
      ? [...editing.items]
          .sort((a, b) => a.sortOrder - b.sortOrder)
          .map((item) => ({
            feeTypeId: item.feeTypeId,
            amount: item.amount,
          }))
      : [emptyItem()]

    resetForm({
      values: {
        code: editing?.code ?? '',
        name: editing?.name ?? '',
        description: editing?.description ?? '',
        maxInstallmentSemesters: editing?.maxInstallmentSemesters ?? 1,
        isActive: editing?.isActive ?? true,
        items,
      },
    })
  },
  { immediate: true },
)

const totalAmount = computed(() =>
  (values.items ?? []).reduce(
    (sum, item) => sum + (Number(item.amount) || 0),
    0,
  ),
)

function handleSelectFeeType(
  index: number,
  feeTypeId: string,
  apply: (value: string) => void,
) {
  apply(feeTypeId)
  const selected = feeTypeById.value.get(feeTypeId)
  const currentAmount = Number(values.items?.[index]?.amount) || 0
  if (selected && selected.defaultAmount > 0 && currentAmount === 0) {
    itemArray.update(index, { feeTypeId, amount: selected.defaultAmount })
  }
}

const onSubmit = handleSubmit((form) => {
  const payload = {
    code: form.code.trim(),
    name: form.name.trim(),
    description: form.description?.trim() || null,
    maxInstallmentSemesters: form.maxInstallmentSemesters,
    isActive: form.isActive,
    items: form.items.map((item, index) => ({
      feeTypeId: item.feeTypeId,
      amount: Number(item.amount),
      sortOrder: index,
    })),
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
      data-testid="fee-package-form-dialog"
      @open-auto-focus.prevent
    >
      <DialogHeader standard>
        <DialogTitle>
          {{ editing ? 'Ubah Paket Biaya PPDB' : 'Tambah Paket Biaya PPDB' }}
        </DialogTitle>
        <DialogDescription>
          Gabungkan beberapa jenis biaya dalam satu paket beserta batas maksimal
          cicilan semester.
        </DialogDescription>
      </DialogHeader>

      <form
        class="flex min-h-0 flex-1 flex-col"
        @submit.prevent="onSubmit"
      >
        <DialogBody class="space-y-4">
          <Alert
            v-if="errorMessage"
            variant="destructive"
            role="alert"
          >
            <AlertDescription>{{ errorMessage }}</AlertDescription>
          </Alert>

          <div class="grid gap-4 sm:grid-cols-2">
            <FloatingField
              v-slot="{ componentField }"
              name="code"
              label="Kode Paket"
              required
            >
              <FormControl>
                <Input
                  v-bind="componentField"
                  name="code"
                  :disabled="submitting"
                />
              </FormControl>
            </FloatingField>

            <FloatingField
              v-slot="{ componentField }"
              name="name"
              label="Nama Paket"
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
              name="maxInstallmentSemesters"
              label="Maksimal Cicilan"
              required
              always-float
            >
              <FormControl>
                <FormattedNumberInput
                  :model-value="value"
                  suffix=" semester"
                  numeric
                  :max-digits="2"
                  :disabled="submitting"
                  data-testid="fee-package-max-semesters-input"
                  @update:model-value="handleChange"
                />
              </FormControl>
            </FloatingField>

            <FloatingLabelField
              label="Status"
              :for="switchId"
              floating
            >
              <Select
                :model-value="values.isActive ? 'ACTIVE' : 'INACTIVE'"
                :disabled="submitting"
                @update:model-value="
                  (val) => setFieldValue('isActive', val === 'ACTIVE')
                "
              >
                <SelectTrigger
                  :id="switchId"
                  class="w-full"
                >
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="ACTIVE">Aktif</SelectItem>
                  <SelectItem value="INACTIVE">Nonaktif</SelectItem>
                </SelectContent>
              </Select>
            </FloatingLabelField>

            <FloatingField
              v-slot="{ componentField }"
              name="description"
              label="Deskripsi Paket"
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
          </div>

          <Card gap="none">
            <CardHeader standard>
              <CardTitle size="md">Komponen Biaya</CardTitle>
              <Button
                type="button"
                class="shrink-0"
                :disabled="submitting"
                data-testid="add-package-item-button"
                @click="itemArray.push(emptyItem())"
              >
                <Plus aria-hidden="true" />
                Tambah
              </Button>
            </CardHeader>

            <CardContent
              variant="standard"
              class="space-y-3"
            >
              <div
                v-for="(field, index) in itemArray.fields.value"
                :key="field.key"
                class="grid gap-3 rounded-md border p-3 sm:grid-cols-12 sm:items-end"
              >
                <FloatingField
                  v-slot="{ value, handleChange }"
                  :name="`items[${index}].feeTypeId`"
                  label="Jenis Biaya"
                  required
                  always-float
                  class="sm:col-span-7"
                >
                  <FormControl>
                    <AppCombobox
                      :model-value="value"
                      :options="activeFeeTypeOptions"
                      :disabled="submitting"
                      placeholder="Pilih jenis biaya"
                      :data-testid="`package-item-fee-type-${index}`"
                      @update:model-value="
                        (val) =>
                          handleSelectFeeType(
                            index,
                            String(val ?? ''),
                            handleChange,
                          )
                      "
                    />
                  </FormControl>
                </FloatingField>

                <FloatingField
                  v-slot="{ value, handleChange }"
                  :name="`items[${index}].amount`"
                  label="Nominal"
                  required
                  always-float
                  class="sm:col-span-4"
                >
                  <FormControl>
                    <FormattedNumberInput
                      :model-value="value"
                      prefix="Rp "
                      thousands
                      numeric
                      :disabled="submitting"
                      :data-testid="`package-item-amount-${index}`"
                      @update:model-value="handleChange"
                    />
                  </FormControl>
                </FloatingField>

                <div class="flex justify-end sm:col-span-1">
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    :disabled="itemArray.fields.value.length <= 1 || submitting"
                    :aria-label="`Hapus komponen ${index + 1}`"
                    :data-testid="`remove-package-item-${index}`"
                    @click="itemArray.remove(index)"
                  >
                    <Trash2
                      class="text-destructive"
                      aria-hidden="true"
                    />
                  </Button>
                </div>
              </div>

              <Alert
                v-if="errors.items"
                variant="destructive"
                role="alert"
              >
                <AlertDescription>{{ errors.items }}</AlertDescription>
              </Alert>

              <div
                class="flex items-center justify-between rounded-md border bg-muted/30 px-4 py-2"
                data-testid="fee-package-total"
              >
                <span class="text-control text-muted-foreground"
                  >Total Nilai Paket</span
                >
                <span class="font-semibold tabular-nums text-foreground">
                  {{ formatRupiah(totalAmount) }}
                </span>
              </div>
            </CardContent>
          </Card>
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
