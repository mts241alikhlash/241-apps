<script setup lang="ts">
import type { ColumnDef } from '@tanstack/vue-table'
import { onMounted, ref, toRaw } from 'vue'
import { Alert, AlertDescription } from '@mts241alikhlash/ui/alert'
import { Button } from '@mts241alikhlash/ui/button'
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from '@mts241alikhlash/ui/card'
import { FloatingLabelField } from '@mts241alikhlash/ui/form'
import { Input } from '@mts241alikhlash/ui/input'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@mts241alikhlash/ui/select'
import { DataTable, DatePicker } from '@mts241alikhlash/ui'
import {
  raporFormatApi,
  type RaporFormatSettings,
  type ScaleBand,
} from '../api/raporFormatApi'

type Section = 'identity' | 'conductScale'
type SettingsTextField = 'printPlace' | 'printDate'

const LETTERS = ['A', 'B', 'C', 'D'] as const

const IDENTITY_FIELDS: {
  key: SettingsTextField
  label: string
  type: 'text' | 'date'
  maxlength: number
}[] = [
  { key: 'printPlace', label: 'Tempat cetak', type: 'text', maxlength: 100 },
  { key: 'printDate', label: 'Tanggal cetak', type: 'date', maxlength: 10 },
]

const printedValue = (key: SettingsTextField) => {
  const value = settings.value?.[key]
  if (!value) return '-'
  return key === 'printDate'
    ? new Intl.DateTimeFormat('id-ID', {
        day: 'numeric',
        month: 'long',
        year: 'numeric',
        timeZone: 'UTC',
      }).format(new Date(value))
    : value
}

const SCALES: { key: 'conductScale'; title: string }[] = [
  { key: 'conductScale', title: 'Predikat sikap dan ekstrakurikuler' },
]

const settings = ref<RaporFormatSettings | null>(null)
const editing = ref<Section | null>(null)
const draft = ref<RaporFormatSettings | null>(null)
const error = ref<string | null>(null)
const saved = ref(false)
const saving = ref(false)

async function load() {
  try {
    const res = await raporFormatApi.getSettings()
    settings.value = res.data.data
  } catch {
    error.value = 'Pengaturan rapor tidak dapat dimuat.'
  }
}

function startEdit(section: Section) {
  if (!settings.value) return
  draft.value = structuredClone(toRaw(settings.value))
  editing.value = section
  error.value = null
  saved.value = false
}

function cancelEdit() {
  if (draft.value) settings.value = draft.value
  draft.value = null
  editing.value = null
}

async function save() {
  if (!settings.value) return
  saving.value = true
  error.value = null
  saved.value = false
  try {
    const res = await raporFormatApi.saveSettings(settings.value)
    settings.value = res.data.data
    draft.value = null
    editing.value = null
    saved.value = true
  } catch {
    error.value =
      'Pengaturan gagal disimpan. Periksa skala nilai (mulai 0, urut dari nilai tertinggi).'
  } finally {
    saving.value = false
  }
}

function updateField(field: SettingsTextField, value: string | number) {
  if (!settings.value) return
  settings.value = { ...settings.value, [field]: String(value ?? '') }
}

const SCALE_COLUMNS: ColumnDef<ScaleBand>[] = [
  {
    accessorKey: 'minScore',
    header: 'Minimum',
    meta: { align: 'center', mobileLabel: 'Minimum' },
  },
  {
    accessorKey: 'letter',
    header: 'Huruf',
    meta: { align: 'center', mobileLabel: 'Huruf' },
  },
  {
    accessorKey: 'label',
    header: 'Predikat',
    meta: {
      align: 'left',
      mobileLabel: 'Predikat',
      mobileValue: (row: ScaleBand) => row.label || '-',
    },
    cell: ({ row }) => row.original.label || '-',
  },
]

function addBand(scale: ScaleBand[]) {
  scale.push({ minScore: 0, letter: 'D', label: '' })
}

function removeBand(scale: ScaleBand[], index: number) {
  scale.splice(index, 1)
}

