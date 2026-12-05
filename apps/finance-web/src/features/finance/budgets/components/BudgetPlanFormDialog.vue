<script setup lang="ts">
import { computed, ref, useId, watch } from 'vue'
import { Plus, Trash2 } from '@lucide/vue'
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
import { FloatingLabelField } from '@mts241alikhlash/ui/form'
import { Input } from '@mts241alikhlash/ui/input'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@mts241alikhlash/ui/select'
import {
  formatRupiah,
  isOperationalFund,
  toAccountingDateInput,
  todayIsoDate,
} from '../../shared/format'
import type {
  AcademicYearRefItem,
  BudgetPlanItem,
  CreateBudgetPlanPayload,
  FundItem,
  TransactionCategoryItem,
  UpdateBudgetPlanPayload,
} from '../../shared/types'
import {
  createBudgetPlanSchema,
  type BudgetLineDraft,
} from '../schemas/budgetSchema'

interface BudgetLineRowState extends BudgetLineDraft {
  _key: string
}

const props = defineProps<{
  open: boolean
  editing: BudgetPlanItem | null
  academicYears: AcademicYearRefItem[]
  funds: FundItem[]
  categories: TransactionCategoryItem[]
  submitting: boolean
  errorMessage?: string | null
}>()

const emit = defineEmits<{
  'update:open': [value: boolean]
  create: [payload: CreateBudgetPlanPayload]
  update: [id: string, payload: UpdateBudgetPlanPayload]
}>()

let nextLineSeq = 1
function nextLineKey(): string {
  return `budget-line-${nextLineSeq++}`
}

function createEmptyLine(): BudgetLineRowState {
  return {
    _key: nextLineKey(),
    fundId: '',
    categoryId: '',
    plannedAmount: 0,
    note: '',
  }
}

const academicYearId = ref('')
const name = ref('')
const startDate = ref(todayIsoDate())
const endDate = ref(todayIsoDate())
const lines = ref<BudgetLineRowState[]>([createEmptyLine()])
const validationError = ref<string | null>(null)

const yearSelectId = useId()
const nameInputId = useId()
const startDateId = useId()
const endDateId = useId()

const operationalFunds = computed(() =>
  props.funds.filter((fund) => fund.isActive && isOperationalFund(fund)),
)

const savingsFundIds = computed(
  () =>
    new Set(
      props.funds
        .filter((fund) => !isOperationalFund(fund))
        .map((fund) => fund.id),
    ),
)

const categoriesById = computed(
  () => new Map(props.categories.map((cat) => [cat.id, cat])),
)

function categoriesForFund(fundId: string): TransactionCategoryItem[] {
  if (!fundId) return []
  return props.categories.filter((cat) => cat.isActive && cat.fundId === fundId)
}

const totals = computed(() => {
  let inflow = 0
  let outflow = 0
  for (const line of lines.value) {
    const cat = categoriesById.value.get(line.categoryId)
    const amount = Number(line.plannedAmount) || 0
    if (cat?.direction === 'INFLOW') {
      inflow += amount
    } else if (cat?.direction === 'OUTFLOW') {
      outflow += amount
    }
  }
  return { inflow, outflow }
})

function resetFromProps() {
  validationError.value = null
  if (props.editing) {
    academicYearId.value = props.editing.academicYearId
    name.value = props.editing.name
    startDate.value = toAccountingDateInput(props.editing.startDate)
    endDate.value = toAccountingDateInput(props.editing.endDate)
    lines.value =
      props.editing.lines.length > 0
        ? props.editing.lines.map((line) => ({
            _key: nextLineKey(),
            fundId: line.fundId,
            categoryId: line.categoryId,
            plannedAmount: line.plannedAmount,
            note: line.note ?? '',
          }))
        : [createEmptyLine()]
    return
  }
  academicYearId.value = props.academicYears[0]?.id ?? ''
  name.value = ''
  startDate.value = todayIsoDate()
  endDate.value = todayIsoDate()
  lines.value = [createEmptyLine()]
}

watch(
  [() => props.open, () => props.editing?.id],
  ([isOpen]) => {
    if (isOpen) {
      resetFromProps()
    }
  },
  { immediate: true },
)

function handleLineFundChange(index: number, fundId: string) {
  lines.value = lines.value.map((line, idx) =>
    idx === index
      ? {
          ...line,
          fundId,
          categoryId: '',
        }
      : line,
  )
}

function handleLineCategoryChange(index: number, categoryId: string) {
  lines.value = lines.value.map((line, idx) =>
    idx === index ? { ...line, categoryId } : line,
  )
}

