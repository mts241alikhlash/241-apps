<script setup lang="ts">
import { ref } from 'vue'
import { ArrowDown, ArrowUp, Plus, Trash2 } from '@lucide/vue'
import { Button } from '@mts241alikhlash/ui/button'
import { FloatingLabelField } from '@mts241alikhlash/ui/form'
import { Input } from '@mts241alikhlash/ui/input'
import { Textarea } from '@mts241alikhlash/ui/textarea'
import type { DecreeSections } from '../services/templatesService'

type StringListKey = 'considering' | 'recalling' | 'noticing' | 'copies'

type FocusTarget =
  | { kind: 'headerTitle' }
  | { kind: 'aboutTitle' }
  | { kind: 'list'; key: StringListKey; index: number }
  | { kind: 'decisionContent'; index: number }

const props = withDefaults(
  defineProps<{
    placeholders?: readonly { token: string; label: string }[]
    disabled?: boolean
  }>(),
  {
    disabled: false,
  },
)

const model = defineModel<DecreeSections>({ required: true })

const ORDINALS = [
  'KESATU',
  'KEDUA',
  'KETIGA',
  'KEEMPAT',
  'KELIMA',
  'KEENAM',
  'KETUJUH',
  'KEDELAPAN',
  'KESEMBILAN',
  'KESEPULUH',
]

const STRING_SECTIONS: readonly {
  key: StringListKey
  title: string
  addLabel: string
  itemLabel: string
}[] = [
  {
    key: 'considering',
    title: 'Menimbang',
    addLabel: 'Tambah Menimbang',
    itemLabel: 'Poin Menimbang',
  },
  {
    key: 'recalling',
    title: 'Mengingat',
    addLabel: 'Tambah Mengingat',
    itemLabel: 'Poin Mengingat',
  },
  {
    key: 'noticing',
    title: 'Memperhatikan',
    addLabel: 'Tambah Memperhatikan',
    itemLabel: 'Poin Memperhatikan',
  },
]

const focusTarget = ref<FocusTarget>({ kind: 'aboutTitle' })

function cloneSections(next: Partial<DecreeSections>): DecreeSections {
  return {
    headerTitle: next.headerTitle ?? model.value.headerTitle,
    aboutTitle: next.aboutTitle ?? model.value.aboutTitle,
    considering: next.considering ?? [...model.value.considering],
    recalling: next.recalling ?? [...model.value.recalling],
    noticing: next.noticing ?? [...model.value.noticing],
    decisions:
      next.decisions ?? model.value.decisions.map((item) => ({ ...item })),
    copies: next.copies ?? [...model.value.copies],
  }
}

function updateHeaderTitle(value: string | number): void {
  model.value = cloneSections({ headerTitle: String(value) })
}

function updateAboutTitle(value: string | number): void {
  model.value = cloneSections({ aboutTitle: String(value) })
}

function addStringItem(key: StringListKey): void {
  const next = [...model.value[key], '']
  model.value = cloneSections({ [key]: next })
  focusTarget.value = { kind: 'list', key, index: next.length - 1 }
}

function updateStringItem(
  key: StringListKey,
  index: number,
  value: string | number,
): void {
  const next = [...model.value[key]]
  next[index] = String(value)
  model.value = cloneSections({ [key]: next })
}

function removeStringItem(key: StringListKey, index: number): void {
  const next = model.value[key].filter((_, idx) => idx !== index)
  model.value = cloneSections({ [key]: next })
}

function moveStringItem(
  key: StringListKey,
  index: number,
  direction: -1 | 1,
): void {
  const target = index + direction
  const items = [...model.value[key]]
  if (target < 0 || target >= items.length) return
  const current = items[index]
  items[index] = items[target]
  items[target] = current
  model.value = cloneSections({ [key]: items })
}

function nextOrdinalLabel(index: number): string {
  return ORDINALS[index] ?? `DIKTUM ${index + 1}`
}

function addDecision(): void {
  const next = [
    ...model.value.decisions.map((item) => ({ ...item })),
    { ordinal: nextOrdinalLabel(model.value.decisions.length), content: '' },
  ]
  model.value = cloneSections({ decisions: next })
  focusTarget.value = { kind: 'decisionContent', index: next.length - 1 }
}

function updateDecisionField(
  index: number,
  field: 'ordinal' | 'content',
  value: string | number,
): void {
  const next = model.value.decisions.map((item, idx) =>
    idx === index ? { ...item, [field]: String(value) } : { ...item },
  )
  model.value = cloneSections({ decisions: next })
}

