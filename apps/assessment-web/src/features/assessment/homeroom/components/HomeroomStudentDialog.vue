<script setup lang="ts">
import { computed, ref, useId, watch } from 'vue'
import { Loader2, Plus, Trash2 } from '@lucide/vue'
import { FormattedNumberInput } from '@mts241alikhlash/ui'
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
  type AcceptableValue,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@mts241alikhlash/ui/select'
import { Textarea } from '@mts241alikhlash/ui/textarea'
import type { HomeroomStudent, PredicateLetter } from '../api/homeroomApi'

const props = defineProps<{
  student: HomeroomStudent | null
  isEvenSemester: boolean
  saving: boolean
}>()

const open = defineModel<boolean>('open', { required: true })
const emit = defineEmits<{ save: [student: HomeroomStudent] }>()

const NONE = 'none'
const PREDICATES: PredicateLetter[] = ['A', 'B', 'C', 'D']
const PERSONALITY = [
  ['worshipConduct', 'Ketaatan beribadah'],
  ['moralConduct', 'Peningkatan akhlaq'],
  ['diligence', 'Kerajinan'],
  ['discipline', 'Kedisiplinan'],
  ['neatness', 'Kerapihan'],
  ['cleanliness', 'Kebersihan'],
] as const
const ABSENCE = [
  ['sickDays', 'Sakit'],
  ['excusedDays', 'Izin'],
  ['absentDays', 'Tanpa keterangan'],
] as const

const id = useId()
const form = ref<HomeroomStudent | null>(null)

watch(
  () => [open.value, props.student] as const,
  ([isOpen, student]) => {
    if (isOpen && student) form.value = structuredClone(student)
  },
  { immediate: true },
)

const textField = (field: 'promotionTarget' | 'homeroomNote') =>
  computed({
    get: () => form.value?.[field] ?? '',
    set: (value: string | number) => {
      if (form.value) form.value[field] = String(value) || null
    },
  })
const promotionTarget = textField('promotionTarget')
const homeroomNote = textField('homeroomNote')

const fromSelect = <T extends string>(value: AcceptableValue): T | null =>
  value === NONE ? null : (value as T)

function addExtracurricular() {
  form.value?.extracurriculars.push({ name: '', score: null, grade: null })
}

function removeExtracurricular(index: number) {
  form.value?.extracurriculars.splice(index, 1)
}

function submit() {
  if (!form.value) return
  emit('save', {
    ...form.value,
    extracurriculars: form.value.extracurriculars.filter(
      (item) => item.name.trim() !== '',
    ),
  })
}
</script>