onMounted(() => void load())
</script>
<template>
  <Card
    gap="none"
    class="shrink-0"
  >
    <CardHeader standard>
      <CardTitle
        size="lg"
        class="truncate"
        >Pengaturan Rapor</CardTitle
      >
    </CardHeader>

    <CardContent
      variant="standard"
      class="space-y-4"
    >
      <Alert
        v-if="error"
        variant="destructive"
      >
        <AlertDescription>{{ error }}</AlertDescription>
      </Alert>
      <p
        v-if="saved"
        role="status"
        class="text-control text-success"
      >
        Pengaturan tersimpan.
      </p>

      <Card gap="none">
        <CardHeader standard>
          <CardTitle size="md">Cetak rapor</CardTitle>
          <div
            v-if="editing === 'identity'"
            class="flex items-center gap-2"
          >
            <Button
              variant="outline"
              :disabled="saving"
              @click="cancelEdit"
            >
              Batal
            </Button>
            <Button
              :disabled="saving"
              @click="save"
            >
              {{ saving ? 'Menyimpan...' : 'Simpan' }}
            </Button>
          </div>
          <Button
            v-else-if="settings"
            variant="outline"
            @click="startEdit('identity')"
          >
            Ubah
          </Button>
        </CardHeader>

        <CardContent
          variant="standard"
          class="space-y-4"
        >
          <div
            v-if="settings && editing !== 'identity'"
            class="grid gap-4 md:grid-cols-2"
          >
            <div
              v-for="field in IDENTITY_FIELDS"
              :key="field.key"
              class="space-y-1"
            >
              <p class="text-control text-muted-foreground">
                {{ field.label }}
              </p>
              <p class="text-control">{{ printedValue(field.key) }}</p>
            </div>
          </div>

          <div
            v-else-if="settings"
            class="grid gap-4 md:grid-cols-2"
          >
            <FloatingLabelField
              v-for="field in IDENTITY_FIELDS"
              :key="field.key"
              :label="field.label"
              floating
            >
              <DatePicker
                v-if="field.type === 'date'"
                :model-value="settings[field.key] ?? ''"
                placeholder="Pilih tanggal"
                allow-future-dates
                @update:model-value="(value) => updateField(field.key, value)"
              />
              <Input
                v-else
                :model-value="settings[field.key] ?? ''"
                :maxlength="field.maxlength"
                @update:model-value="(value) => updateField(field.key, value)"
              />
            </FloatingLabelField>
          </div>
        </CardContent>
      </Card>

      <Card
        v-for="scale in SCALES"
        :key="scale.key"
        gap="none"
      >
        <CardHeader standard>
          <CardTitle size="md">{{ scale.title }}</CardTitle>
          <div
            v-if="editing === scale.key"
            class="flex items-center gap-2"
          >
            <Button
              variant="outline"
              :disabled="saving"
              @click="cancelEdit"
            >
              Batal
            </Button>
            <Button
              :disabled="saving"
              @click="save"
            >
              {{ saving ? 'Menyimpan...' : 'Simpan' }}
            </Button>
          </div>
          <Button
            v-else-if="settings"
            variant="outline"
            @click="startEdit(scale.key)"
          >
            Ubah
          </Button>
        </CardHeader>

        <CardContent
          variant="standard"
          class="space-y-4"
        >
          <template v-if="settings">
            <template v-if="editing === scale.key">
              <div
                v-for="(band, index) in settings[scale.key]"
                :key="index"
                class="grid gap-2 md:grid-cols-[9rem_8rem_1fr_auto] md:items-end"
              >
                <FloatingLabelField
                  label="Minimum"
                  floating
                >
                  <Input
                    v-model.number="band.minScore"
                    type="number"
                    min="0"
                    max="100"
                  />
                </FloatingLabelField>
                <FloatingLabelField
                  label="Huruf"
                  floating
                >
                  <Select v-model="band.letter">
                    <SelectTrigger class="w-full">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem
                        v-for="letter in LETTERS"
                        :key="letter"
                        :value="letter"
                      >
                        {{ letter }}
                      </SelectItem>
                    </SelectContent>
                  </Select>
                </FloatingLabelField>
                <FloatingLabelField
                  label="Predikat"
                  floating
                >
                  <Input
                    v-model="band.label"
                    maxlength="60"
                  />
                </FloatingLabelField>
                <Button
                  variant="outline"
                  @click="removeBand(settings[scale.key], index)"
                >
                  Hapus
                </Button>
              </div>
              <div class="flex justify-end">
                <Button
                  variant="outline"
                  @click="addBand(settings[scale.key])"
                >
                  Tambah predikat
                </Button>
              </div>
            </template>

            <DataTable
              v-else
              mobile="cards"
              :columns="SCALE_COLUMNS"
              :data="settings[scale.key]"
              hide-per-page
              hide-pagination
            />
          </template>
        </CardContent>
      </Card>
    </CardContent>
  </Card>
</template>