function removeDecision(index: number): void {
  if (model.value.decisions.length <= 1) return
  const next = model.value.decisions
    .filter((_, idx) => idx !== index)
    .map((item) => ({ ...item }))
  model.value = cloneSections({ decisions: next })
}

function moveDecision(index: number, direction: -1 | 1): void {
  const target = index + direction
  const items = model.value.decisions.map((item) => ({ ...item }))
  if (target < 0 || target >= items.length) return
  const current = items[index]
  items[index] = items[target]
  items[target] = current
  model.value = cloneSections({ decisions: items })
}

function insertToken(token: string): void {
  if (props.disabled) return
  const target = focusTarget.value
  if (target.kind === 'headerTitle') {
    updateHeaderTitle(`${model.value.headerTitle}${token}`)
    return
  }
  if (target.kind === 'list') {
    const existing = model.value[target.key][target.index]
    if (existing !== undefined) {
      updateStringItem(target.key, target.index, `${existing}${token}`)
      return
    }
  }
  if (target.kind === 'decisionContent') {
    const existing = model.value.decisions[target.index]
    if (existing) {
      updateDecisionField(
        target.index,
        'content',
        `${existing.content}${token}`,
      )
      return
    }
  }
  updateAboutTitle(`${model.value.aboutTitle}${token}`)
}
</script>

