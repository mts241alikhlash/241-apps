<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { useForm } from 'vee-validate'
import { CheckCircle2, Copy } from '@lucide/vue'
import { DatePicker } from '@mts241alikhlash/ui'
import { Alert, AlertDescription, AlertTitle } from '@mts241alikhlash/ui/alert'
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
import { Textarea } from '@mts241alikhlash/ui/textarea'
import { toast } from 'vue-sonner'
import type { LetterCategory } from '@/features/correspondence/templates/services/templatesService'
import { reserveNumberSchema } from '../schemas/outgoingSchemas'
import type {
  OutgoingLetter,
  ReserveOutgoingLetterPayload,
} from '../services/outgoingService'
import { todayIsoDate } from '../utils/hijriDate'

const props = defineProps<{
  open: boolean
  categories: LetterCategory[]
  defaultCity: string
  submitting?: boolean
  errorMessage?: string | null
  reservedLetter?: OutgoingLetter | null
}>()

const emit = defineEmits<{
  'update:open': [value: boolean]
  submit: [payload: ReserveOutgoingLetterPayload]
  openEditor: [id: string]
}>()

const activeCategories = computed(() =>
  props.categories.filter((cat) => cat.isActive),
)
const copied = ref(false)

const { handleSubmit, resetForm, values, setFieldValue } = useForm({
  validationSchema: reserveNumberSchema,
  initialValues: {
    categoryId: '',
    letterDate: todayIsoDate(),
    city: props.defaultCity || 'Bandung',
    subject: '',
    recipientSummary: '',
    notes: '',
  },
})

watch(
  () => props.open,
  (isOpen) => {
    if (!isOpen) return
    copied.value = false
    resetForm({
      values: {
        categoryId: activeCategories.value[0]?.id ?? '',
        letterDate: todayIsoDate(),
        city: props.defaultCity || 'Bandung',
        subject: '',
        recipientSummary: '',
        notes: '',
      },
    })
  },
  { immediate: true },
)

function handleCategoryChange(value: AcceptableValue): void {
  if (typeof value === 'string') {
    setFieldValue('categoryId', value)
  }
}

async function copyNumber(): Promise<void> {
  const num = props.reservedLetter?.letterNumber
  if (!num) return
  try {
    await navigator.clipboard.writeText(num)
    copied.value = true
    toast.success('Nomor surat disalin.')
  } catch {
    toast.error('Gagal menyalin nomor surat.')
  }
}

const onSubmit = handleSubmit((form) => {
  emit('submit', {
    categoryId: form.categoryId,
    mode: 'RESERVED_ONLY',
    letterDate: form.letterDate,
    city: form.city.trim(),
    subject: form.subject.trim() || undefined,
    recipientSummary: form.recipientSummary.trim() || null,
    notes: form.notes.trim() || null,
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
      data-testid="reserve-number-dialog"
    >
      <DialogHeader standard>
        <DialogTitle>Reservasi Nomor Surat</DialogTitle>
        <DialogDescription>
          Pesan nomor surat keluar baru secara atomik sebelum redaksi surat
          diselesaikan.
        </DialogDescription>
      </DialogHeader>

      <template v-if="reservedLetter">
        <DialogBody class="space-y-3">
          <Alert class="border-success/30 bg-success/10 text-success">
            <CheckCircle2 class="size-4" />
            <AlertTitle>Nomor Surat Berhasil Dipesan</AlertTitle>
            <AlertDescription class="space-y-2">
              <p class="text-md font-semibold tabular-nums">
                {{ reservedLetter.letterNumber }}
              </p>
              <Button
                type="button"
                variant="outline"
                size="xs"
                @click="() => void copyNumber()"
              >
                <Copy aria-hidden="true" />
                {{ copied ? 'Tersalin' : 'Salin Nomor' }}
              </Button>
            </AlertDescription>
          </Alert>
        </DialogBody>

        <DialogFooter
          standard
          class="justify-between"
        >
          <Button
            type="button"
            variant="outline"
            @click="emit('update:open', false)"
          >
            Tutup
          </Button>
          <Button
            type="button"
            @click="emit('openEditor', reservedLetter.id)"
          >
            Lengkapi Isi Surat
          </Button>
        </DialogFooter>
      </template>

      <form
        v-else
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
            v-slot="{ value }"
            name="categoryId"
            label="Kategori Surat"
            required
          >
            <Select
              :model-value="value"
              :disabled="submitting"
              @update:model-value="handleCategoryChange"
            >
              <FormControl>
                <SelectTrigger class="w-full">
                  <SelectValue placeholder="Pilih kategori" />
                </SelectTrigger>
              </FormControl>
              <SelectContent>
                <SelectItem
                  v-for="cat in activeCategories"
                  :key="cat.id"
                  :value="cat.id"
                >
                  {{ cat.code }} — {{ cat.name }}
                </SelectItem>
              </SelectContent>
            </Select>
          </FloatingField>

          <div class="grid gap-3 sm:grid-cols-2">
            <FloatingLabelField
              label="Tanggal Surat"
              required
              floating
            >
              <DatePicker
                :model-value="values.letterDate"
                allow-future-dates
                :disabled="submitting"
                @update:model-value="(val) => setFieldValue('letterDate', val)"
              />
            </FloatingLabelField>

            <FloatingField
              v-slot="{ componentField }"
              name="city"
              label="Kota"
              required
            >
              <FormControl>
                <Input
                  v-bind="componentField"
                  name="city"
                  :disabled="submitting"
                />
              </FormControl>
            </FloatingField>
          </div>

          <FloatingField
            v-slot="{ componentField }"
            name="subject"
            label="Perihal (Opsional)"
          >
            <FormControl>
              <Input
                v-bind="componentField"
                name="subject"
                :disabled="submitting"
              />
            </FormControl>
          </FloatingField>

          <FloatingField
            v-slot="{ componentField }"
            name="recipientSummary"
            label="Ringkasan Tujuan (Opsional)"
          >
            <FormControl>
              <Input
                v-bind="componentField"
                name="recipientSummary"
                :disabled="submitting"
              />
            </FormControl>
          </FloatingField>

          <FloatingField
            v-slot="{ componentField }"
            name="notes"
            label="Catatan (Opsional)"
            always-float
          >
            <FormControl>
              <Textarea
                v-bind="componentField"
                name="notes"
                rows="2"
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
            {{ submitting ? 'Memesan...' : 'Pesan Nomor' }}
          </Button>
        </DialogFooter>
      </form>
    </DialogContent>
  </Dialog>
</template>
