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
  Textarea,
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
    name: z.string().min(1, 'Nama lokasi wajib diisi'),
    building: z.string().optional().default(''),
    room: z.string().optional().default(''),
    rack: z.string().optional().default(''),
    description: z.string().optional().default(''),
  }),
)

interface LocationFormValues {
  code: string
  name: string
  building?: string
  room?: string
  rack?: string
  description?: string
}

const { handleSubmit, resetForm } = useForm<LocationFormValues>({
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
            building: props.item.building ?? '',
            room: props.item.room ?? '',
            rack: props.item.rack ?? '',
            description: props.item.description ?? '',
          },
        })
      } else {
        resetForm({
          values: {
            code: '',
            name: '',
            building: '',
            room: '',
            rack: '',
            description: '',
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
          {{ isEdit ? 'Ubah Lokasi' : 'Tambah Lokasi' }}
        </DialogTitle>
        <DialogDescription>Isi nama lokasi aset.</DialogDescription>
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
              label="Kode Lokasi"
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
              label="Nama Lokasi"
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
              name="building"
              label="Gedung"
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
              name="room"
              label="Ruangan"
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
              name="rack"
              label="Rak (Opsional)"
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
              name="description"
              label="Keterangan / Deskripsi"
            >
              <div class="content-start">
                <FormControl>
                  <Textarea
                    v-bind="componentField"
                    :disabled="isSaving"
                    rows="3"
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
