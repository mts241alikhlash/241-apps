<script setup lang="ts">
import { computed, useId, watch } from 'vue'
import { useQuery } from '@tanstack/vue-query'
import { useForm } from 'vee-validate'
import { AppCombobox, FormattedNumberInput } from '@mts241alikhlash/ui'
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
import { fundsService } from '../../settings/services/fundsService'
import { BILLING_CYCLE_LABELS } from '../../shared/config'
import { isOperationalFund } from '../../shared/format'
import type {
  AccountItem,
  CreateFeeTypePayload,
  FeeTypeItem,
  FundItem,
  UpdateFeeTypePayload,
} from '../../shared/types'
import { createFeeTypeFormSchema } from '../schemas/feeConfigSchemas'

const props = defineProps<{
  open: boolean
  funds: FundItem[]
  accounts: AccountItem[]
  editing: FeeTypeItem | null
  submitting?: boolean
  errorMessage?: string | null
}>()

const emit = defineEmits<{
  'update:open': [value: boolean]
  create: [payload: CreateFeeTypePayload]
  update: [payload: { id: string; data: UpdateFeeTypePayload }]
}>()

const switchId = useId()

const fundsById = computed(
  () => new Map(props.funds.map((fund) => [fund.id, fund])),
)

const operationalFundOptions = computed(() =>
  props.funds
    .filter(
      (fund) =>
        isOperationalFund(fund) &&
        (fund.isActive || fund.id === props.editing?.fundId),
    )
    .map((fund) => ({
      value: fund.id,
      label: `${fund.code} - ${fund.name}`,
    })),
)

const receivableCoaOptions = computed(() =>
  props.accounts
    .filter(
      (acc) =>
        acc.type === 'ASSET' &&
        acc.isPosting &&
        (acc.isActive || acc.id === props.editing?.receivableCoaId),
    )
    .map((acc) => ({
      value: acc.id,
      label: `${acc.code} - ${acc.name}`,
    })),
)

const revenueCoaOptions = computed(() =>
  props.accounts
    .filter(
      (acc) =>
        acc.type === 'REVENUE' &&
        acc.isPosting &&
        (acc.isActive || acc.id === props.editing?.revenueCoaId),
    )
    .map((acc) => ({
      value: acc.id,
      label: `${acc.code} - ${acc.name}`,
    })),
)

const validationSchema = createFeeTypeFormSchema(() => fundsById.value)

const { handleSubmit, resetForm, values, setFieldValue } = useForm({
  validationSchema,
  initialValues: {
    code: '',
    name: '',
    fundId: '',
    categoryId: '',
    receivableCoaId: '',
    revenueCoaId: '',
    billingCycle: 'MONTHLY' as FeeTypeItem['billingCycle'],
    defaultAmount: 0,
    isActive: true,
  },
})

const selectedFundId = computed(() => values.fundId)
const categoriesQuery = useQuery({
  queryKey: ['finance', 'fund-categories', selectedFundId],
  queryFn: () => fundsService.listCategories(selectedFundId.value),
  enabled: computed(() => props.open && Boolean(selectedFundId.value)),
})

const inflowCategoryOptions = computed(() =>
  (categoriesQuery.data.value ?? [])
    .filter(
      (cat) =>
        cat.direction === 'INFLOW' &&
        (cat.isActive || cat.id === props.editing?.categoryId),
    )
    .map((cat) => ({
      value: cat.id,
      label: `${cat.code} - ${cat.name}`,
      coaAccountId: cat.coaAccountId,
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
        fundId: editing?.fundId ?? '',
        categoryId: editing?.categoryId ?? '',
        receivableCoaId: editing?.receivableCoaId ?? '',
        revenueCoaId: editing?.revenueCoaId ?? '',
        billingCycle: editing?.billingCycle ?? 'MONTHLY',
        defaultAmount: editing?.defaultAmount ?? 0,
        isActive: editing?.isActive ?? true,
      },
    })
  },
  { immediate: true },
)

function handleFundChange(nextValue: string | null | undefined) {
  const nextFundId = nextValue ?? ''
  if (nextFundId !== values.fundId) {
    setFieldValue('categoryId', '')
  }
  setFieldValue('fundId', nextFundId)
}

