<script setup lang="ts">
import { toTypedSchema } from '@mts241alikhlash/ui/form'
import { useForm } from 'vee-validate'
import * as z from 'zod'
import { watch } from 'vue'
import { Loader2, Save } from '@lucide/vue'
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@mts241alikhlash/ui/select'
import { Textarea } from '@mts241alikhlash/ui/textarea'
import type {
  CocurricularActivity,
  CocurricularDimension,
} from '../api/cocurricularApi'

const props = defineProps<{
  open: boolean
  activity: CocurricularActivity | null
  dimensions: CocurricularDimension[]
  saving: boolean
}>()

const emit = defineEmits<{
  'update:open': [value: boolean]
  submit: [values: { dimension: string; description: string }]
}>()

const formSchema = toTypedSchema(
  z.object({
    dimension: z.string().min(1, 'DPL/Panca Cinta wajib dipilih.'),
    description: z
      .string()
      .trim()
      .min(1, 'Deskripsi wajib diisi.')
      .max(255, 'Deskripsi maksimal 255 karakter.'),
  }),
)

const { handleSubmit, resetForm } = useForm({
  validationSchema: formSchema,
  initialValues: { dimension: '', description: '' },
})

watch(
  () => [props.open, props.activity] as const,
  ([isOpen, activity]) => {
    if (isOpen) {
      resetForm({
        values: {
          dimension: activity?.dimension ?? '',
          description: activity?.description ?? '',
        },
      })
    }
  },
  { immediate: true },
)

const onSubmit = handleSubmit((values) => emit('submit', values))
</script>

<template>
  <Dialog
    :open="open"
    @update:open="(value) => !saving && emit('update:open', value)"
  >
    <DialogContent
      size="md"
      @open-auto-focus.prevent
    >
      <DialogHeader standard>
        <DialogTitle>
          {{ activity ? 'Ubah Kegiatan' : 'Tambah Kegiatan' }}
        </DialogTitle>
        <DialogDescription>
          Isi dimensi dan deskripsi kegiatan kokurikuler.
        </DialogDescription>
      </DialogHeader>
      <DialogBody>
        <form
          id="cocurricular-activity-form"
          class="space-y-4"
          @submit.prevent="onSubmit"
        >
          <FloatingField
            v-slot="{ value, handleChange }"
            name="dimension"
            label="DPL/Panca Cinta"
            required
          >
            <div class="content-start">
              <Select
                :model-value="value || undefined"
                @update:model-value="handleChange"
              >
                <FormControl>
                  <SelectTrigger class="w-full">
                    <SelectValue />
                  </SelectTrigger>
                </FormControl>
                <SelectContent>
                  <SelectItem
                    v-for="d in dimensions"
                    :key="d.label"
                    :value="d.label"
                  >
                    {{ d.group }} - {{ d.label }}
                  </SelectItem>
                </SelectContent>
              </Select>
            </div>
          </FloatingField>
          <FloatingField
            v-slot="{ componentField, value }"
            name="description"
            label="Deskripsi"
            required
          >
            <div class="content-start space-y-1.5">
              <FormControl>
                <Textarea
                  v-bind="componentField"
                  rows="4"
                  maxlength="255"
                />
              </FormControl>
              <p class="text-right text-control text-muted-foreground">
                {{ (value ?? '').length }}/255
              </p>
            </div>
          </FloatingField>
        </form>
      </DialogBody>
      <DialogFooter
        standard
        class="justify-between"
      >
        <Button
          type="button"
          variant="outline"
          :disabled="saving"
          @click="emit('update:open', false)"
        >
          Batal
        </Button>
        <Button
          type="submit"
          form="cocurricular-activity-form"
        >
          <Loader2
            v-if="saving"
            class="animate-spin"
          />
          <Save v-else />
          Simpan
        </Button>
      </DialogFooter>
    </DialogContent>
  </Dialog>
</template>
