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
import { CASH_ACCOUNT_TYPE_LABELS } from '../../shared/config'
import type {
  AccountItem,
  CashAccountItem,
  CreateCashAccountPayload,
  UpdateCashAccountPayload,
} from '../../shared/types'
import { cashAccountFormSchema } from '../schemas/accountSchema'

const props = defineProps<{
  open: boolean
  accounts: AccountItem[]
  cashAccounts: CashAccountItem[]
  editing: CashAccountItem | null
  submitting?: boolean
  errorMessage?: string | null
}>()

const emit = defineEmits<{
  'update:open': [value: boolean]
  create: [payload: CreateCashAccountPayload]
  update: [payload: { id: string; data: UpdateCashAccountPayload }]
}>()

const { handleSubmit, resetForm, values, setFieldValue } = useForm({
  validationSchema: cashAccountFormSchema,
  initialValues: {
    code: '',
    name: '',
    type: 'CASH' as CashAccountItem['type'],
    coaAccountId: '',
    bankName: '',
    accountNumber: '',
    accountHolder: '',
    isDefault: false,
  },
})

const boundCoaIds = computed(
  () => new Set(props.cashAccounts.map((item) => item.coaAccountId)),
)

const availableCashCoaOptions = computed(() =>
  props.accounts
    .filter(
      (acc) =>
        acc.type === 'ASSET' &&
        acc.isPosting &&
        acc.isActive &&
        acc.code.startsWith('11') &&
        !boundCoaIds.value.has(acc.id),
    )
    .map((acc) => ({
      value: acc.id,
      label: `${acc.code} - ${acc.name}`,
    })),
)

watch(
  () => [props.open, props.editing] as const,
  ([isOpen, editing]) => {
    if (!isOpen) return
    resetForm({
      values: {
        code: editing?.code ?? '',
        name: editing?.name ?? '',
        type: editing?.type ?? 'CASH',
        coaAccountId: editing?.coaAccountId ?? '',
        bankName: editing?.bankName ?? '',
        accountNumber: editing?.accountNumber ?? '',
        accountHolder: editing?.accountHolder ?? '',
        isDefault: editing?.isDefault ?? false,
      },
    })
  },
  { immediate: true },
)

const onSubmit = handleSubmit((form) => {
  const bankName = form.bankName.trim() || null
  const accountNumber = form.accountNumber.trim() || null
  const accountHolder = form.accountHolder.trim() || null

  if (props.editing) {
    emit('update', {
      id: props.editing.id,
      data: {
        code: form.code.trim(),
        name: form.name.trim(),
        type: form.type,
        bankName,
        accountNumber,
        accountHolder,
        isDefault: form.isDefault,
      },
    })
    return
  }

  emit('create', {
    code: form.code.trim(),
    name: form.name.trim(),
    type: form.type,
    coaAccountId: form.coaAccountId || null,
    bankName,
    accountNumber,
    accountHolder,
    isDefault: form.isDefault,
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
      data-testid="cash-account-form-dialog"
    >
      <DialogHeader standard>
        <DialogTitle>
          {{ editing ? 'Ubah Akun Kas & Bank' : 'Tambah Akun Kas & Bank' }}
        </DialogTitle>
        <DialogDescription>
          Kelola akun kas tunai atau rekening bank beserta akun COA 11xx
          terkait.
        </DialogDescription>
      </DialogHeader>

      <form
        id="cash-account-form"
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
            label="Kode Akun Kas"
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
            label="Nama Akun Kas / Bank"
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
            label="Jenis"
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
                <SelectItem value="CASH">
                  {{ CASH_ACCOUNT_TYPE_LABELS.CASH }}
                </SelectItem>
                <SelectItem value="BANK">
                  {{ CASH_ACCOUNT_TYPE_LABELS.BANK }}
                </SelectItem>
              </SelectContent>
            </Select>
          </FloatingField>

          <FloatingField
            v-if="!editing"
            v-slot="{ value, handleChange }"
            name="coaAccountId"
            label="Akun COA 11xx (Opsional)"
            always-float
          >
            <FormControl>
              <AppCombobox
                :model-value="value"
                :options="availableCashCoaOptions"
                :disabled="submitting"
                placeholder="Buat otomatis akun 11xx baru"
                @update:model-value="handleChange"
              />
            </FormControl>
          </FloatingField>

          <FloatingField
            v-slot="{ componentField }"
            name="bankName"
            label="Nama Bank"
          >
            <FormControl>
              <Input
                v-bind="componentField"
                name="bankName"
                :disabled="submitting"
              />
            </FormControl>
          </FloatingField>

          <FloatingField
            v-slot="{ componentField }"
            name="accountNumber"
            label="Nomor Rekening"
          >
            <FormControl>
              <Input
                v-bind="componentField"
                name="accountNumber"
                :disabled="submitting"
              />
            </FormControl>
          </FloatingField>

          <FloatingField
            v-slot="{ componentField }"
            name="accountHolder"
            label="Atas Nama"
          >
            <FormControl>
              <Input
                v-bind="componentField"
                name="accountHolder"
                :disabled="submitting"
              />
            </FormControl>
          </FloatingField>

          <div
            class="flex items-center justify-between rounded-md border px-3 py-2 sm:col-span-2"
          >
            <div>
              <Label for="cash-default-switch">Akun Kas Utama</Label>
              <p class="text-control text-muted-foreground">
                Dipilih otomatis sebagai rekening bawaan pada formulir transaksi
                kas.
              </p>
            </div>
            <Switch
              id="cash-default-switch"
              :model-value="values.isDefault"
              :disabled="submitting"
              @update:model-value="(val) => setFieldValue('isDefault', val)"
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
