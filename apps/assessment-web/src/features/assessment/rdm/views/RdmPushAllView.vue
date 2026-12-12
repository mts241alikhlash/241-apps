<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import { Loader2, Send } from '@lucide/vue'
import { PAGINATION } from '@mts241alikhlash/web-shared/constants/pagination'
import { Badge } from '@mts241alikhlash/ui/badge'
import { Button } from '@mts241alikhlash/ui/button'
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from '@mts241alikhlash/ui/card'
import { Checkbox } from '@mts241alikhlash/ui/checkbox'
import { Label } from '@mts241alikhlash/ui/label'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@mts241alikhlash/ui/table'
import { semesterApi } from '@/features/lookup/semester'
import { rdmApi } from '../api/rdmApi'
import { formatRdmDateTime } from '../rdm-dates'
import { RDM_PUSH_STEP_LABELS } from '../rdm-push-steps'
import { extractRdmErrorMessage } from '../services/rdmService'
import type { RdmPushStatus, RdmPushStatusRow } from '../types'

const POLL_MS = 3000

const STATUS_LABELS: Record<RdmPushStatus, string> = {
  SUCCESS: 'Berhasil',
  FAILED: 'Gagal',
  SKIPPED: 'Dilewati',
}

const semesterId = ref('')
const rows = ref<RdmPushStatusRow[]>([])
const loading = ref(false)
const error = ref('')
const resend = ref(false)
const batchId = ref<string | null>(null)
let timer: ReturnType<typeof setTimeout> | null = null

const running = computed(() => batchId.value !== null)

async function load() {
  if (!semesterId.value) return
  try {
    rows.value = (await rdmApi.pushStatus(semesterId.value)).data.data
    error.value = ''
  } catch (err) {
    error.value = await extractRdmErrorMessage(
      err,
      'Gagal memuat status kirim ke RDM.',
    )
  }
}

function stopPolling() {
  if (timer) clearTimeout(timer)
  timer = null
}

async function tick() {
  await load()
  const pending = rows.value.some(
    (row) => row.lastPush?.batchId !== batchId.value,
  )
  if (pending) poll()
  else batchId.value = null
}

function poll() {
  timer = setTimeout(() => void tick(), POLL_MS)
}

async function pushAll() {
  error.value = ''
  try {
    batchId.value = (
      await rdmApi.pushAll(semesterId.value, resend.value)
    ).data.data.batchId
    poll()
  } catch (err) {
    error.value = await extractRdmErrorMessage(
      err,
      'Gagal memulai kirim ke RDM.',
    )
  }
}

onMounted(async () => {
  loading.value = true
  try {
    const res = await semesterApi.getSemesters({
      limit: PAGINATION.REFERENCE_LIMIT,
    })
    const semesters = res.data?.data ?? []
    semesterId.value =
      (semesters.find((s) => s.isActive) ?? semesters[0])?.id ?? ''
    await load()
  } finally {
    loading.value = false
  }
})

onBeforeUnmount(stopPolling)

const lastPushText = (row: RdmPushStatusRow) => {
  const last = row.lastPush
  if (!last) return '-'
  const step = last.step
    ? `${RDM_PUSH_STEP_LABELS[last.step] ?? last.step}: `
    : ''
  return `${formatRdmDateTime(last.createdAt)} · ${step}${last.message}`
}
</script>

<template>
  <div class="flex min-h-0 flex-1 flex-col">
    <Card
      gap="none"
      class="flex min-h-0 flex-1 flex-col overflow-hidden"
    >
      <CardHeader standard>
        <CardTitle size="lg">Kirim ke RDM</CardTitle>
      </CardHeader>

      <CardContent
        variant="standard"
        class="flex min-h-0 flex-1 flex-col space-y-4 overflow-auto"
      >
        <div class="flex flex-wrap items-center gap-4">
          <div class="flex items-center gap-2">
            <Checkbox
              id="rdm-resend"
              v-model="resend"
              :disabled="running"
            />
            <Label for="rdm-resend">
              Kirim ulang yang sudah terkirim (capaian yang diedit di RDM
              kembali otomatis)
            </Label>
          </div>
          <Button
            :disabled="running || loading || !semesterId"
            @click="pushAll"
          >
            <Loader2
              v-if="running"
              class="animate-spin"
            />
            <Send v-else />
            Kirim semua
          </Button>
        </div>

        <p
          v-if="error"
          role="alert"
          class="text-control text-destructive"
        >
          {{ error }}
        </p>

        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Kelas</TableHead>
              <TableHead>Mapel</TableHead>
              <TableHead>Guru</TableHead>
              <TableHead>Akun RDM</TableHead>
              <TableHead>Snapshot</TableHead>
              <TableHead>Terakhir dikirim</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            <TableRow
              v-for="row in rows"
              :key="row.teachingAssignmentId"
            >
              <TableCell>{{ row.className }}</TableCell>
              <TableCell>{{ row.subjectName }}</TableCell>
              <TableCell>{{ row.teacherName ?? '-' }}</TableCell>
              <TableCell>
                {{ row.accountVerified ? 'Terverifikasi' : 'Belum' }}
              </TableCell>
              <TableCell>{{ row.hasSnapshot ? 'Ada' : 'Belum' }}</TableCell>
              <TableCell class="flex items-center gap-2">
                <Badge
                  v-if="row.lastPush"
                  :variant="
                    row.lastPush.status === 'SUCCESS'
                      ? 'default'
                      : row.lastPush.status === 'FAILED'
                        ? 'destructive'
                        : 'secondary'
                  "
                >
                  {{ STATUS_LABELS[row.lastPush.status] }}
                </Badge>
                <span class="text-muted-foreground">
                  {{ lastPushText(row) }}
                </span>
              </TableCell>
            </TableRow>
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  </div>
</template>
