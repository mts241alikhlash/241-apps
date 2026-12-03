<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { toast } from 'vue-sonner'
import { Download, Plus, Trash2, Wand2 } from '@lucide/vue'
import { Button } from '@mts241alikhlash/ui/button'
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from '@mts241alikhlash/ui/card'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@mts241alikhlash/ui/alert-dialog'
import { Switch } from '@mts241alikhlash/ui/switch'
import { messageOf } from '@/features/exam-package/utils/messageOf'
import { isInSeb, readSebProof, SebOutdatedError } from '@/shared/seb'
import { examSebApi, sebFileUrl, type SebConfig } from '../api/examSebApi'
import SebAddDialog from '../components/SebAddDialog.vue'
import SebGenerateDialog from '../components/SebGenerateDialog.vue'

const OUTSIDE_SEB = 'Buka halaman ini dari Safe Exam Browser.'
const NO_MATCH = 'Tidak cocok dengan konfigurasi aktif mana pun.'
const OUTDATED = 'Perbarui Safe Exam Browser ke versi terbaru.'

const configs = ref<SebConfig[]>([])
const loading = ref(false)
const error = ref<string | null>(null)

const addOpen = ref(false)
const generateOpen = ref(false)

const deleteTarget = ref<SebConfig | null>(null)
const deleting = ref(false)

const testing = ref(false)
const testMessage = ref<string | null>(null)

async function load(): Promise<void> {
  loading.value = true
  error.value = null
  try {
    configs.value = await examSebApi.list()
  } catch (err: unknown) {
    error.value = messageOf(err, 'Gagal memuat konfigurasi Safe Exam Browser.')
  } finally {
    loading.value = false
  }
}

function onSaved(created: SebConfig): void {
  configs.value = [...configs.value, created]
}

async function toggleActive(item: SebConfig, active: boolean): Promise<void> {
  try {
    const updated = await examSebApi.update(item.id, { active })
    configs.value = configs.value.map((row) =>
      row.id === item.id ? updated : row,
    )
  } catch (err: unknown) {
    toast.error(messageOf(err, 'Status konfigurasi gagal diubah.'))
  }
}

async function confirmDelete(): Promise<void> {
  const target = deleteTarget.value
  if (target === null || deleting.value) return
  deleting.value = true
  try {
    await examSebApi.remove(target.id)
    configs.value = configs.value.filter((row) => row.id !== target.id)
    deleteTarget.value = null
    toast.success(`Konfigurasi ${target.name} dihapus.`)
  } catch (err: unknown) {
    toast.error(messageOf(err, 'Konfigurasi gagal dihapus.'))
  } finally {
    deleting.value = false
  }
}

async function runTest(): Promise<void> {
  if (testing.value) return
  testing.value = true
  testMessage.value = null
  if (!isInSeb()) {
    testMessage.value = OUTSIDE_SEB
    testing.value = false
    return
  }
  try {
    const proof = await readSebProof()
    if (proof === null) {
      testMessage.value = OUTSIDE_SEB
      return
    }
    const result = await examSebApi.check({ seb: proof })
    testMessage.value = result.matched
      ? (result.configName ?? NO_MATCH)
      : NO_MATCH
  } catch (err: unknown) {
    testMessage.value =
      err instanceof SebOutdatedError
        ? OUTDATED
        : messageOf(err, 'Uji konfigurasi gagal.')
  } finally {
    testing.value = false
  }
}

onMounted(load)
</script>

