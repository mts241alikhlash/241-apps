<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { Loader2 } from '@lucide/vue'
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
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@mts241alikhlash/ui/table'
import { examItemImportApi } from '@/features/assessment/assessment-item'

interface PreviewRow {
  title: string
  itemName: string
  itemExists: boolean
  matched: number
  unmatched: number
}

const props = defineProps<{
  teachingAssignmentId: string | null
  titles: string[]
  classroomName: string
}>()

const open = defineModel<boolean>('open', { required: true })
const emit = defineEmits<{ imported: [] }>()

const rows = ref<PreviewRow[]>([])
const loading = ref(false)
const applying = ref(false)

const importable = computed(() => rows.value.filter((row) => row.matched > 0))

watch(open, async (isOpen) => {
  if (!isOpen || !props.teachingAssignmentId) return
  const assignmentId = props.teachingAssignmentId
  rows.value = []
  loading.value = true
  try {
    rows.value = await Promise.all(
      props.titles.map(async (title) => {
        const preview = await examItemImportApi.preview(assignmentId, title)
        return {
          title,
          itemName: preview.itemName,
          itemExists: preview.itemExists,
          matched: preview.matched.length,
          unmatched: preview.unmatched.length,
        }
      }),
    )
  } finally {
    loading.value = false
  }
})

async function apply() {
  if (!props.teachingAssignmentId) return
  applying.value = true
  try {
    let applied = 0
    for (const row of importable.value) {
      const result = await examItemImportApi.apply(
        props.teachingAssignmentId,
        row.title,
      )
      applied += result.applied
    }
    toast.success(`${applied} nilai masuk ke rapor ${props.classroomName}.`)
    emit('imported')
    open.value = false
  } finally {
    applying.value = false
  }
}
</script>

<template>
  <Dialog
    :open="open"
    @update:open="(value) => !applying && (open = value)"
  >
    <DialogContent size="xl">
      <DialogHeader standard>
        <DialogTitle>Import ke Rapor · {{ classroomName }}</DialogTitle>
        <DialogDescription>
          Nilai ujian kelas ini masuk ke kolom rapor dengan nama ujiannya.
        </DialogDescription>
      </DialogHeader>

      <DialogBody class="space-y-3">
        <p
          v-if="!teachingAssignmentId"
          class="text-destructive"
        >
          Jadwal mengajar mapel ini di kelas ini tidak ditemukan, jadi nilainya
          belum bisa masuk ke rapor.
        </p>
        <div
          v-else-if="loading"
          class="flex items-center gap-2 text-muted-foreground"
        >
          <Loader2 class="animate-spin" />
          Memuat pratinjau…
        </div>
        <Table v-else>
          <TableHeader>
            <TableRow>
              <TableHead>Ujian</TableHead>
              <TableHead>Kolom rapor</TableHead>
              <TableHead class="text-center">Masuk</TableHead>
              <TableHead class="text-center">Bukan siswa kelas</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            <TableRow
              v-for="row in rows"
              :key="row.title"
            >
              <TableCell>{{ row.title }}</TableCell>
              <TableCell>
                {{ row.itemName }}
                <span class="text-muted-foreground">
                  ({{ row.itemExists ? 'diperbarui' : 'baru' }})
                </span>
              </TableCell>
              <TableCell class="text-center tabular-nums">
                {{ row.matched }}
              </TableCell>
              <TableCell class="text-center tabular-nums">
                {{ row.unmatched }}
              </TableCell>
            </TableRow>
          </TableBody>
        </Table>
      </DialogBody>

      <DialogFooter
        standard
        class="justify-between"
      >
        <Button
          variant="outline"
          :disabled="applying"
          @click="open = false"
        >
          Batal
        </Button>
        <Button
          :disabled="loading || applying || importable.length === 0"
          @click="apply"
        >
          <Loader2
            v-if="applying"
            class="animate-spin"
          />
          Import
        </Button>
      </DialogFooter>
    </DialogContent>
  </Dialog>
</template>