function handleCategoryChange(nextValue: string | null | undefined) {
  const nextCategoryId = nextValue ?? ''
  setFieldValue('categoryId', nextCategoryId)
  if (!nextCategoryId || values.revenueCoaId) return
  const selectedCategory = inflowCategoryOptions.value.find(
    (cat) => cat.value === nextCategoryId,
  )
  if (
    selectedCategory &&
    revenueCoaOptions.value.some(
      (acc) => acc.value === selectedCategory.coaAccountId,
    )
  ) {
    setFieldValue('revenueCoaId', selectedCategory.coaAccountId)
  }
}

const onSubmit = handleSubmit((form) => {
  const payload = {
    code: form.code.trim(),
    name: form.name.trim(),
    fundId: form.fundId,
    categoryId: form.categoryId,
    receivableCoaId: form.receivableCoaId,
    revenueCoaId: form.revenueCoaId,
    billingCycle: form.billingCycle,
    defaultAmount: Number(form.defaultAmount) || 0,
    isActive: form.isActive,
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
      data-testid="fee-type-form-dialog"
      @open-auto-focus.prevent
    >
      <DialogHeader standard>
        <DialogTitle>
          {{ editing ? 'Ubah Jenis Biaya' : 'Tambah Jenis Biaya' }}
        </DialogTitle>
        <DialogDescription>
          Tetapkan pos dana operasional, kategori pemasukan, serta akun piutang
          dan pendapatan untuk jenis biaya ini.
        </DialogDescription>
      </DialogHeader>

      <form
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
            label="Kode Jenis Biaya"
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
            label="Nama Jenis Biaya"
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
            v-slot="{ value }"
            name="fundId"
            label="Pos Dana Operasional"
            required
            always-float
          >
            <FormControl>
              <AppCombobox
                :model-value="value"
                :options="operationalFundOptions"
                :disabled="submitting"
                placeholder="Pilih pos dana"
                data-testid="fee-type-fund-select"
                @update:model-value="handleFundChange"
              />
            </FormControl>
          </FloatingField>

          <FloatingField
            v-slot="{ value }"
            name="categoryId"
            label="Kategori Pemasukan"
            required
            always-float
          >
            <FormControl>
              <AppCombobox
                :model-value="value"
                :options="inflowCategoryOptions"
                :disabled="!values.fundId || submitting"
                placeholder="Pilih kategori pemasukan"
                data-testid="fee-type-category-select"
                @update:model-value="handleCategoryChange"
              />
            </FormControl>
          </FloatingField>

          <FloatingField
            v-slot="{ value, handleChange }"
            name="receivableCoaId"
            label="Akun Piutang (Aset)"
            required
            always-float
          >
            <FormControl>
              <AppCombobox
                :model-value="value"
                :options="receivableCoaOptions"
                :disabled="submitting"
                placeholder="Pilih akun piutang"
                data-testid="fee-type-receivable-coa-select"
                @update:model-value="handleChange"
              />
            </FormControl>
          </FloatingField>

          <FloatingField
            v-slot="{ value, handleChange }"
            name="revenueCoaId"
            label="Akun Pendapatan"
            required
            always-float
          >
            <FormControl>
              <AppCombobox
                :model-value="value"
                :options="revenueCoaOptions"
                :disabled="submitting"
                placeholder="Pilih akun pendapatan"
                data-testid="fee-type-revenue-coa-select"
                @update:model-value="handleChange"
              />
            </FormControl>
          </FloatingField>

          <FloatingField
            v-slot="{ value, handleChange }"
            name="billingCycle"
            label="Siklus Penagihan"
            required
          >
            <Select
              :model-value="value"
              :disabled="submitting"
              data-testid="fee-type-cycle-select"
              @update:model-value="handleChange"
            >
              <FormControl>
                <SelectTrigger class="w-full">
                  <SelectValue />
                </SelectTrigger>
              </FormControl>
              <SelectContent>
                <SelectItem
                  v-for="(label, key) in BILLING_CYCLE_LABELS"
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
            name="defaultAmount"
            label="Tarif Default"
            required
            always-float
          >
            <FormControl>
              <FormattedNumberInput
                :model-value="value"
                prefix="Rp "
                thousands
                numeric
                :disabled="submitting"
                data-testid="fee-type-amount-input"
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