<template>
  <div class="flex min-h-0 flex-1 flex-col">
    <Card
      gap="none"
      class="flex min-h-0 flex-1 flex-col overflow-hidden"
    >
      <CardHeader
        standard
        class="flex min-h-[var(--control-h-lg,2.25rem)] flex-wrap items-center justify-between gap-2 px-4 py-2"
      >
        <CardTitle
          size="lg"
          class="truncate"
        >
          Konfigurasi Safe Exam Browser
        </CardTitle>
        <div class="flex flex-wrap gap-2">
          <Button
            size="sm"
            data-test="seb-generate"
            @click="generateOpen = true"
          >
            <Wand2 aria-hidden="true" />
            Buat konfigurasi
          </Button>
          <Button
            size="sm"
            variant="outline"
            data-test="seb-add"
            @click="addOpen = true"
          >
            <Plus aria-hidden="true" />
            Unggah .seb
          </Button>
        </div>
      </CardHeader>
      <CardContent
        class="flex min-h-0 flex-1 flex-col gap-4 overflow-auto p-4 sm: p-4"
      >
        <p class="text-sm text-muted-foreground">
          Siswa hanya bisa memulai ujian web dari Safe Exam Browser yang memakai
          salah satu konfigurasi aktif.
        </p>

        <div
          v-if="error !== null"
          role="alert"
          class="space-y-3 rounded-md border p-4"
        >
          <p class="text-sm">{{ error }}</p>
          <Button
            variant="outline"
            @click="load"
          >
            Coba lagi
          </Button>
        </div>

        <p
          v-else-if="loading"
          class="text-sm text-muted-foreground"
        >
          Memuat konfigurasi…
        </p>

        <p
          v-else-if="configs.length === 0"
          class="text-sm text-muted-foreground"
        >
          Belum ada konfigurasi. Klik Buat konfigurasi, atau unggah berkas .seb
          dari SEB Config Tool.
        </p>

        <ul
          v-else
          class="divide-y rounded-md border"
        >
          <li
            v-for="item in configs"
            :key="item.id"
            class="flex flex-wrap items-center gap-3 p-3"
          >
            <div class="min-w-0 flex-1">
              <p class="truncate text-sm font-medium">{{ item.name }}</p>
              <p class="text-xs text-muted-foreground">
                {{ item.configKey.slice(0, 8) }}…
              </p>
            </div>
            <Switch
              :model-value="item.active"
              :aria-label="`Aktifkan ${item.name}`"
              :data-test="`seb-active-${item.id}`"
              @update:model-value="
                (value: boolean) => toggleActive(item, value)
              "
            />
            <a
              :href="sebFileUrl(item.id)"
              download
              :aria-label="`Unduh ${item.name}`"
              :data-test="`seb-download-${item.id}`"
              class="inline-flex size-9 items-center justify-center rounded-md hover:bg-muted"
            >
              <Download aria-hidden="true" />
            </a>
            <Button
              variant="ghost"
              size="icon"
              :aria-label="`Hapus ${item.name}`"
              :data-test="`seb-delete-${item.id}`"
              @click="deleteTarget = item"
            >
              <Trash2 aria-hidden="true" />
            </Button>
          </li>
        </ul>

        <div class="space-y-2 border-t pt-4">
          <Button
            variant="outline"
            :disabled="testing"
            data-test="seb-test"
            @click="runTest"
          >
            Uji konfigurasi
          </Button>
          <p
            v-if="testMessage !== null"
            role="status"
            class="text-sm"
          >
            {{ testMessage }}
          </p>
        </div>
      </CardContent>
    </Card>

    <SebAddDialog
      v-model:open="addOpen"
      @saved="onSaved"
    />

    <SebGenerateDialog
      v-model:open="generateOpen"
      @saved="onSaved"
    />

    <AlertDialog
      :open="deleteTarget !== null"
      @update:open="(value: boolean) => !value && (deleteTarget = null)"
    >
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Hapus konfigurasi?</AlertDialogTitle>
          <AlertDialogDescription>
            Berkas .seb dan kuncinya dihapus. Siswa yang memakai konfigurasi ini
            tidak bisa lagi memulai ujian dari Safe Exam Browser tersebut.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Batal</AlertDialogCancel>
          <AlertDialogAction
            :disabled="deleting"
            data-test="seb-delete-confirm"
            @click="confirmDelete"
          >
            Hapus
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  </div>
</template>