<template>
  <div class="space-y-4 rounded-md border p-3">
    <div
      v-if="placeholders?.length"
      class="flex flex-wrap items-center gap-1.5 rounded-md border bg-muted/20 p-2"
    >
      <span class="text-control text-muted-foreground">Sisipkan Variabel:</span>
      <Button
        v-for="item in placeholders"
        :key="item.token"
        type="button"
        variant="outline"
        size="xs"
        :disabled="disabled"
        @click="insertToken(item.token)"
      >
        <span>{{ item.label }}</span>
        <span class="text-muted-foreground">{{ item.token }}</span>
      </Button>
    </div>

    <div class="space-y-3">
      <FloatingLabelField
        label="Judul Surat Keputusan"
        required
        :floating="Boolean(model.headerTitle)"
      >
        <Input
          :model-value="model.headerTitle"
          :disabled="disabled"
          @focus="focusTarget = { kind: 'headerTitle' }"
          @update:model-value="updateHeaderTitle"
        />
      </FloatingLabelField>

      <FloatingLabelField
        label="Tentang"
        required
        always-float
      >
        <Textarea
          :model-value="model.aboutTitle"
          rows="2"
          :disabled="disabled"
          @focus="focusTarget = { kind: 'aboutTitle' }"
          @update:model-value="updateAboutTitle"
        />
      </FloatingLabelField>
    </div>

    <div
      v-for="section in STRING_SECTIONS"
      :key="section.key"
      class="space-y-2 rounded-md border bg-muted/20 p-3"
    >
      <div class="flex items-center justify-between gap-2">
        <p class="text-control font-semibold text-foreground">
          {{ section.title }}
        </p>
        <Button
          v-if="!disabled"
          type="button"
          variant="outline"
          size="xs"
          :data-testid="`decree-add-${section.key}`"
          @click="addStringItem(section.key)"
        >
          <Plus aria-hidden="true" />
          {{ section.addLabel }}
        </Button>
      </div>

      <p
        v-if="model[section.key].length === 0"
        class="text-control text-muted-foreground"
      >
        Belum ada poin {{ section.title.toLowerCase() }}.
      </p>

      <div
        v-for="(item, index) in model[section.key]"
        :key="`${section.key}-${index}`"
        class="flex items-start gap-2"
      >
        <FloatingLabelField
          :label="`${section.itemLabel} ${index + 1}`"
          always-float
          class="flex-1"
        >
          <Textarea
            :model-value="item"
            rows="2"
            :disabled="disabled"
            @focus="focusTarget = { kind: 'list', key: section.key, index }"
            @update:model-value="
              (val: string | number) =>
                updateStringItem(section.key, index, val)
            "
          />
        </FloatingLabelField>
        <div
          v-if="!disabled"
          class="flex shrink-0 items-center gap-1 pt-3"
        >
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            :aria-label="`Naikkan ${section.title} ${index + 1}`"
            :disabled="index === 0"
            :data-testid="`decree-${section.key}-move-up-${index}`"
            @click="moveStringItem(section.key, index, -1)"
          >
            <ArrowUp />
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            :aria-label="`Turunkan ${section.title} ${index + 1}`"
            :disabled="index === model[section.key].length - 1"
            :data-testid="`decree-${section.key}-move-down-${index}`"
            @click="moveStringItem(section.key, index, 1)"
          >
            <ArrowDown />
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            :aria-label="`Hapus ${section.title} ${index + 1}`"
            :data-testid="`decree-${section.key}-remove-${index}`"
            @click="removeStringItem(section.key, index)"
          >
            <Trash2 class="text-destructive" />
          </Button>
        </div>
      </div>
    </div>

    <div class="space-y-2 rounded-md border bg-muted/20 p-3">
      <div class="flex items-center justify-between gap-2">
        <p class="text-control font-semibold text-foreground">
          Memutuskan / Diktum
        </p>
        <Button
          v-if="!disabled"
          type="button"
          variant="outline"
          size="xs"
          data-testid="decree-add-decision"
          @click="addDecision"
        >
          <Plus aria-hidden="true" />
          Tambah Diktum
        </Button>
      </div>

      <div
        v-for="(decision, index) in model.decisions"
        :key="`decision-${index}`"
        class="flex flex-col gap-2 rounded-md border bg-background p-2 sm:flex-row sm:items-start"
      >
        <FloatingLabelField
          label="Diktum"
          required
          :floating="Boolean(decision.ordinal)"
          class="sm:w-36"
        >
          <Input
            :model-value="decision.ordinal"
            :disabled="disabled"
            @update:model-value="
              (val: string | number) =>
                updateDecisionField(index, 'ordinal', val)
            "
          />
        </FloatingLabelField>

        <FloatingLabelField
          label="Isi Keputusan"
          required
          always-float
          class="flex-1"
        >
          <Textarea
            :model-value="decision.content"
            rows="2"
            :disabled="disabled"
            @focus="focusTarget = { kind: 'decisionContent', index }"
            @update:model-value="
              (val: string | number) =>
                updateDecisionField(index, 'content', val)
            "
          />
        </FloatingLabelField>

        <div
          v-if="!disabled"
          class="flex shrink-0 items-center gap-1 pt-3"
        >
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            :aria-label="`Naikkan diktum ${index + 1}`"
            :disabled="index === 0"
            :data-testid="`decree-decisions-move-up-${index}`"
            @click="moveDecision(index, -1)"
          >
            <ArrowUp />
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            :aria-label="`Turunkan diktum ${index + 1}`"
            :disabled="index === model.decisions.length - 1"
            :data-testid="`decree-decisions-move-down-${index}`"
            @click="moveDecision(index, 1)"
          >
            <ArrowDown />
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            :aria-label="`Hapus diktum ${index + 1}`"
            :disabled="model.decisions.length <= 1"
            :data-testid="`decree-decisions-remove-${index}`"
            @click="removeDecision(index)"
          >
            <Trash2 class="text-destructive" />
          </Button>
        </div>
      </div>
    </div>

    <div class="space-y-2 rounded-md border bg-muted/20 p-3">
      <div class="flex items-center justify-between gap-2">
        <p class="text-control font-semibold text-foreground">Tembusan</p>
        <Button
          v-if="!disabled"
          type="button"
          variant="outline"
          size="xs"
          data-testid="decree-add-copies"
          @click="addStringItem('copies')"
        >
          <Plus aria-hidden="true" />
          Tambah Tembusan
        </Button>
      </div>

      <p
        v-if="model.copies.length === 0"
        class="text-control text-muted-foreground"
      >
        Belum ada tembusan.
      </p>

      <div
        v-for="(copyItem, index) in model.copies"
        :key="`copy-${index}`"
        class="flex items-start gap-2"
      >
        <FloatingLabelField
          :label="`Tembusan ${index + 1}`"
          :floating="Boolean(copyItem)"
          class="flex-1"
        >
          <Input
            :model-value="copyItem"
            :disabled="disabled"
            @focus="focusTarget = { kind: 'list', key: 'copies', index }"
            @update:model-value="
              (val: string | number) => updateStringItem('copies', index, val)
            "
          />
        </FloatingLabelField>
        <div
          v-if="!disabled"
          class="flex shrink-0 items-center gap-1 pt-3"
        >
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            :aria-label="`Naikkan Tembusan ${index + 1}`"
            :disabled="index === 0"
            :data-testid="`decree-copies-move-up-${index}`"
            @click="moveStringItem('copies', index, -1)"
          >
            <ArrowUp />
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            :aria-label="`Turunkan Tembusan ${index + 1}`"
            :disabled="index === model.copies.length - 1"
            :data-testid="`decree-copies-move-down-${index}`"
            @click="moveStringItem('copies', index, 1)"
          >
            <ArrowDown />
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            :aria-label="`Hapus Tembusan ${index + 1}`"
            :data-testid="`decree-copies-remove-${index}`"
            @click="removeStringItem('copies', index)"
          >
            <Trash2 class="text-destructive" />
          </Button>
        </div>
      </div>
    </div>
  </div>
</template>
