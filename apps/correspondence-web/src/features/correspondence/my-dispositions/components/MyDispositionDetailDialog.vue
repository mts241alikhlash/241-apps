<script setup lang="ts">
import { computed } from 'vue'
import { Download, ExternalLink, FileText, RefreshCw } from '@lucide/vue'
import { Alert, AlertDescription, AlertTitle } from '@mts241alikhlash/ui/alert'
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
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from '@mts241alikhlash/ui/empty'
import { Skeleton } from '@mts241alikhlash/ui/skeleton'
import {
  DISPOSITION_STATUS_LABELS,
  DISPOSITION_STATUS_VARIANTS,
  formatAgendaNumber,
  formatFileSize,
  INCOMING_URGENCY_LABELS,
  INCOMING_URGENCY_VARIANTS,
} from '@/features/correspondence/incoming/schemas/incomingSchemas'
import { formatGregorianDate } from '@/features/correspondence/outgoing/utils/hijriDate'
import { hasMyDispositionAttachment } from '../composables/useMyDispositions'
import type { MyDisposition } from '../services/myDispositionsService'

const props = withDefaults(
  defineProps<{
    open: boolean
    disposition: MyDisposition | null
    canUpdateOwn: boolean
    scanUrl: string | null
    scanLoading?: boolean
    scanError?: boolean
  }>(),
  {
    scanLoading: false,
    scanError: false,
  },
)

const emit = defineEmits<{
  'update:open': [value: boolean]
  'reload-scan': []
  download: [disposition: MyDisposition]
  'update-status': [disposition: MyDisposition]
}>()

const hasAttachment = computed(() =>
  props.disposition ? hasMyDispositionAttachment(props.disposition) : false,
)

const isImageFile = computed(() =>
  Boolean(props.disposition?.incomingLetter.fileMimeType?.startsWith('image/')),
)

const isPdfFile = computed(
  () => props.disposition?.incomingLetter.fileMimeType === 'application/pdf',
)
</script>