function handleLineAmountChange(
  index: number,
  raw: string | number | null | undefined,
) {
  const numeric = Number(raw ?? 0)
  lines.value = lines.value.map((line, idx) =>
    idx === index
      ? { ...line, plannedAmount: Number.isFinite(numeric) ? numeric : 0 }
      : line,
  )
}

function handleLineNoteChange(index: number, note: string) {
  lines.value = lines.value.map((line, idx) =>
    idx === index ? { ...line, note } : line,
  )
}

function addLine() {
  lines.value = [...lines.value, createEmptyLine()]
}

function removeLine(index: number) {
  if (lines.value.length <= 1) return
  lines.value = lines.value.filter((_, idx) => idx !== index)
}

function handleSubmit() {
  const schema = createBudgetPlanSchema(() => savingsFundIds.value)
  const parsed = schema.safeParse({
    academicYearId: academicYearId.value,
    name: name.value,
    startDate: startDate.value,
    endDate: endDate.value,
    lines: lines.value,
  })
  if (!parsed.success) {
    validationError.value =
      parsed.error.issues[0]?.message ?? 'Periksa data anggaran RAPBM.'
    return
  }
  validationError.value = null
  const normalizedLines = parsed.data.lines.map((line) => ({
    fundId: line.fundId,
    categoryId: line.categoryId,
    plannedAmount: line.plannedAmount,
    note: line.note?.trim() ? line.note.trim() : null,
  }))
  if (props.editing) {
    emit('update', props.editing.id, {
      name: parsed.data.name,
      startDate: parsed.data.startDate,
      endDate: parsed.data.endDate,
      lines: normalizedLines,
    })
    return
  }
  emit('create', {
    academicYearId: parsed.data.academicYearId,
    name: parsed.data.name,
    startDate: parsed.data.startDate,
    endDate: parsed.data.endDate,
    lines: normalizedLines,
  })
}
</script>

