<script setup lang="ts">
import { computed, nextTick, watch } from 'vue'
import { useForm } from 'vee-validate'
import { AppCombobox } from '@mts241alikhlash/ui'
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@mts241alikhlash/ui/select'
import {
  CATEGORY_DIRECTION_LABELS,
  CATEGORY_SCOPE_LABELS,
} from '../../shared/config'
import type {
  AccountItem,
  CreateCategoryPayload,
  TransactionCategoryItem,
  UpdateCategoryPayload,
} from '../../shared/types'
import { createCategoryFormSchema } from '../schemas/fundSchema'

const props = defineProps<{
  open: boolean
  fundId: string
  accounts: AccountItem[]
  editing: TransactionCategoryItem | null
  submitting?: boolean
  errorMessage?: string | null
}>()

const emit = defineEmits<{
  'update:open': [value: boolean]
  create: [payload: { fundId: string; data: CreateCategoryPayload }]
  update: [
    payload: {
      fundId: string
      categoryId: string
      data: UpdateCategoryPayload
    },
  ]
}>()

const schema = createCategoryFormSchema(() => props.accounts)

const { handleSubmit, resetForm, values, setFieldValue } = useForm({
  validationSchema: schema,
  initialValues: {
    code: '',
    name: '',
    direction: 'INFLOW' as TransactionCategoryItem['direction'],
    scope: 'GENERAL' as TransactionCategoryItem['scope'],
    coaAccountId: '',
  },
})

const filteredAccountOptions = computed(() => {
  const targetType = values.direction === 'INFLOW' ? 'REVENUE' : 'EXPENSE'
  return props.accounts
    .filter((acc) => acc.isActive && acc.isPosting && acc.type === targetType)
    .map((acc) => ({
      value: acc.id,
      label: `${acc.code} - ${acc.name}`,
    }))
})

let syncingForm = false

watch(
  () => values.direction,
  (nextDirection, prevDirection) => {
    if (
      !props.open ||
      syncingForm ||
      !prevDirection ||
      nextDirection === prevDirection ||
      props.accounts.length === 0
    ) {
      return
    }
    if (
      values.coaAccountId &&
      !filteredAccountOptions.value.some(
        (opt) => opt.value === values.coaAccountId,
      )
    ) {
      setFieldValue('coaAccountId', '')
    }
  },
)

watch(
  () => [props.open, props.editing] as const,
  async ([isOpen, editing]) => {
    if (!isOpen) return
    syncingForm = true
    resetForm({
      values: {
        code: editing?.code ?? '',
        name: editing?.name ?? '',
        direction: editing?.direction ?? 'INFLOW',
        scope: editing?.scope ?? 'GENERAL',
        coaAccountId: editing?.coaAccountId ?? '',
      },
    })
    await nextTick()
    syncingForm = false
  },
  { immediate: true },
)

const onSubmit = handleSubmit((form) => {
  if (props.editing) {
    emit('update', {
      fundId: props.fundId,
      categoryId: props.editing.id,
      data: {
        code: form.code.trim(),
        name: form.name.trim(),
        direction: form.direction,
        scope: form.scope,
        coaAccountId: form.coaAccountId,
      },
    })
    return
  }

  emit('create', {
    fundId: props.fundId,
    data: {
      code: form.code.trim(),
      name: form.name.trim(),
      direction: form.direction,
      scope: form.scope,
      coaAccountId: form.coaAccountId,
      isActive: true,
    },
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
      data-testid="category-form-dialog"
    >
      <DialogHeader standard>
        <DialogTitle>
          {{
            editing ? 'Ubah Kategori Transaksi' : 'Tambah Kategori Transaksi'
          }}
        </DialogTitle>
        <DialogDescription>
          Petakan kategori transaksi ke akun pendapatan atau beban pada COA.
        </DialogDescription>
      </DialogHeader>

      <form
        id="category-form"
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

          <FloatingField
            v-slot="{ componentField }"
            name="code"
            label="Kode Kategori"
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
            name="direction"
            label="Arah Arus Kas"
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
                <SelectItem value="INFLOW">
                  {{ CATEGORY_DIRECTION_LABELS.INFLOW }}
                </SelectItem>
                <SelectItem value="OUTFLOW">
                  {{ CATEGORY_DIRECTION_LABELS.OUTFLOW }}
                </SelectItem>
              </SelectContent>
            </Select>
          </FloatingField>

          <FloatingField
            v-slot="{ value, handleChange }"
            name="scope"
            label="Cakupan"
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
                <SelectItem value="GENERAL">
                  {{ CATEGORY_SCOPE_LABELS.GENERAL }}
                </SelectItem>
                <SelectItem value="INTERNAL">
                  {{ CATEGORY_SCOPE_LABELS.INTERNAL }}
                </SelectItem>
                <SelectItem value="EXTERNAL">
                  {{ CATEGORY_SCOPE_LABELS.EXTERNAL }}
                </SelectItem>
              </SelectContent>
            </Select>
          </FloatingField>

          <FloatingField
            v-slot="{ value, handleChange }"
            name="coaAccountId"
            label="Akun COA"
            required
            always-float
          >
            <FormControl>
              <AppCombobox
                :model-value="value"
                :options="filteredAccountOptions"
                :disabled="submitting"
                placeholder="Pilih akun COA"
                @update:model-value="handleChange"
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
