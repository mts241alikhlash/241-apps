<script setup lang="ts">
import { computed, watch } from 'vue'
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
import {
  ACCOUNT_TYPE_LABELS,
  NORMAL_BALANCE_LABELS,
  RESTRICTION_LABELS,
} from '../../shared/config'
import type {
  AccountItem,
  CreateAccountPayload,
  UpdateAccountPayload,
} from '../../shared/types'
import { accountFormSchema } from '../schemas/accountSchema'

const props = defineProps<{
  open: boolean
  accounts: AccountItem[]
  editing: AccountItem | null
  submitting?: boolean
  errorMessage?: string | null
}>()

const emit = defineEmits<{
  'update:open': [value: boolean]
  create: [payload: CreateAccountPayload]
  update: [payload: { id: string; data: UpdateAccountPayload }]
}>()

const isSystem = computed(() => props.editing?.isSystem ?? false)

const { handleSubmit, resetForm, values, setFieldValue } = useForm({
  validationSchema: accountFormSchema,
  initialValues: {
    code: '',
    name: '',
    type: 'ASSET' as AccountItem['type'],
    normalBalance: 'DEBIT' as AccountItem['normalBalance'],
    restriction: 'NONE' as 'NONE' | 'UNRESTRICTED' | 'RESTRICTED',
    parentId: '',
    isPosting: true,
  },
})

const headerParentOptions = computed(() =>
  props.accounts
    .filter(
      (item) =>
        !item.isPosting &&
        item.type === values.type &&
        item.id !== props.editing?.id,
    )
    .map((item) => ({
      value: item.id,
      label: `${item.code} - ${item.name}`,
    })),
)

watch(
  () => values.type,
  (nextType) => {
    if (!props.editing) {
      setFieldValue(
        'normalBalance',
        nextType === 'ASSET' || nextType === 'EXPENSE' ? 'DEBIT' : 'CREDIT',
      )
    }
    if (
      values.parentId &&
      !headerParentOptions.value.some((opt) => opt.value === values.parentId)
    ) {
      setFieldValue('parentId', '')
    }
  },
)

watch(
  () => [props.open, props.editing] as const,
  ([isOpen, editing]) => {
    if (!isOpen) return
    resetForm({
      values: {
        code: editing?.code ?? '',
        name: editing?.name ?? '',
        type: editing?.type ?? 'ASSET',
        normalBalance: editing?.normalBalance ?? 'DEBIT',
        restriction: editing?.restriction ?? 'NONE',
        parentId: editing?.parentId ?? '',
        isPosting: editing?.isPosting ?? true,
      },
    })
  },
  { immediate: true },
)

const onSubmit = handleSubmit((form) => {
  const restriction = form.restriction === 'NONE' ? null : form.restriction
  const parentId = form.parentId || null

  if (props.editing) {
    emit('update', {
      id: props.editing.id,
      data: isSystem.value
        ? { name: form.name.trim() }
        : {
            code: form.code.trim(),
            name: form.name.trim(),
            type: form.type,
            normalBalance: form.normalBalance,
            restriction,
            parentId,
            isPosting: form.isPosting,
          },
    })
    return
  }

  emit('create', {
    code: form.code.trim(),
    name: form.name.trim(),
    type: form.type,
    normalBalance: form.normalBalance,
    restriction,
    parentId,
    isPosting: form.isPosting,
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
      size="xl"
      data-testid="account-form-dialog"
      @open-auto-focus.prevent
    >
      <DialogHeader standard>
        <DialogTitle>
          {{ editing ? 'Ubah Akun COA' : 'Tambah Akun COA' }}
        </DialogTitle>
        <DialogDescription>
          Kelola kode akun, tipe laporan keuangan, saldo normal, dan induk
          hierarki COA.
        </DialogDescription>
      </DialogHeader>

      <form
        id="account-form"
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
            label="Kode Akun"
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
            label="Nama Akun"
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
            name="type"
            label="Tipe Akun"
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
                <SelectItem
                  v-for="(label, key) in ACCOUNT_TYPE_LABELS"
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
            name="normalBalance"
            label="Saldo Normal"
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
                <SelectItem value="DEBIT">
                  {{ NORMAL_BALANCE_LABELS.DEBIT }}
                </SelectItem>
                <SelectItem value="CREDIT">
                  {{ NORMAL_BALANCE_LABELS.CREDIT }}
                </SelectItem>
              </SelectContent>
            </Select>
          </FloatingField>

          <FloatingField
            v-slot="{ value, handleChange }"
            name="restriction"
            label="Pembatasan ISAK 35"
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
                <SelectItem value="NONE">Umum</SelectItem>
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
            name="parentId"
            label="Akun Induk"
            always-float
          >
            <FormControl>
              <AppCombobox
                :model-value="value"
                :options="headerParentOptions"
                :disabled="isSystem || submitting"
                placeholder="Tanpa induk"
                @update:model-value="handleChange"
              />
            </FormControl>
          </FloatingField>

          <FloatingLabelField
            label="Jenis"
            for="account-posting-select"
            floating
          >
            <Select
              :model-value="values.isPosting ? 'POSTING' : 'HEADER'"
              :disabled="isSystem || submitting"
              @update:model-value="
                (val) => setFieldValue('isPosting', val === 'POSTING')
              "
            >
              <SelectTrigger
                id="account-posting-select"
                class="w-full"
              >
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="POSTING">Posting</SelectItem>
                <SelectItem value="HEADER">Header</SelectItem>
              </SelectContent>
            </Select>
          </FloatingLabelField>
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
