<script setup lang="ts">
import { toTypedSchema } from '@mts241alikhlash/ui/form'
import { useForm } from 'vee-validate'
import * as z from 'zod'
import { FormattedNumberInput } from '@mts241alikhlash/ui'
import { Badge } from '@mts241alikhlash/ui/badge'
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
import { CheckCircle2, Loader2, RotateCcw, Save } from '@lucide/vue'
import { computed, watch } from 'vue'
import { useAssessmentWeights } from '../composables/useAssessmentWeights'
import {
  ASSESSMENT_WEIGHT_TOTAL,
  SUMATIF_TYPES,
  SUMATIF_TYPE_LABELS,
  WEIGHT_PARTS,
  WEIGHT_PART_LABELS,
  type SumatifType,
  type WeightPart,
} from '../types'

const props = defineProps<{
  teachingAssignmentId: string | null
  subjectName?: string
  classroomCode?: string
}>()

const open = defineModel<boolean>('open', { required: true })

const emit = defineEmits<{
  saved: [teachingAssignmentId: string]
}>()

const {
  weights,
  shares,
  sharesTotal,
  sharesValid,
  loading,
  isSaving,
  total,
  isBalanced,
  remaining,
  fetch,
  save,
  applyDefault,
} = useAssessmentWeights()

const weightRule = z
  .number({ error: 'Bobot harus berupa angka.' })
  .min(0, 'Bobot minimal 0%.')
  .max(100, 'Bobot maksimal 100%.')

const formSchema = toTypedSchema(
  z
    .object({
      SUMATIF: weightRule,
      FINAL: weightRule,
    })
    .refine(
      (vals) =>
        WEIGHT_PARTS.reduce((sum, part) => sum + vals[part], 0) ===
        ASSESSMENT_WEIGHT_TOTAL,
      { message: 'Total bobot harus 100%.', path: ['FINAL'] },
    ),
)

const { handleSubmit, resetForm, setValues } = useForm({
  validationSchema: formSchema,
  initialValues: {
    SUMATIF: 0,
    FINAL: 0,
  },
})

watch(
  [open, () => props.teachingAssignmentId],
  async ([isOpen, assignmentId]) => {
    if (!isOpen || !assignmentId) return
    await fetch(assignmentId)
    resetForm({ values: { ...weights.value } })
  },
  { immediate: true },
)

const PART_COLORS: Record<WeightPart, string> = {
  SUMATIF: 'bg-info',
  FINAL: 'bg-destructive',
}

const PART_BADGE_VARIANTS: Record<WeightPart, 'info' | 'destructive'> = {
  SUMATIF: 'info',
  FINAL: 'destructive',
}

const SAMPLE_SCORES: Record<WeightPart, number> = {
  SUMATIF: 83,
  FINAL: 87,
}

const usedParts = computed(() =>
  WEIGHT_PARTS.filter((part) => weights.value[part] > 0),
)

const sampleResult = computed(() => {
  if (!isBalanced.value || usedParts.value.length === 0) return null
  const sum = usedParts.value.reduce(
    (acc, part) => acc + SAMPLE_SCORES[part] * weights.value[part],
    0,
  )
  return Math.floor(Number((sum / 100).toFixed(6)) + 0.5)
})

function setWeight(part: WeightPart, value: number) {
  weights.value = {
    ...weights.value,
    [part]: Math.min(Math.max(value, 0), 100),
  }
}

function setShare(
  type: SumatifType,
  value: string | number | null | undefined,
) {
  const numeric = Number(value ?? 0)
  shares.value = {
    ...shares.value,
    [type]: Number.isFinite(numeric) ? Math.min(Math.max(numeric, 0), 100) : 0,
  }
}

function handleApplyDefault() {
  applyDefault()
  setValues({ ...weights.value })
}

const onSubmit = handleSubmit(async (values) => {
  if (!props.teachingAssignmentId) return
  weights.value = { ...values }
  const saved = await save(props.teachingAssignmentId)
  if (saved) {
    emit('saved', props.teachingAssignmentId)
    open.value = false
  }
})
</script>

