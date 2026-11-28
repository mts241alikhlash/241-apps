<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { toast } from 'vue-sonner'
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
  examItemImportApi,
  type ExamImportPreview,
} from '../api/examItemImportApi'

const props = defineProps<{
  open: boolean
  teachingAssignmentId: string | null
}>()

const emit = defineEmits<{
  'update:open': [value: boolean]
  imported: []
}>()

const titles = ref<string[]>([])
const selectedTitle = ref('')
const preview = ref<ExamImportPreview | null>(null)
const loading = ref(false)
const applying = ref(false)

const canPreview = computed(() => selectedTitle.value !== '' && !loading.value)

watch(
  () => [props.open, props.teachingAssignmentId] as const,
  async ([open, assignmentId]) => {
    if (!open || !assignmentId) return
    preview.value = null
    selectedTitle.value = ''
    loading.value = true
    try {
      titles.value = await examItemImportApi.listTitles(assignmentId)
    } catch {
      toast.error('Gagal memuat daftar judul ujian')
    } finally {
      loading.value = false
    }
  },
)

async function loadPreview() {
  if (!props.teachingAssignmentId || !selectedTitle.value) return
  loading.value = true
  try {
    preview.value = await examItemImportApi.preview(
      props.teachingAssignmentId,
      selectedTitle.value,
    )
  } catch {
    toast.error('Gagal memuat pratinjau nilai ujian')
  } finally {
    loading.value = false
  }
}

async function apply() {
  if (!props.teachingAssignmentId || !selectedTitle.value) return
  applying.value = true
  try {
    const result = await examItemImportApi.apply(
      props.teachingAssignmentId,
      selectedTitle.value,
    )
    toast.success(
      `${result.applied} nilai diambil ke ${preview.value?.itemName ?? 'UAS'}`,
    )
    emit('imported')
    emit('update:open', false)
  } catch {
    toast.error('Gagal mengambil nilai ujian')
  } finally {
    applying.value = false
  }
}
</script>

<template>
  <Dialog
    :open="open"
    @update:open="emit('update:open', $event)"
  >
    <DialogContent class="sm:max-w-2xl">
      <DialogHeader>
        <DialogTitle>Ambil nilai ujian</DialogTitle>
        <DialogDescription>
          Pilih judul ujian. Nilai yang cocok dengan siswa kelas ini masuk ke
          item UAS dengan nama yang sama.
        </DialogDescription>
      </DialogHeader>

      <DialogBody class="space-y-4">
        <label class="block space-y-1">
          <span class="text-control font-medium">Judul ujian</span>
          <select
            v-model="selectedTitle"
            class="h-9 w-full rounded-md border bg-background px-3 text-control"
            :disabled="loading || titles.length === 0"
            @change="preview = null"
          >
            <option
              value=""
              disabled
            >
              {{ titles.length ? 'Pilih judul' : 'Belum ada nilai ujian' }}
            </option>
            <option
              v-for="title in titles"
              :key="title"
              :value="title"
            >
              {{ title }}
            </option>
          </select>
        </label>

        <Button
          variant="outline"
          :disabled="!canPreview"
          @click="loadPreview"
        >
          Lihat pratinjau
        </Button>

        <div
          v-if="preview"
          class="space-y-2 text-control"
        >
          <p>
            Cocok: <strong>{{ preview.matched.length }}</strong> siswa. Tidak
            cocok: <strong>{{ preview.unmatched.length }}</strong
            >. Item: <strong>{{ preview.itemName }}</strong>
            {{ preview.itemExists ? '(akan diperbarui)' : '(akan dibuat)' }}.
          </p>
          <ul class="max-h-48 overflow-auto divide-y rounded-md border">
            <li
              v-for="row in preview.matched"
              :key="row.enrollmentId"
              class="flex justify-between px-3 py-1.5"
            >
              <span>{{ row.studentName ?? row.enrollmentId }}</span>
              <span class="tabular-nums">{{ row.score }}</span>
            </li>
          </ul>
        </div>
      </DialogBody>

      <DialogFooter>
        <Button
          variant="outline"
          @click="emit('update:open', false)"
        >
          Batal
        </Button>
        <Button
          :disabled="!preview || preview.matched.length === 0 || applying"
          @click="apply"
        >
          Simpan ke UAS
        </Button>
      </DialogFooter>
    </DialogContent>
  </Dialog>
</template>
