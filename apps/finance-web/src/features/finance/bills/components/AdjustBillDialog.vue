<script setup lang="ts">
import { computed, watch } from 'vue'
import { useForm } from 'vee-validate'
import { DatePicker, FormattedNumberInput } from '@mts241alikhlash/ui'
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@mts241alikhlash/ui/select'
import { Textarea } from '@mts241alikhlash/ui/textarea'
import { BILL_ADJUSTMENT_KIND_LABELS } from '../../shared/config'
import { formatRupiah, todayIsoDate } from '../../shared/format'
import type { AdjustBillPayload, BillLineItem } from '../../shared/types'
import { createAdjustBillSchema } from '../schemas/billSchemas'

const props = defineProps<{
  open: boolean
  items: BillLineItem[]
  initialItemId?: string | null
  submitting?: boolean
  errorMessage?: string | null
}>()

const emit = defineEmits<{
  'update:open': [value: boolean]
  submit: [payload: AdjustBillPayload]
}>()

const adjustableItems = computed(() =>
  props.items.filter((item) => !item.isVoided && item.remainingAmount > 0),
)

const itemsById = computed(
  () => new Map(adjustableItems.value.map((item) => [item.id, item])),
)

const validationSchema = createAdjustBillSchema(() => itemsById.value)

const { handleSubmit, resetForm, values } = useForm({
  validationSchema,
  initialValues: {
    kind: 'WAIVER' as AdjustBillPayload['kind'],
    itemId: '',
    amount: 0,
    adjustmentDate: todayIsoDate(),
    reason: '',
  },
})

const selectedItem = computed(() =>
  values.itemId ? itemsById.value.get(values.itemId) : null,
)

watch(
  () => [props.open, props.initialItemId] as const,
  ([isOpen, initialItemId]) => {
    if (!isOpen) return
    const defaultItem =
      (initialItemId && itemsById.value.has(initialItemId)
        ? initialItemId
        : adjustableItems.value[0]?.id) ?? ''
    resetForm({
      values: {
        kind: 'WAIVER',
        itemId: defaultItem,
        amount: 0,
        adjustmentDate: todayIsoDate(),
        reason: '',
      },
    })
  },
  { immediate: true },
)

const onSubmit = handleSubmit((form) => {
  const adjustmentDate = form.adjustmentDate?.trim()
  emit('submit', {
    kind: form.kind,
    itemId: form.itemId,
    amount: Number(form.amount),
    reason: form.reason.trim(),
    ...(adjustmentDate ? { adjustmentDate } : {}),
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
      data-testid="adjust-bill-dialog"
    >
      <DialogHeader standard>
        <DialogTitle>Koreksi Tagihan (Potongan / Hapus Buku)</DialogTitle>
        <DialogDescription>
          Kurangi sisa item tagihan melalui potongan keringanan atau penghapusan
          piutang tak tertagih.
        </DialogDescription>
      </DialogHeader>

      <form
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
            v-slot="{ value, handleChange }"
            name="itemId"
            label="Item Tagihan"
            required
          >
            <Select
              :model-value="value"
              :disabled="submitting"
              data-testid="adjust-item-select"
              @update:model-value="handleChange"
            >
              <FormControl>
                <SelectTrigger class="w-full">
                  <SelectValue placeholder="Pilih item tagihan" />
                </SelectTrigger>
              </FormControl>
              <SelectContent>
                <SelectItem
                  v-for="item in adjustableItems"
                  :key="item.id"
                  :value="item.id"
                >
                  {{ item.description }} (Sisa
                  {{ formatRupiah(item.remainingAmount) }})
                </SelectItem>
              </SelectContent>
            </Select>
          </FloatingField>

          <FloatingField
            v-slot="{ value, handleChange }"
            name="kind"
            label="Jenis Koreksi"
            required
          >
            <Select
              :model-value="value"
              :disabled="submitting"
              data-testid="adjust-kind-select"
              @update:model-value="handleChange"
            >
              <FormControl>
                <SelectTrigger class="w-full">
                  <SelectValue />
                </SelectTrigger>
              </FormControl>
              <SelectContent>
                <SelectItem
                  v-for="(label, key) in BILL_ADJUSTMENT_KIND_LABELS"
                  :key="key"
                  :value="key"
                >
                  {{ label }}
                </SelectItem>
              </SelectContent>
            </Select>
          </FloatingField>

          <div class="space-y-1">
            <FloatingField
              v-slot="{ value, handleChange }"
              name="amount"
              label="Nominal Koreksi"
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
                  data-testid="adjust-amount-input"
                  @update:model-value="handleChange"
                />
              </FormControl>
            </FloatingField>
            <p
              v-if="selectedItem"
              class="text-control text-muted-foreground tabular-nums"
            >
              Maksimal dapat dikoreksi:
              {{ formatRupiah(selectedItem.remainingAmount) }}
            </p>
          </div>

          <FloatingField
            v-slot="{ value, handleChange }"
            name="adjustmentDate"
            label="Tanggal Koreksi (Opsional)"
            always-float
          >
            <FormControl>
              <DatePicker
                :model-value="value ?? ''"
                allow-future-dates
                :disabled="submitting"
                data-testid="adjust-date-input"
                @update:model-value="handleChange"
              />
            </FormControl>
          </FloatingField>

          <FloatingField
            v-slot="{ componentField }"
            name="reason"
            label="Alasan Koreksi"
            required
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
            {{ submitting ? 'Menyimpan...' : 'Simpan Koreksi' }}
          </Button>
        </DialogFooter>
      </form>
    </DialogContent>
  </Dialog>
</template>
