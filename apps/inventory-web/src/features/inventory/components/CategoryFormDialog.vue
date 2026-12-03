<script setup lang="ts">
import { computed, watch } from 'vue'
import { useForm } from 'vee-validate'
import * as z from 'zod'
import { toTypedSchema } from '@mts241alikhlash/ui/form'
import {
  Button,
  Input,
  ScrollArea,
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  FormControl,
  FloatingField,
} from '@mts241alikhlash/ui'
import type { InventoryReferenceItem } from '../types'

const props = defineProps<{
  open: boolean
  item: InventoryReferenceItem | null
  isSaving: boolean
}>()

const emit = defineEmits<{
  (e: 'update:open', val: boolean): void
  (e: 'save', payload: Omit<InventoryReferenceItem, 'id'>): void
}>()

const isEdit = computed(() => !!props.item)

const formSchema = toTypedSchema(
  z.object({
    code: z.string().min(1, 'Kode wajib diisi'),
    name: z.string().min(1, 'Nama wajib diisi'),
    depreciationRatePercent: z.coerce
      .number()
      .min(0, 'Minimal 0%')
      .max(100, 'Maksimal 100%')
      .default(0),
  }),
)

interface CategoryFormValues {
  code: string
  name: string
  depreciationRatePercent: number
}

const { handleSubmit, resetForm } = useForm<CategoryFormValues>({
  validationSchema: formSchema,
})

watch(
  () => [props.open, props.item],
  () => {
    if (props.open) {
      if (props.item) {
        resetForm({
          values: {
            code: props.item.code || '',
            name: props.item.name || '',
            depreciationRatePercent:
              props.item.depreciationRatePercent !== undefined
                ? Number(props.item.depreciationRatePercent)
                : 0,
          },
        })
      } else {
        resetForm({
          values: {
            code: '',
            name: '',
            depreciationRatePercent: 0,
          },
        })
      }
    }
  },
  { immediate: true },
)

const onSubmit = handleSubmit((values) => {
  emit('save', values)
})
</script>

<template>
  <Dialog
    :open="open"
    @update:open="emit('update:open', $event)"
  >
    <DialogContent class="sm:max-w-md flex flex-col gap-0 p-0 overflow-hidden">
      <DialogHeader standard>
        <DialogTitle class="text-xl font-semibold tracking-tight">
          {{ isEdit ? 'Ubah Kategori Aset' : 'Tambah Kategori Aset' }}
        </DialogTitle>
        <DialogDescription>Isi nama kategori aset.</DialogDescription>
      </DialogHeader>

      <form
        class="flex flex-col flex-1 min-h-0"
        @submit="onSubmit"
      >
        <ScrollArea class="flex-1 min-h-0 px-1 py-4">
          <div class="space-y-4">
            <FloatingField
              v-slot="{ componentField }"
              name="code"
              label="Kode Kategori"
            >
              <div class="content-start">
                <FormControl>
                  <Input
                    v-bind="componentField"
                    :disabled="isSaving || isEdit"
                  />
                </FormControl>
              </div>
            </FloatingField>

            <FloatingField
              v-slot="{ componentField }"
              name="name"
              label="Nama Kategori"
            >
              <div class="content-start">
                <FormControl>
                  <Input
                    v-bind="componentField"
                    :disabled="isSaving"
                  />
                </FormControl>
              </div>
            </FloatingField>

            <FloatingField
              v-slot="{ componentField }"
              name="depreciationRatePercent"
              label="Penyusutan Tahunan (%)"
            >
              <div class="content-start">
                <FormControl>
                  <Input
                    v-bind="componentField"
                    type="number"
                    min="0"
                    max="100"
                    :disabled="isSaving"
                  />
                </FormControl>
              </div>
            </FloatingField>
          </div>
        </ScrollArea>

        <DialogFooter
          standard
          class="sm:justify-between"
        >
          <Button
            type="button"
            variant="outline"
            :disabled="isSaving"
            @click="emit('update:open', false)"
          >
            Batal
          </Button>
          <Button
            type="submit"
            :disabled="isSaving"
          >
            {{ isSaving ? 'Menyimpan...' : 'Simpan' }}
          </Button>
        </DialogFooter>
      </form>
    </DialogContent>
  </Dialog>
</template>