<template>
  <Dialog
    :open="open"
    @update:open="emit('update:open', $event)"
  >
    <DialogContent
      size="xl"
      data-testid="my-disposition-detail-dialog"
    >
      <DialogHeader standard>
        <DialogTitle>
          {{ disposition?.incomingLetter.subject || 'Detail Disposisi' }}
        </DialogTitle>
        <DialogDescription>
          Detail disposisi surat masuk, catatan tindak lanjut, dan lampiran
          berkas scan.
        </DialogDescription>
      </DialogHeader>

      <DialogBody
        v-if="disposition"
        class="space-y-4"
      >
        <dl
          class="flex flex-wrap items-start justify-between gap-x-6 gap-y-2 rounded-md border bg-muted/30 px-4 py-2"
        >
          <div class="flex flex-col gap-0.5">
            <dt class="text-control text-muted-foreground">No. Agenda</dt>
            <dd class="text-control font-medium text-foreground tabular-nums">
              {{
                formatAgendaNumber(
                  disposition.incomingLetter.agendaYear,
                  disposition.incomingLetter.agendaNumber,
                )
              }}
            </dd>
          </div>
          <div class="flex flex-col gap-0.5">
            <dt class="text-control text-muted-foreground">Nomor Surat Asal</dt>
            <dd class="text-control font-medium text-foreground tabular-nums">
              {{ disposition.incomingLetter.originLetterNumber }}
            </dd>
          </div>
          <div class="flex flex-col gap-0.5">
            <dt class="text-control text-muted-foreground">Pengirim</dt>
            <dd class="text-control font-medium text-foreground">
              {{ disposition.incomingLetter.senderName }}
            </dd>
          </div>
          <div class="flex flex-col gap-0.5">
            <dt class="text-control text-muted-foreground">Tanggal Terima</dt>
            <dd class="text-control font-medium text-foreground">
              {{ formatGregorianDate(disposition.incomingLetter.receivedDate) }}
            </dd>
          </div>
          <div class="flex flex-col gap-0.5">
            <dt class="text-control text-muted-foreground">Sifat</dt>
            <dd>
              <Badge
                :variant="
                  INCOMING_URGENCY_VARIANTS[disposition.incomingLetter.urgency]
                "
              >
                {{
                  INCOMING_URGENCY_LABELS[disposition.incomingLetter.urgency]
                }}
              </Badge>
            </dd>
          </div>
          <div class="flex flex-col gap-0.5">
            <dt class="text-control text-muted-foreground">Status</dt>
            <dd>
              <Badge :variant="DISPOSITION_STATUS_VARIANTS[disposition.status]">
                {{ DISPOSITION_STATUS_LABELS[disposition.status] }}
              </Badge>
            </dd>
          </div>
          <div class="flex flex-col gap-0.5">
            <dt class="text-control text-muted-foreground">Tenggat</dt>
            <dd class="text-control font-medium text-foreground">
              {{
                disposition.dueDate
                  ? formatGregorianDate(disposition.dueDate)
                  : '-'
              }}
            </dd>
          </div>
          <div
            v-if="disposition.completedAt"
            class="flex flex-col gap-0.5"
          >
            <dt class="text-control text-muted-foreground">Selesai</dt>
            <dd class="text-control font-medium text-foreground">
              {{ formatGregorianDate(disposition.completedAt) }}
            </dd>
          </div>
        </dl>

        <div class="space-y-1 rounded-md border p-3">
          <p class="text-control font-medium text-muted-foreground">
            Instruksi Disposisi
          </p>
          <p class="whitespace-pre-line text-control text-foreground">
            {{ disposition.instruction }}
          </p>
        </div>

        <div
          v-if="disposition.incomingLetter.summary"
          class="space-y-1 rounded-md border p-3"
        >
          <p class="text-control font-medium text-muted-foreground">
            Ringkasan Isi Surat
          </p>
          <p class="whitespace-pre-line text-control text-foreground">
            {{ disposition.incomingLetter.summary }}
          </p>
        </div>

        <div
          v-if="disposition.completionNote"
          class="space-y-1 rounded-md border bg-muted/30 p-3"
        >
          <p class="text-control font-medium text-muted-foreground">
            Catatan Tindak Lanjut
          </p>
          <p class="whitespace-pre-line text-control text-foreground">
            {{ disposition.completionNote }}
          </p>
        </div>

        <div class="space-y-3 rounded-md border p-3">
          <div class="flex flex-wrap items-center justify-between gap-2">
            <div>
              <p class="text-control font-medium text-foreground">
                Berkas Scan Surat Masuk
              </p>
              <p
                v-if="hasAttachment"
                class="text-control text-muted-foreground"
              >
                {{
                  disposition.incomingLetter.fileOriginalName || 'Berkas scan'
                }}
                <span v-if="disposition.incomingLetter.fileSizeBytes">
                  ·
                  {{ formatFileSize(disposition.incomingLetter.fileSizeBytes) }}
                </span>
              </p>
            </div>
            <div
              v-if="hasAttachment"
              class="flex flex-wrap items-center gap-2"
            >
              <Button
                v-if="scanUrl && isPdfFile"
                variant="outline"
                as-child
              >
                <a
                  :href="scanUrl"
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  <ExternalLink aria-hidden="true" />
                  Buka PDF
                </a>
              </Button>
              <Button
                type="button"
                variant="outline"
                data-testid="my-disposition-download-button"
                @click="emit('download', disposition)"
              >
                <Download aria-hidden="true" />
                Unduh
              </Button>
            </div>
          </div>

          <template v-if="hasAttachment">
            <Skeleton
              v-if="scanLoading"
              class="h-64 w-full"
            />

            <Alert
              v-else-if="scanError"
              variant="destructive"
              role="alert"
            >
              <AlertTitle>Gagal memuat pratinjau berkas</AlertTitle>
              <AlertDescription
                class="flex flex-wrap items-center justify-between gap-2"
              >
                <span>Pratinjau berkas scan tidak dapat dimuat.</span>
                <Button
                  type="button"
                  variant="outline"
                  @click="emit('reload-scan')"
                >
                  <RefreshCw aria-hidden="true" />
                  Muat Ulang
                </Button>
              </AlertDescription>
            </Alert>

            <img
              v-else-if="scanUrl && isImageFile"
              :src="scanUrl"
              :alt="
                disposition.incomingLetter.fileOriginalName ||
                'Scan surat masuk'
              "
              data-testid="my-disposition-scan-image"
              class="mx-auto max-h-96 w-full rounded-md border bg-muted/20 object-contain"
            />

            <iframe
              v-else-if="scanUrl && isPdfFile"
              :src="scanUrl"
              :title="
                disposition.incomingLetter.fileOriginalName ||
                'Pratinjau PDF surat masuk'
              "
              data-testid="my-disposition-scan-pdf"
              class="h-96 w-full rounded-md border"
            />

            <p
              v-else
              class="text-control text-muted-foreground"
            >
              Pratinjau tidak tersedia untuk format berkas ini. Gunakan tombol
              Unduh untuk membuka berkas.
            </p>
          </template>

          <Empty v-else>
            <EmptyHeader>
              <EmptyMedia variant="icon">
                <FileText aria-hidden="true" />
              </EmptyMedia>
              <EmptyTitle>Belum ada berkas scan</EmptyTitle>
              <EmptyDescription>
                Surat masuk ini belum memiliki lampiran berkas scan digital.
              </EmptyDescription>
            </EmptyHeader>
          </Empty>
        </div>
      </DialogBody>

      <DialogFooter
        standard
        :class="canUpdateOwn ? 'justify-between' : undefined"
      >
        <Button
          type="button"
          variant="outline"
          data-testid="my-disposition-detail-close-button"
          @click="emit('update:open', false)"
        >
          Tutup
        </Button>
        <Button
          v-if="canUpdateOwn && disposition"
          type="button"
          data-testid="my-disposition-detail-update-button"
          @click="emit('update-status', disposition)"
        >
          Ubah Status
        </Button>
      </DialogFooter>
    </DialogContent>
  </Dialog>
</template>