<template>
  <Dialog
    :open="open"
    @update:open="(val) => emit('update:open', val)"
  >
    <DialogContent
      size="xl"
      data-testid="budget-form-dialog"
    >
      <DialogHeader standard>
        <DialogTitle>
          {{ editing ? 'Edit Draf RAPBM' : 'Buat Draf RAPBM Baru' }}
        </DialogTitle>
        <DialogDescription>
          Tentukan tahun ajaran, periode berlaku, serta pagu per pos dana dan
          kategori. Pos Tabungan dikecualikan dari anggaran RAPBM.
        </DialogDescription>
      </DialogHeader>

      <form
        class="flex min-h-0 flex-1 flex-col"
        @submit.prevent="handleSubmit"
      >
        <DialogBody class="space-y-4">
          <Alert
            v-if="errorMessage || validationError"
            variant="destructive"
            role="alert"
          >
            <AlertDescription>
              {{ errorMessage ?? validationError }}
            </AlertDescription>
          </Alert>

          <div class="grid gap-4 sm:grid-cols-2">
            <FloatingLabelField
              label="Tahun Ajaran"
              :for="yearSelectId"
              required
              floating
            >
              <Select
                v-model="academicYearId"
                :disabled="submitting || Boolean(editing)"
                data-testid="budget-academic-year-select"
              >
                <SelectTrigger
                  :id="yearSelectId"
                  class="w-full"
                >
                  <SelectValue placeholder="Pilih tahun ajaran..." />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem
                    v-for="year in academicYears"
                    :key="year.id"
                    :value="year.id"
                  >
                    {{ year.name }}
                  </SelectItem>
                </SelectContent>
              </Select>
            </FloatingLabelField>

            <FloatingLabelField
              label="Nama Rencana Anggaran"
              :for="nameInputId"
              :floating="Boolean(name)"
              required
            >
              <Input
                :id="nameInputId"
                v-model="name"
                name="name"
                placeholder="Contoh: RAPBM 2026/2027"
                :disabled="submitting"
              />
            </FloatingLabelField>

            <FloatingLabelField
              label="Tanggal Mulai"
              :for="startDateId"
              required
              floating
            >
              <DatePicker
                :id="startDateId"
                v-model="startDate"
                allow-future-dates
                :disabled="submitting"
                data-testid="budget-start-date-input"
              />
            </FloatingLabelField>

            <FloatingLabelField
              label="Tanggal Selesai"
              :for="endDateId"
              required
              floating
            >
              <DatePicker
                :id="endDateId"
                v-model="endDate"
                allow-future-dates
                :disabled="submitting"
                data-testid="budget-end-date-input"
              />
            </FloatingLabelField>
          </div>

          <div class="space-y-3">
            <div class="flex flex-wrap items-center justify-between gap-2">
              <h3 class="text-sm font-medium text-foreground">
                Baris Pagu Pos &amp; Kategori
              </h3>
              <Button
                type="button"
                variant="outline"
                size="sm"
                :disabled="submitting"
                data-testid="add-budget-line-button"
                @click="addLine"
              >
                <Plus aria-hidden="true" />
                Tambah Baris
              </Button>
            </div>

            <div
              v-for="(line, idx) in lines"
              :key="line._key"
              class="grid gap-3 rounded-md border p-3 sm:grid-cols-[1fr_1fr_11rem_auto] sm:items-end"
            >
              <FloatingLabelField
                label="Pos Dana"
                :for="`budget-line-fund-${idx}`"
                required
                floating
              >
                <Select
                  :model-value="line.fundId"
                  :disabled="submitting"
                  :data-testid="`budget-line-fund-${idx}`"
                  @update:model-value="
                    (val) => handleLineFundChange(idx, String(val ?? ''))
                  "
                >
                  <SelectTrigger
                    :id="`budget-line-fund-${idx}`"
                    class="w-full"
                  >
                    <SelectValue placeholder="Pilih pos..." />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem
                      v-for="fund in operationalFunds"
                      :key="fund.id"
                      :value="fund.id"
                    >
                      {{ fund.code }} - {{ fund.name }}
                    </SelectItem>
                  </SelectContent>
                </Select>
              </FloatingLabelField>

              <FloatingLabelField
                label="Kategori"
                :for="`budget-line-category-${idx}`"
                required
                floating
              >
                <Select
                  :model-value="line.categoryId"
                  :disabled="submitting || !line.fundId"
                  :data-testid="`budget-line-category-${idx}`"
                  @update:model-value="
                    (val) => handleLineCategoryChange(idx, String(val ?? ''))
                  "
                >
                  <SelectTrigger
                    :id="`budget-line-category-${idx}`"
                    class="w-full"
                  >
                    <SelectValue placeholder="Pilih kategori..." />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem
                      v-for="cat in categoriesForFund(line.fundId)"
                      :key="cat.id"
                      :value="cat.id"
                    >
                      {{ cat.code }} - {{ cat.name }}
                    </SelectItem>
                  </SelectContent>
                </Select>
              </FloatingLabelField>

              <FloatingLabelField
                label="Pagu (Rp)"
                :for="`budget-line-amount-${idx}`"
                required
                floating
              >
                <FormattedNumberInput
                  :id="`budget-line-amount-${idx}`"
                  :model-value="line.plannedAmount"
                  prefix="Rp "
                  thousands
                  numeric
                  :disabled="submitting"
                  :data-testid="`budget-line-amount-${idx}`"
                  @update:model-value="
                    (val) => handleLineAmountChange(idx, val)
                  "
                />
              </FloatingLabelField>

              <Button
                v-if="lines.length > 1"
                type="button"
                variant="ghost"
                size="icon"
                :disabled="submitting"
                :aria-label="`Hapus baris anggaran ${idx + 1}`"
                @click="removeLine(idx)"
              >
                <Trash2
                  class="text-destructive"
                  aria-hidden="true"
                />
              </Button>

              <div class="sm:col-span-4">
                <FloatingLabelField
                  label="Catatan Baris (Opsional)"
                  :for="`budget-line-note-${idx}`"
                  :floating="Boolean(line.note)"
                >
                  <Input
                    :id="`budget-line-note-${idx}`"
                    :model-value="line.note"
                    placeholder="Keterangan singkat..."
                    :disabled="submitting"
                    @update:model-value="
                      (val) => handleLineNoteChange(idx, String(val ?? ''))
                    "
                  />
                </FloatingLabelField>
              </div>
            </div>

            <div
              class="grid gap-3 rounded-md border bg-muted/30 p-3 text-sm sm:grid-cols-2"
            >
              <div class="flex items-center justify-between gap-2">
                <span class="text-muted-foreground"
                  >Total Target Pemasukan</span
                >
                <span class="font-semibold tabular-nums">
                  {{ formatRupiah(totals.inflow) }}
                </span>
              </div>
              <div class="flex items-center justify-between gap-2">
                <span class="text-muted-foreground"
                  >Total Pagu Pengeluaran</span
                >
                <span class="font-semibold tabular-nums">
                  {{ formatRupiah(totals.outflow) }}
                </span>
              </div>
            </div>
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
            data-testid="submit-budget-form"
          >
            {{
              submitting
                ? 'Menyimpan...'
                : editing
                  ? 'Simpan Perubahan'
                  : 'Simpan Draf'
            }}
          </Button>
        </DialogFooter>
      </form>
    </DialogContent>
  </Dialog>
</template>
