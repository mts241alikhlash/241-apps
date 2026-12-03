<script setup lang="ts">
import { watch } from 'vue'
import { useForm } from 'vee-validate'
import * as z from 'zod'
import { Button } from '@mts241alikhlash/ui'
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
  FormControl,
  toTypedSchema,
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
import type { InventoryAssetUnit, InventoryMetadata } from '../types'
import { assetService } from '../services/assetService'

const props = defineProps<{
  unit: InventoryAssetUnit | null
  metadata: InventoryMetadata
}>()
const open = defineModel<boolean>('open', { required: true })
const emit = defineEmits<{ saved: [] }>()

const { handleSubmit, resetForm, isSubmitting } = useForm({
  validationSchema: toTypedSchema(
    z.object({
      conditionId: z.string().min(1, 'Pilih kondisi.'),
      statusId: z.string().min(1, 'Pilih status.'),
      locationId: z.string().min(1, 'Pilih lokasi.'),
      barcode: z.string().trim(),
      notes: z.string().trim(),
    }),
  ),
})

watch(open, (isOpen) => {
  if (!isOpen || !props.unit) return
  resetForm({
    values: {
      conditionId: props.unit.conditionId,
      statusId: props.unit.statusId,
      locationId: props.unit.locationId,
      barcode: props.unit.barcode ?? '',
      notes: props.unit.notes ?? '',
    },
  })
})

const submit = handleSubmit(async (form) => {
  if (!props.unit) return
  const saved = await assetService.updateUnit(props.unit.id, {
    conditionId: form.conditionId,
    statusId: form.statusId,
    locationId: form.locationId,
    barcode: form.barcode || undefined,
    notes: form.notes || undefined,
  })
  if (!saved) return
  open.value = false
  emit('saved')
})

const selects = [
  { name: 'conditionId', label: 'Kondisi', key: 'conditions' },
  { name: 'statusId', label: 'Status', key: 'statuses' },
  { name: 'locationId', label: 'Lokasi', key: 'locations' },
] as const
</script>

<template>
  <Dialog v-model:open="open">
    <DialogContent size="md">
      <DialogHeader standard>
        <DialogTitle>Edit Unit</DialogTitle>
        <DialogDescription>
          Perbarui kondisi, status, lokasi, dan detail unit ini.
        </DialogDescription>
      </DialogHeader>

      <DialogBody>
        <form
          id="unit-edit-form"
          class="space-y-4"
          @submit.prevent="submit"
        >
          <FloatingField
            v-for="field in selects"
            :key="field.name"
            v-slot="{ value, handleChange }"
            :name="field.name"
            :label="field.label"
            required
          >
            <div>
              <Select
                :model-value="value"
                @update:model-value="handleChange"
              >
                <FormControl>
                  <SelectTrigger class="w-full">
                    <SelectValue />
                  </SelectTrigger>
                </FormControl>
                <SelectContent>
                  <SelectItem
                    v-for="option in metadata[field.key]"
                    :key="option.id"
                    :value="option.id"
                  >
                    {{ option.name }}
                  </SelectItem>
                </SelectContent>
              </Select>
            </div>
          </FloatingField>

          <FloatingField
            v-slot="{ componentField }"
            name="barcode"
            label="Barcode"
          >
            <FormControl>
              <Input v-bind="componentField" />
            </FormControl>
          </FloatingField>

          <FloatingField
            v-slot="{ componentField }"
            name="notes"
            label="Catatan"
          >
            <div class="content-start">
              <FormControl>
                <Textarea
                  v-bind="componentField"
                  class="resize-none"
                />
              </FormControl>
            </div>
          </FloatingField>
        </form>
      </DialogBody>

      <DialogFooter standard>
        <Button
          type="button"
          variant="outline"
          :disabled="isSubmitting"
          @click="open = false"
        >
          Batal
        </Button>
        <Button
          type="submit"
          form="unit-edit-form"
          :disabled="isSubmitting"
        >
          {{ isSubmitting ? 'Menyimpan...' : 'Simpan' }}
        </Button>
      </DialogFooter>
    </DialogContent>
  </Dialog>
</template>
