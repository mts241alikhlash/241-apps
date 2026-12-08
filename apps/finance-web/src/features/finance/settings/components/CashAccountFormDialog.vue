<script setup lang="ts">
import { computed, nextTick, ref, watch } from 'vue'
import { X } from '@lucide/vue'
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
  type AcceptableValue,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@mts241alikhlash/ui/select'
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

const BANK_OPTIONS = [
  'Bank BSI',
  'Bank BJB',
  'Bank BJB Syariah',
  'Bank BRI',
  'Bank BNI',
  'Bank Mandiri',
  'Bank BCA',
  'Bank BCA Syariah',
  'Bank Muamalat',
  'Bank BTN',
  'Bank BTN Syariah',
  'Bank Mega Syariah',
  'Bank Danamon',
  'Bank CIMB Niaga',
  'Bank Permata',
] as const

const OTHER_BANK = '__OTHER__'

const selectedBank = ref<string>('')

function handleBankSelect(value: AcceptableValue) {
  const next = typeof value === 'string' ? value : ''
  selectedBank.value = next
  if (!next) {
    setFieldValue('bankName', '', false)
    return
  }
  if (next === OTHER_BANK) {
    if (
      (BANK_OPTIONS as readonly string[]).includes(values.bankName) ||
      !values.bankName
    ) {
      setFieldValue('bankName', '', false)
    }
    void nextTick(() => {
      requestAnimationFrame(() => {
        document.getElementById('cash-bank-custom-input')?.focus()
      })
    })
    return
  }
  setFieldValue('bankName', next, false)
}

watch(
  () => [props.open, props.editing] as const,
  ([isOpen, editing]) => {
    if (!isOpen) return
    const initialBank = editing?.bankName?.trim() ?? ''
    if (!initialBank) {
      selectedBank.value = ''
    } else if ((BANK_OPTIONS as readonly string[]).includes(initialBank)) {
      selectedBank.value = initialBank
    } else {
      selectedBank.value = OTHER_BANK
    }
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
      @open-auto-focus.prevent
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
            label="Akun COA"
            always-float
          >
            <FormControl>
              <AppCombobox
                :model-value="value"
                :options="availableCashCoaOptions"
                :disabled="submitting"
                placeholder="Buat otomatis akun baru"
                @update:model-value="handleChange"
              />
            </FormControl>
          </FloatingField>

          <FloatingField
            v-if="selectedBank === OTHER_BANK"
            v-slot="{ componentField }"
            name="bankName"
            label="Bank"
          >
            <div class="relative">
              <FormControl>
                <Input
                  id="cash-bank-custom-input"
                  v-bind="componentField"
                  name="bankName"
                  class="pr-8"
                  :disabled="submitting"
                />
              </FormControl>
              <button
                type="button"
                class="text-muted-foreground hover:text-foreground absolute top-1/2 right-2 -translate-y-1/2"
                aria-label="Kembali ke daftar bank"
                :disabled="submitting"
                @click="handleBankSelect('')"
              >
                <X class="size-3.5" />
              </button>
            </div>
          </FloatingField>

          <FloatingLabelField
            v-else
            label="Bank"
            for="cash-bank-select"
            :floating="Boolean(selectedBank)"
          >
            <Select
              :model-value="selectedBank"
              :disabled="submitting"
              @update:model-value="handleBankSelect"
            >
              <SelectTrigger
                id="cash-bank-select"
                class="w-full"
              >
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem
                  v-for="bank in BANK_OPTIONS"
                  :key="bank"
                  :value="bank"
                >
                  {{ bank }}
                </SelectItem>
                <SelectItem :value="OTHER_BANK">Lainnya</SelectItem>
              </SelectContent>
            </Select>
          </FloatingLabelField>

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

          <FloatingLabelField
            label="Akun Utama"
            for="cash-default-select"
            floating
          >
            <Select
              :model-value="values.isDefault ? 'YES' : 'NO'"
              :disabled="submitting"
              @update:model-value="
                (val) => setFieldValue('isDefault', val === 'YES')
              "
            >
              <SelectTrigger
                id="cash-default-select"
                class="w-full"
              >
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="YES">Ya</SelectItem>
                <SelectItem value="NO">Tidak</SelectItem>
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