<template>
  <Dialog
    :open="open"
    @update:open="(value) => !saving && (open = value)"
  >
    <DialogContent
      size="xl"
      @open-auto-focus.prevent
    >
      <DialogHeader standard>
        <DialogTitle>{{ student?.studentName ?? 'Data Rapor' }}</DialogTitle>
        <DialogDescription>
          Ubah ekstrakurikuler, kepribadian, ketidakhadiran, dan catatan wali
          kelas.
        </DialogDescription>
      </DialogHeader>

      <DialogBody
        v-if="form"
        class="space-y-4"
      >
        <form
          :id="`${id}-form`"
          class="space-y-4"
          @submit.prevent="submit"
        >
          <section class="space-y-2">
            <h3 class="text-md font-medium">Ekstrakurikuler</h3>
            <div
              v-for="(item, index) in form.extracurriculars"
              :key="index"
              class="grid grid-cols-[1fr_6rem_6rem_auto] items-end gap-2"
            >
              <FloatingLabelField
                label="Nama"
                :for="`${id}-ex-name-${index}`"
                floating
              >
                <Input
                  :id="`${id}-ex-name-${index}`"
                  v-model="item.name"
                  maxlength="100"
                />
              </FloatingLabelField>
              <FloatingLabelField
                label="Nilai"
                :for="`${id}-ex-score-${index}`"
                floating
              >
                <FormattedNumberInput
                  :id="`${id}-ex-score-${index}`"
                  :model-value="item.score"
                  numeric
                  :max-digits="3"
                  @update:model-value="
                    (v) => (item.score = Number(v) ? Number(v) : null)
                  "
                />
              </FloatingLabelField>
              <FloatingLabelField
                label="Predikat"
                :for="`${id}-ex-grade-${index}`"
                floating
              >
                <Select
                  :model-value="item.grade ?? NONE"
                  @update:model-value="(v) => (item.grade = fromSelect(v))"
                >
                  <SelectTrigger
                    :id="`${id}-ex-grade-${index}`"
                    class="w-full"
                  >
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem :value="NONE">-</SelectItem>
                    <SelectItem
                      v-for="p in PREDICATES"
                      :key="p"
                      :value="p"
                    >
                      {{ p }}
                    </SelectItem>
                  </SelectContent>
                </Select>
              </FloatingLabelField>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                :aria-label="`Hapus ekstrakurikuler ${index + 1}`"
                @click="removeExtracurricular(index)"
              >
                <Trash2 />
              </Button>
            </div>
            <Button
              type="button"
              variant="outline"
              @click="addExtracurricular"
            >
              <Plus />
              Tambah Ekstrakurikuler
            </Button>
          </section>

          <section class="space-y-2">
            <h3 class="text-md font-medium">Kepribadian</h3>
            <div class="grid gap-x-4 gap-y-2 sm:grid-cols-3">
              <FloatingLabelField
                v-for="[field, label] in PERSONALITY"
                :key="field"
                :label="label"
                :for="`${id}-${field}`"
                floating
              >
                <Select
                  :model-value="form[field] ?? NONE"
                  @update:model-value="
                    (v) => form && (form[field] = fromSelect(v))
                  "
                >
                  <SelectTrigger
                    :id="`${id}-${field}`"
                    class="w-full"
                  >
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem :value="NONE">-</SelectItem>
                    <SelectItem
                      v-for="p in PREDICATES"
                      :key="p"
                      :value="p"
                    >
                      {{ p }}
                    </SelectItem>
                  </SelectContent>
                </Select>
              </FloatingLabelField>
            </div>
          </section>

          <section class="space-y-2">
            <h3 class="text-md font-medium">Ketidakhadiran</h3>
            <div class="grid gap-x-4 gap-y-2 sm:grid-cols-3">
              <FloatingLabelField
                v-for="[field, label] in ABSENCE"
                :key="field"
                :label="label"
                :for="`${id}-${field}`"
                floating
              >
                <FormattedNumberInput
                  :id="`${id}-${field}`"
                  :model-value="form[field]"
                  numeric
                  suffix=" hari"
                  :max-digits="3"
                  @update:model-value="
                    (v) => form && (form[field] = Number(v) || 0)
                  "
                />
              </FloatingLabelField>
            </div>
          </section>

          <div
            v-if="isEvenSemester"
            class="grid gap-x-4 gap-y-2 sm:grid-cols-2"
          >
            <FloatingLabelField
              label="Kenaikan kelas"
              :for="`${id}-promotion`"
              floating
            >
              <Select
                :model-value="form.promotionStatus ?? NONE"
                @update:model-value="
                  (v) => form && (form.promotionStatus = fromSelect(v))
                "
              >
                <SelectTrigger
                  :id="`${id}-promotion`"
                  class="w-full"
                >
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem :value="NONE">-</SelectItem>
                  <SelectItem value="PROMOTED">Naik ke kelas</SelectItem>
                  <SelectItem value="RETAINED">Tinggal di kelas</SelectItem>
                </SelectContent>
              </Select>
            </FloatingLabelField>
            <FloatingLabelField
              label="Kelas tujuan"
              :for="`${id}-target`"
              floating
            >
              <Input
                :id="`${id}-target`"
                v-model="promotionTarget"
                maxlength="50"
              />
            </FloatingLabelField>
          </div>

          <FloatingLabelField
            label="Catatan wali kelas"
            :for="`${id}-note`"
            floating
          >
            <Textarea
              :id="`${id}-note`"
              v-model="homeroomNote"
              rows="3"
              maxlength="500"
            />
          </FloatingLabelField>
        </form>
      </DialogBody>

      <DialogFooter
        standard
        class="justify-between"
      >
        <Button
          type="button"
          variant="outline"
          :disabled="saving"
          @click="open = false"
        >
          Batal
        </Button>
        <Button
          type="submit"
          :form="`${id}-form`"
          :disabled="saving"
        >
          <Loader2
            v-if="saving"
            class="animate-spin"
          />
          Simpan
        </Button>
      </DialogFooter>
    </DialogContent>
  </Dialog>
</template>
