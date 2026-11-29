<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { Button } from '@mts241alikhlash/ui/button'
import SubjectLayoutEditor from './SubjectLayoutEditor.vue'
import {
  persisRaporApi,
  type PersisRaporSettings,
  type ScaleBand,
} from '../api/persisRaporApi'

const settings = ref<PersisRaporSettings | null>(null)
const error = ref<string | null>(null)
const saved = ref(false)
const saving = ref(false)

const SCALES = [
  { key: 'subjectScale', title: 'Predikat mata pelajaran' },
  { key: 'conductScale', title: 'Predikat sikap dan ekstrakurikuler' },
] as const

async function load() {
  try {
    const res = await persisRaporApi.getSettings()
    settings.value = res.data.data
  } catch {
    error.value = 'Pengaturan rapor tidak dapat dimuat.'
  }
}

async function save() {
  if (!settings.value) return
  saving.value = true
  error.value = null
  saved.value = false
  try {
    const res = await persisRaporApi.saveSettings(settings.value)
    settings.value = res.data.data
    saved.value = true
  } catch {
    error.value =
      'Pengaturan gagal disimpan. Periksa skala nilai (mulai 0, urut dari nilai tertinggi).'
  } finally {
    saving.value = false
  }
}

function addBand(scale: ScaleBand[]) {
  scale.push({ minScore: 0, letter: 'D', label: '' })
}

function removeBand(scale: ScaleBand[], index: number) {
  scale.splice(index, 1)
}

onMounted(() => void load())
</script>

<template>
  <div class="space-y-6 p-4">
    <div class="flex items-center justify-between gap-2">
      <h1 class="text-xl font-semibold">Pengaturan Rapor Persis</h1>
      <Button
        :disabled="!settings || saving"
        @click="save"
      >
        {{ saving ? 'Menyimpan...' : 'Simpan' }}
      </Button>
    </div>

    <p
      v-if="error"
      role="alert"
      class="text-destructive"
    >
      {{ error }}
    </p>
    <p
      v-if="saved"
      role="status"
    >
      Pengaturan tersimpan.
    </p>

    <template v-if="settings">
      <section class="grid gap-3 md:grid-cols-2">
        <label class="flex flex-col gap-1">
          Alamat madrasah
          <input
            v-model="settings.schoolAddress"
            maxlength="300"
            class="rounded border px-2 py-1"
          />
        </label>
        <label class="flex flex-col gap-1">
          Nama Mudir
          <input
            v-model="settings.principalName"
            maxlength="120"
            class="rounded border px-2 py-1"
          />
        </label>
        <label class="flex flex-col gap-1">
          NIAT Mudir
          <input
            v-model="settings.principalNiat"
            maxlength="40"
            class="rounded border px-2 py-1"
          />
        </label>
        <label class="flex flex-col gap-1">
          Nama Wali Kelas
          <input
            v-model="settings.homeroomName"
            maxlength="120"
            class="rounded border px-2 py-1"
          />
        </label>
        <label class="flex flex-col gap-1">
          NIAT Wali Kelas
          <input
            v-model="settings.homeroomNiat"
            maxlength="40"
            class="rounded border px-2 py-1"
          />
        </label>
      </section>

      <section
        v-for="scale in SCALES"
        :key="scale.key"
        class="space-y-2"
      >
        <h2 class="font-medium">{{ scale.title }}</h2>
        <p class="text-sm text-muted-foreground">
          Urutkan dari nilai minimum tertinggi; band terakhir harus mulai dari
          0.
        </p>
        <div
          v-for="(band, index) in settings[scale.key]"
          :key="index"
          class="flex flex-wrap items-center gap-2"
        >
          <input
            v-model.number="band.minScore"
            type="number"
            min="0"
            max="100"
            :aria-label="`${scale.title} nilai minimum ${index + 1}`"
            class="w-24 rounded border px-2 py-1"
          />
          <select
            v-model="band.letter"
            :aria-label="`${scale.title} huruf ${index + 1}`"
            class="rounded border px-2 py-1"
          >
            <option value="A">A</option>
            <option value="B">B</option>
            <option value="C">C</option>
            <option value="D">D</option>
          </select>
          <input
            v-model="band.label"
            maxlength="60"
            :aria-label="`${scale.title} predikat ${index + 1}`"
            class="rounded border px-2 py-1"
          />
          <Button
            variant="outline"
            @click="removeBand(settings[scale.key], index)"
          >
            Hapus
          </Button>
        </div>
        <Button
          variant="outline"
          @click="addBand(settings[scale.key])"
        >
          Tambah predikat
        </Button>
      </section>
    </template>

    <SubjectLayoutEditor />
  </div>
</template>
