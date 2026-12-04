<script setup lang="ts">
import { computed, watch } from 'vue'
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
import { FormattedNumberInput } from '@mts241alikhlash/ui'
import { Input } from '@mts241alikhlash/ui/input'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@mts241alikhlash/ui/select'
import { Textarea } from '@mts241alikhlash/ui/textarea'
import { RESTRICTION_LABELS } from '../../shared/config'
import type {
  CreateFundPayload,
  FundItem,
  UpdateFundPayload,
} from '../../shared/types'
import { fundFormSchema } from '../schemas/fundSchema'

const props = defineProps<{
  open: boolean
  editing: FundItem | null
  submitting?: boolean
  errorMessage?: string | null
}>()

const emit = defineEmits<{
  'update:open': [value: boolean]
  create: [payload: CreateFundPayload]
  update: [payload: { id: string; data: UpdateFundPayload }]
}>()

const isSystem = computed(() => props.editing?.isSystem ?? false)

const { handleSubmit, resetForm } = useForm({
  validationSchema: fundFormSchema,
  initialValues: {
    code: '',
    name: '',
    restriction: 'UNRESTRICTED' as FundItem['restriction'],
    description: '',
    sortOrder: 0,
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
        restriction: editing?.restriction ?? 'UNRESTRICTED',
        description: editing?.description ?? '',
        sortOrder: editing?.sortOrder ?? 0,
      },
    })
  },
  { immediate: true },
)

const onSubmit = handleSubmit((form) => {
  if (props.editing) {
    emit('update', {
      id: props.editing.id,
      data: {
        ...(isSystem.value
          ? {}
          : {
              code: form.code.trim(),
              restriction: form.restriction,
            }),
        name: form.name.trim(),
        description: form.description.trim() || null,
        sortOrder: form.sortOrder,
      },
    })
    return
  }

  emit('create', {
    code: form.code.trim(),
    name: form.name.trim(),
    restriction: form.restriction,
    kind: 'OPERATIONAL',
    description: form.description.trim() || null,
    sortOrder: form.sortOrder,
    isActive: true,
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
      data-testid="fund-form-dialog"
    >
      <DialogHeader standard>
        <DialogTitle>
          {{ editing ? 'Ubah Pos Dana' : 'Tambah Pos Dana' }}
        </DialogTitle>
        <DialogDescription>
          Kelola identitas, sifat pembatasan, dan urutan tampilan pos dana.
        </DialogDescription>
      </DialogHeader>

      <form
        id="fund-form"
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

          <Alert v-if="isSystem">
            <AlertDescription>
              Pos sistem seperti TABUNGAN hanya dapat diubah nama, deskripsi,
              dan urutannya.
            </AlertDescription>
          </Alert>

          <FloatingField
            v-slot="{ componentField }"
            name="code"
            label="Kode Pos"
            required
          >
            <FormControl>
              <Input
                v-bind="componentField"
                name="code"
                :disabled="isSystem || submitting"
              />
            </FormControl>
          </FloatingField>

          <FloatingField
            v-slot="{ componentField }"
            name="name"
            label="Nama Pos"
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
            name="restriction"
            label="Sifat Pembatasan (ISAK 35)"
            required
          >
            <Select
              :model-value="value"
              :disabled="isSystem || submitting"
              @update:model-value="handleChange"
            >
              <FormControl>
                <SelectTrigger class="w-full">
                  <SelectValue />
                </SelectTrigger>
              </FormControl>
              <SelectContent>
                <SelectItem value="UNRESTRICTED">
                  {{ RESTRICTION_LABELS.UNRESTRICTED }}
                </SelectItem>
                <SelectItem value="RESTRICTED">
                  {{ RESTRICTION_LABELS.RESTRICTED }}
                </SelectItem>
              </SelectContent>
            </Select>
          </FloatingField>

          <FloatingField
            v-slot="{ value, handleChange }"
            name="sortOrder"
            label="Urutan Tampil"
            always-float
          >
            <FormControl>
              <FormattedNumberInput
                :model-value="value"
                numeric
                :max-digits="4"
                :disabled="submitting"
                @update:model-value="handleChange"
              />
            </FormControl>
          </FloatingField>

          <FloatingField
            v-slot="{ componentField }"
            name="description"
            label="Deskripsi"
          >
            <FormControl>
              <Textarea
                v-bind="componentField"
                rows="3"
                :disabled="submitting"
              />
            </FormControl>
          </FloatingField>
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
