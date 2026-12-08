<script setup lang="ts">
import { computed, useId, watch } from 'vue'
import { useForm } from 'vee-validate'
import {
  AppCombobox,
  DatePicker,
  FormattedNumberInput,
} from '@mts241alikhlash/ui'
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
import { Textarea } from '@mts241alikhlash/ui/textarea'
import { DISCOUNT_TYPE_LABELS, PAYER_KINDS } from '../../shared/config'
import { toAccountingDateInput, todayIsoDate } from '../../shared/format'
import type {
  ApplicantRefItem,
  CreateConcessionPayload,
  FeeTypeItem,
  StudentBillItem,
  StudentFeeConcessionItem,
  StudentRefItem,
  UpdateConcessionPayload,
} from '../../shared/types'
import type { PayerLookupDisplay } from '../composables/useFeeConfigs'
import { concessionFormSchema } from '../schemas/feeConfigSchemas'

const props = defineProps<{
  open: boolean
  feeTypes: FeeTypeItem[]
  students: StudentRefItem[]
  applicants: ApplicantRefItem[]
  payersByUserId: ReadonlyMap<string, PayerLookupDisplay>
  editing: StudentFeeConcessionItem | null
  submitting?: boolean
  errorMessage?: string | null
}>()

const emit = defineEmits<{
  'update:open': [value: boolean]
  create: [payload: CreateConcessionPayload]
  update: [payload: { id: string; data: UpdateConcessionPayload }]
}>()

const switchId = useId()

const feeTypeOptions = computed(() =>
  props.feeTypes
    .filter((ft) => ft.isActive || ft.id === props.editing?.feeTypeId)
    .map((ft) => ({
      value: ft.id,
      label: `${ft.code} - ${ft.name}`,
    })),
)

const { handleSubmit, resetForm, values, setFieldValue } = useForm({
  validationSchema: concessionFormSchema,
  initialValues: {
    payerKind: PAYER_KINDS.STUDENT,
    userId: '',
    feeTypeId: '',
    discountType: 'PERCENTAGE' as StudentFeeConcessionItem['discountType'],
    discountValue: 0,
    effectiveFrom: todayIsoDate(),
    effectiveTo: '',
    reason: '',
    isActive: true,
  },
})

const userOptions = computed(() => {
  if (values.payerKind === 'APPLICANT') {
    return props.applicants.map((app) => ({
      value: app.userId,
      label: `${app.fullName} (${app.registrationNumber})`,
    }))
  }
  return props.students.map((stu) => ({
    value: stu.userId,
    label: `${stu.fullName?.trim() || stu.nis} (${stu.nis})`,
  }))
})

watch(
  () => [props.open, props.editing] as const,
  ([isOpen, editing]) => {
    if (!isOpen) return
    const resolvedKind = editing
      ? (props.payersByUserId.get(editing.userId)?.kind ?? PAYER_KINDS.STUDENT)
      : PAYER_KINDS.STUDENT
    resetForm({
      values: {
        payerKind: resolvedKind,
        userId: editing?.userId ?? '',
        feeTypeId: editing?.feeTypeId ?? '',
        discountType: editing?.discountType ?? 'PERCENTAGE',
        discountValue: editing?.discountValue ?? 0,
        effectiveFrom: editing
          ? toAccountingDateInput(editing.effectiveFrom)
          : todayIsoDate(),
        effectiveTo: editing?.effectiveTo
          ? toAccountingDateInput(editing.effectiveTo)
          : '',
        reason: editing?.reason ?? '',
        isActive: editing?.isActive ?? true,
      },
    })
  },
  { immediate: true },
)

function selectPayerKind(kind: StudentBillItem['payerKind']) {
  if (props.editing || values.payerKind === kind) return
  setFieldValue('payerKind', kind)
  setFieldValue('userId', '')
}