<template>
  <Dialog v-model:open="open">
    <DialogContent
      size="xl"
      @open-auto-focus.prevent
    >
      <DialogHeader standard>
        <DialogTitle>Bobot Penilaian</DialogTitle>
        <DialogDescription>
          <template v-if="subjectName && classroomCode">
            Atur bobot Sumatif dan ASAS untuk {{ subjectName }} ({{
              classroomCode
            }}) agar total 100%, sama seperti bobot di RDM.
          </template>
          <template v-else>
            Atur bobot Sumatif dan ASAS agar total 100%, sama seperti bobot di
            RDM.
          </template>
        </DialogDescription>
      </DialogHeader>

      <DialogBody class="space-y-4">
        <div
          v-if="!teachingAssignmentId || loading"
          class="flex items-center justify-center py-6 text-muted-foreground"
        >
          <Loader2 class="size-5 animate-spin" />
        </div>

        <form
          v-else
          id="assessment-weight-form"
          class="grid gap-4 sm:grid-cols-[1.2fr_1fr] sm:items-start"
          @submit.prevent="onSubmit"
        >
          <div class="space-y-3">
            <div class="space-y-2">
              <div class="flex items-center justify-between">
                <span class="text-control font-medium text-muted-foreground"
                  >Distribusi Bobot</span
                >
                <Button
                  type="button"
                  variant="ghost"
                  class="text-muted-foreground"
                  @click="handleApplyDefault"
                >
                  <RotateCcw class="size-4" />
                  Isi Standar
                </Button>
              </div>
              <div
                v-for="part in WEIGHT_PARTS"
                :key="part"
                class="flex items-center gap-2"
              >
                <Badge
                  :variant="PART_BADGE_VARIANTS[part]"
                  class="w-20 justify-start shrink-0"
                >
                  {{ WEIGHT_PART_LABELS[part] }}
                </Badge>
                <div
                  class="flex-1 h-1.5 rounded-full bg-muted/50 overflow-hidden"
                >
                  <div
                    class="h-full rounded-full transition-all duration-300 ease-out"
                    :class="PART_COLORS[part]"
                    :style="{ width: `${weights[part]}%` }"
                  />
                </div>
                <FloatingField
                  v-slot="{ value, handleChange }"
                  :name="part"
                  :label="WEIGHT_PART_LABELS[part]"
                  hide-label
                  class="w-24 shrink-0"
                >
                  <FormControl>
                    <FormattedNumberInput
                      :model-value="value"
                      numeric
                      suffix="%"
                      :max-digits="3"
                      class="text-right"
                      @update:model-value="
                        (next) => {
                          const numeric =
                            next === undefined
                              ? 0
                              : Math.min(Math.max(Number(next), 0), 100)
                          handleChange(numeric)
                          setWeight(part, numeric)
                        }
                      "
                    />
                  </FormControl>
                </FloatingField>
              </div>
            </div>

            <div class="space-y-2 rounded-md border p-3">
              <span class="block text-control font-medium text-muted-foreground"
                >Rincian Sumatif</span
              >
              <div class="grid grid-cols-2 gap-2">
                <label
                  v-for="type in SUMATIF_TYPES"
                  :key="type"
                  class="flex items-center gap-2 text-control"
                >
                  <span class="w-20 shrink-0">{{
                    SUMATIF_TYPE_LABELS[type]
                  }}</span>
                  <FormattedNumberInput
                    :model-value="shares[type]"
                    :aria-label="`Bagian ${SUMATIF_TYPE_LABELS[type]} dalam Sumatif`"
                    numeric
                    suffix="%"
                    :max-digits="3"
                    class="text-right"
                    @update:model-value="(next) => setShare(type, next)"
                  />
                </label>
              </div>
              <p
                class="text-control"
                :class="
                  sharesValid ? 'text-muted-foreground' : 'text-destructive'
                "
              >
                <template v-if="sharesTotal === 0">
                  Kosongkan semua agar Sumatif menjadi rata-rata semua penilaian
                  harian, tugas, praktikum, dan ASTS, dengan nilai kosong
                  dihitung 0.
                </template>
                <template v-else-if="sharesValid">
                  Sumatif dihitung dari rata-rata tiap jenis sesuai bagiannya.
                  Ke RDM, Sumatif dikirim per penilaian bila bagian tiap jenis
                  sebanding dengan jumlah penilaiannya, per jenis bila bagiannya
                  sama, atau sebagai satu nilai bila berbeda. Unduh file RDM
                  untuk melihat jumlah Sumatif yang perlu diatur di RDM.
                </template>
                <template v-else>
                  Rincian Sumatif harus total 100%, sekarang
                  {{ sharesTotal }}%.
                </template>
              </p>
            </div>

            <div
              class="flex items-center justify-between rounded-md border px-3 py-2 text-control transition-colors"
              :class="
                isBalanced
                  ? 'bg-success/10 border-success/30 text-success'
                  : total > 100
                    ? 'bg-destructive/10 border-destructive/30 text-destructive'
                    : 'bg-muted/30 border-border'
              "
            >
              <div class="flex items-center gap-1.5">
                <CheckCircle2
                  v-if="isBalanced"
                  class="size-4 text-success"
                />
                <span class="font-medium">Total</span>
              </div>
              <span class="font-semibold">
                {{ total }}%
                <span
                  v-if="!isBalanced"
                  class="font-normal ml-1"
                  :class="
                    total > 100
                      ? 'text-destructive/80'
                      : 'text-muted-foreground'
                  "
                >
                  ({{
                    remaining > 0
                      ? `kurang ${remaining}`
                      : `lebih ${-remaining}`
                  }})
                </span>
              </span>
            </div>
          </div>

          <div class="rounded-md border bg-muted/30 p-3 text-control space-y-2">
            <span class="block font-medium">Simulasi Nilai</span>
            <template v-if="sampleResult">
              <div class="space-y-1">
                <div
                  v-for="part in usedParts"
                  :key="part"
                  class="flex items-center justify-between text-muted-foreground"
                >
                  <span>{{ WEIGHT_PART_LABELS[part] }}</span>
                  <span>
                    {{ SAMPLE_SCORES[part] }} × {{ weights[part] }}% =
                    <span class="text-foreground font-medium">
                      {{
                        ((SAMPLE_SCORES[part] * weights[part]) / 100).toFixed(1)
                      }}
                    </span>
                  </span>
                </div>
              </div>
              <div class="border-t pt-2 flex items-center justify-between">
                <span class="font-medium">Nilai Akhir (dibulatkan)</span>
                <span class="font-semibold">{{ sampleResult }}</span>
              </div>
            </template>
            <p
              v-else
              class="text-muted-foreground"
            >
              Atur total bobot hingga tepat 100% untuk melihat simulasi nilai
              akhir.
            </p>
          </div>
        </form>
      </DialogBody>

      <DialogFooter
        standard
        class="justify-between"
      >
        <Button
          type="button"
          variant="outline"
          @click="open = false"
        >
          Batal
        </Button>
        <Button
          type="submit"
          form="assessment-weight-form"
          :disabled="
            !teachingAssignmentId ||
            !isBalanced ||
            !sharesValid ||
            isSaving ||
            loading
          "
        >
          <Loader2
            v-if="isSaving"
            class="size-4 animate-spin"
          />
          <Save v-else />
          Simpan
        </Button>
      </DialogFooter>
    </DialogContent>
  </Dialog>
</template>