const onSubmit = handleSubmit((form) => {
  if (props.editing) {
    emit('update', {
      id: props.editing.id,
      data: {
        discountType: form.discountType,
        discountValue: Number(form.discountValue),
        effectiveFrom: form.effectiveFrom,
        effectiveTo: form.effectiveTo || null,
        reason: form.reason.trim(),
        isActive: form.isActive,
      },
    })
    return
  }

  emit('create', {
    userId: form.userId,
    feeTypeId: form.feeTypeId,
    discountType: form.discountType,
    discountValue: Number(form.discountValue),
    effectiveFrom: form.effectiveFrom,
    effectiveTo: form.effectiveTo || null,
    reason: form.reason.trim(),
    isActive: form.isActive,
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
      data-testid="concession-form-dialog"
      @open-auto-focus.prevent
    >
      <DialogHeader standard>
        <DialogTitle>
          {{ editing ? 'Ubah Keringanan Biaya' : 'Tambah Keringanan Biaya' }}
        </DialogTitle>
        <DialogDescription>
          Tetapkan potongan otomatis per santri atau pendaftar untuk jenis biaya
          tertentu pada rentang tanggal berlaku.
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

          <div
            v-if="!editing"
            role="group"
            aria-label="Jenis Penerima Keringanan"
            class="flex flex-wrap gap-2 sm:col-span-2"
          >
            <Button
              type="button"
              :variant="
                values.payerKind === PAYER_KINDS.STUDENT ? 'default' : 'outline'
              "
              :disabled="submitting"
              data-testid="concession-payer-student"
              @click="selectPayerKind(PAYER_KINDS.STUDENT)"
            >
              Santri Aktif
            </Button>
            <Button
              type="button"
              :variant="
                values.payerKind === PAYER_KINDS.APPLICANT
                  ? 'default'
                  : 'outline'
              "
              :disabled="submitting"
              data-testid="concession-payer-applicant"
              @click="selectPayerKind(PAYER_KINDS.APPLICANT)"
            >
              Pendaftar PSB
            </Button>
          </div>

          <FloatingField
            v-slot="{ value, handleChange }"
            name="userId"
            :label="
              values.payerKind === 'APPLICANT'
                ? 'Pendaftar PSB'
                : 'Santri Aktif'
            "
            required
            always-float
          >
            <FormControl>
              <AppCombobox
                :model-value="value"
                :options="userOptions"
                :disabled="Boolean(editing) || submitting"
                placeholder="Cari nama atau kode"
                data-testid="concession-user-select"
                @update:model-value="handleChange"
              />
            </FormControl>
          </FloatingField>

          <FloatingField
            v-slot="{ value, handleChange }"
            name="feeTypeId"
            label="Jenis Biaya"
            required
            always-float
          >
            <FormControl>
              <AppCombobox
                :model-value="value"
                :options="feeTypeOptions"
                :disabled="Boolean(editing) || submitting"
                placeholder="Pilih jenis biaya"
                data-testid="concession-fee-type-select"
                @update:model-value="handleChange"
              />
            </FormControl>
          </FloatingField>

          <FloatingField
            v-slot="{ value, handleChange }"
            name="discountType"
            label="Jenis Potongan"
            required
          >
            <Select
              :model-value="value"
              :disabled="submitting"
              data-testid="concession-discount-type-select"
              @update:model-value="handleChange"
            >
              <FormControl>
                <SelectTrigger class="w-full">
                  <SelectValue />
                </SelectTrigger>
              </FormControl>
              <SelectContent>
                <SelectItem
                  v-for="(label, key) in DISCOUNT_TYPE_LABELS"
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
            name="discountValue"
            :label="
              values.discountType === 'PERCENTAGE'
                ? 'Persentase Potongan (%)'
                : 'Nominal Potongan'
            "
            required
            always-float
          >
            <FormControl>
              <FormattedNumberInput
                v-if="values.discountType === 'FIXED_AMOUNT'"
                :model-value="value"
                prefix="Rp "
                thousands
                numeric
                :disabled="submitting"
                data-testid="concession-discount-value-input"
                @update:model-value="handleChange"
              />
              <Input
                v-else
                type="number"
                step="0.01"
                min="0.01"
                max="100"
                :model-value="value"
                :disabled="submitting"
                data-testid="concession-discount-value-input"
                @update:model-value="(val) => handleChange(Number(val))"
              />
            </FormControl>
          </FloatingField>

          <FloatingField
            v-slot="{ value, handleChange }"
            name="effectiveFrom"
            label="Berlaku Mulai"
            required
            always-float
          >
            <FormControl>
              <DatePicker
                :model-value="value"
                allow-future-dates
                :disabled="submitting"
                data-testid="concession-effective-from-input"
                @update:model-value="handleChange"
              />
            </FormControl>
          </FloatingField>

          <div class="space-y-1.5">
            <FloatingField
              v-slot="{ value, handleChange }"
              name="effectiveTo"
              label="Berlaku Sampai"
              always-float
            >
              <FormControl>
                <DatePicker
                  :model-value="value ?? ''"
                  allow-future-dates
                  :disabled="submitting"
                  data-testid="concession-effective-to-input"
                  @update:model-value="handleChange"
                />
              </FormControl>
            </FloatingField>
            <Button
              v-if="values.effectiveTo"
              type="button"
              variant="ghost"
              size="xs"
              :disabled="submitting"
              @click="setFieldValue('effectiveTo', '')"
            >
              Hapus Tanggal Berakhir
            </Button>
          </div>

          <FloatingField
            v-slot="{ componentField }"
            name="reason"
            label="Alasan / Dasar Keringanan"
            required
            class="sm:col-span-2"
          >
            <FormControl>
              <Textarea
                v-bind="componentField"
                name="reason"
                rows="3"
                :disabled="submitting"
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
