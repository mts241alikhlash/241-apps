<script setup lang="ts">
import { computed, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import {
  Download,
  ExternalLink,
  FileText,
  Pencil,
  RefreshCw,
  Trash2,
} from '@lucide/vue'
import { BackButton, FileDropzone } from '@mts241alikhlash/ui'
import { Alert, AlertDescription, AlertTitle } from '@mts241alikhlash/ui/alert'
import {
  AlertDialog,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@mts241alikhlash/ui/alert-dialog'
import { Badge } from '@mts241alikhlash/ui/badge'
import { Button } from '@mts241alikhlash/ui/button'
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from '@mts241alikhlash/ui/card'
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from '@mts241alikhlash/ui/empty'
import { Skeleton } from '@mts241alikhlash/ui/skeleton'
import { useBreadcrumbs } from '@mts241alikhlash/web-shared/composables/useBreadcrumbs'
import { toast } from 'vue-sonner'
import { formatGregorianDate } from '@/features/correspondence/outgoing/utils/hijriDate'
import { extractCorrespondenceError } from '@/shared/api/errorMessage'
import { extractFirstFile } from '@/shared/api/imageUpload'
import DispositionFormDialog from '../components/DispositionFormDialog.vue'
import DispositionPanel from '../components/DispositionPanel.vue'
import DispositionStatusDialog from '../components/DispositionStatusDialog.vue'
import IncomingFormDialog from '../components/IncomingFormDialog.vue'
import { useIncomingLetterDetail } from '../composables/useIncomingLetters'
import {
  formatAgendaNumber,
  formatFileSize,
  INCOMING_URGENCY_LABELS,
  INCOMING_URGENCY_VARIANTS,
  validateArchiveUpload,
} from '../schemas/incomingSchemas'
import type {
  CreateDispositionPayload,
  IncomingLetterDisposition,
  UpdateDispositionPayload,
  UpdateIncomingLetterPayload,
} from '../services/incomingService'

const route = useRoute()
const router = useRouter()

const letterId = computed(() =>
  typeof route.params.id === 'string' ? route.params.id : '',
)

const {
  canUpdateIncoming,
  canDeleteIncoming,
  canManageDispositions,
  letter,
  isPending,
  isError,
  refetch,
  scanUrl,
  scanLoading,
  scanError,
  reloadScan,
  updateLetterMutation,
  uploadFileMutation,
  deleteLetterMutation,
  createDispositionMutation,
  updateDispositionMutation,
  deleteDispositionMutation,
  downloadFile,
} = useIncomingLetterDetail(letterId)

useBreadcrumbs(() => {
  if (!letter.value) return null
  const trail = route.meta.breadcrumbs ?? []
  const label = `${formatAgendaNumber(letter.value.agendaYear, letter.value.agendaNumber)} — ${letter.value.subject}`
  return [...trail.slice(0, -1), { title: label }]
})

const editDialogOpen = ref(false)
const editError = ref<string | null>(null)
const deleteConfirmOpen = ref(false)

const dispositionFormOpen = ref(false)
const editingDisposition = ref<IncomingLetterDisposition | null>(null)
const dispositionFormError = ref<string | null>(null)

const statusDialogOpen = ref(false)
const statusTarget = ref<IncomingLetterDisposition | null>(null)
const statusError = ref<string | null>(null)
const deletingDispositionId = ref<string | null>(null)

const isImageFile = computed(() =>
  Boolean(letter.value?.fileMimeType?.startsWith('image/')),
)
const isPdfFile = computed(
  () => letter.value?.fileMimeType === 'application/pdf',
)

const isEditSubmitting = computed(
  () =>
    updateLetterMutation.isPending.value || uploadFileMutation.isPending.value,
)
const isDispositionSubmitting = computed(
  () =>
    createDispositionMutation.isPending.value ||
    updateDispositionMutation.isPending.value,
)

function goBack(): void {
  void router.push('/incoming')
}

function openEditDialog(): void {
  editError.value = null
  editDialogOpen.value = true
}

function handleUpdateLetter(payload: {
  id: string
  data: UpdateIncomingLetterPayload
  file: File | null
}): void {
  editError.value = null
  updateLetterMutation.mutate(
    { id: payload.id, payload: payload.data },
    {
      onSuccess: (updated) => {
        if (!payload.file) {
          editDialogOpen.value = false
          toast.success('Surat masuk berhasil diperbarui.')
          return
        }
        uploadFileMutation.mutate(
          { id: updated.id, file: payload.file },
          {
            onSuccess: () => {
              editDialogOpen.value = false
            },
            onError: (uploadError) => {
              editError.value = extractCorrespondenceError(
                uploadError,
                'Data surat masuk tersimpan, tetapi unggah berkas scan gagal.',
              )
            },
          },
        )
      },
      onError: (error) => {
        editError.value = extractCorrespondenceError(
          error,
          'Gagal memperbarui surat masuk.',
        )
      },
    },
  )
}

function confirmDeleteLetter(): void {
  if (!letter.value) return
  deleteLetterMutation.mutate(letter.value.id, {
    onSuccess: () => {
      deleteConfirmOpen.value = false
      void router.push('/incoming')
    },
  })
}

function handleScanUpload(event: Event): void {
  if (!letter.value || !canUpdateIncoming.value) return
  const file = extractFirstFile(event)
  if (!file) return
  const validationError = validateArchiveUpload(file)
  if (validationError) {
    toast.error(validationError)
    return
  }
  uploadFileMutation.mutate({ id: letter.value.id, file })
}

function openAddDisposition(): void {
  editingDisposition.value = null
  dispositionFormError.value = null
  dispositionFormOpen.value = true
}

function openEditDisposition(item: IncomingLetterDisposition): void {
  editingDisposition.value = item
  dispositionFormError.value = null
  dispositionFormOpen.value = true
}

function openStatusDialog(item: IncomingLetterDisposition): void {
  statusTarget.value = item
  statusError.value = null
  statusDialogOpen.value = true
}

function handleCreateDisposition(payload: CreateDispositionPayload): void {
  if (!letter.value) return
  dispositionFormError.value = null
  createDispositionMutation.mutate(
    { incomingLetterId: letter.value.id, payload },
    {
      onSuccess: () => {
        dispositionFormOpen.value = false
      },
      onError: (error) => {
        dispositionFormError.value = extractCorrespondenceError(
          error,
          'Gagal menambahkan disposisi.',
        )
      },
    },
  )
}

function handleUpdateDisposition(payload: {
  id: string
  data: UpdateDispositionPayload
}): void {
  dispositionFormError.value = null
  updateDispositionMutation.mutate(
    { id: payload.id, payload: payload.data },
    {
      onSuccess: () => {
        dispositionFormOpen.value = false
      },
      onError: (error) => {
        dispositionFormError.value = extractCorrespondenceError(
          error,
          'Gagal memperbarui disposisi.',
        )
      },
    },
  )
}

function handleUpdateStatus(payload: {
  id: string
  data: UpdateDispositionPayload
}): void {
  statusError.value = null
  updateDispositionMutation.mutate(
    { id: payload.id, payload: payload.data },
    {
      onSuccess: () => {
        statusDialogOpen.value = false
      },
      onError: (error) => {
        statusError.value = extractCorrespondenceError(
          error,
          'Gagal memperbarui status disposisi.',
        )
      },
    },
  )
}

function handleDeleteDisposition(item: IncomingLetterDisposition): void {
  deletingDispositionId.value = item.id
  deleteDispositionMutation.mutate(item.id, {
    onSettled: () => {
      deletingDispositionId.value = null
    },
  })
}
</script>

<template>
  <div class="space-y-4 px-4 pb-4 pt-1 sm:px-6 sm:pb-6 sm:pt-2">
    <Card
      v-if="isPending"
      gap="none"
    >
      <CardContent
        variant="standard"
        class="space-y-3"
      >
        <Skeleton class="h-8 w-64" />
        <Skeleton class="h-24 w-full" />
      </CardContent>
    </Card>

    <Card
      v-else-if="isError || !letter"
      gap="none"
    >
      <CardContent variant="standard">
        <Alert
          variant="destructive"
          role="alert"
        >
          <AlertTitle>Gagal memuat surat masuk</AlertTitle>
          <AlertDescription
            class="flex flex-wrap items-center justify-between gap-2"
          >
            <span
              >Data surat masuk tidak dapat dimuat atau tidak ditemukan.</span
            >
            <div class="flex flex-wrap items-center gap-2">
              <Button
                type="button"
                variant="outline"
                @click="goBack"
              >
                Kembali ke surat masuk
              </Button>
              <Button
                type="button"
                variant="outline"
                @click="() => void refetch()"
              >
                <RefreshCw aria-hidden="true" />
                Muat Ulang
              </Button>
            </div>
          </AlertDescription>
        </Alert>
      </CardContent>
    </Card>

    <template v-else>
      <Card gap="none">
        <CardHeader standard>
          <div class="flex min-w-0 items-center gap-2">
            <BackButton
              label="Kembali ke surat masuk"
              @click="goBack"
            />
            <CardTitle size="lg">{{ letter.subject }}</CardTitle>
            <Badge :variant="INCOMING_URGENCY_VARIANTS[letter.urgency]">
              {{ INCOMING_URGENCY_LABELS[letter.urgency] }}
            </Badge>
          </div>

          <div
            v-if="canUpdateIncoming || canDeleteIncoming"
            class="flex flex-wrap items-center gap-2"
          >
            <Button
              v-if="canUpdateIncoming"
              type="button"
              variant="outline"
              data-testid="edit-incoming-button"
              @click="openEditDialog"
            >
              <Pencil aria-hidden="true" />
              Ubah
            </Button>
            <Button
              v-if="canDeleteIncoming"
              type="button"
              variant="destructive"
              data-testid="delete-incoming-button"
              @click="deleteConfirmOpen = true"
            >
              <Trash2 aria-hidden="true" />
              Hapus
            </Button>
          </div>
        </CardHeader>

        <CardContent
          variant="standard"
          class="space-y-4"
        >
          <dl
            class="flex flex-wrap items-start justify-between gap-x-6 gap-y-2 rounded-md border bg-muted/30 px-4 py-2"
          >
            <div class="flex flex-col gap-0.5">
              <dt class="text-control text-muted-foreground">No. Agenda</dt>
              <dd class="text-control font-medium text-foreground tabular-nums">
                {{ formatAgendaNumber(letter.agendaYear, letter.agendaNumber) }}
              </dd>
            </div>
            <div class="flex flex-col gap-0.5">
              <dt class="text-control text-muted-foreground">
                Nomor Surat Asal
              </dt>
              <dd class="text-control font-medium text-foreground tabular-nums">
                {{ letter.originLetterNumber }}
              </dd>
            </div>
            <div class="flex flex-col gap-0.5">
              <dt class="text-control text-muted-foreground">Pengirim</dt>
              <dd class="text-control font-medium text-foreground">
                {{ letter.senderName }}
              </dd>
            </div>
            <div class="flex flex-col gap-0.5">
              <dt class="text-control text-muted-foreground">Tanggal Surat</dt>
              <dd class="text-control font-medium text-foreground">
                {{ formatGregorianDate(letter.letterDate) }}
              </dd>
            </div>
            <div class="flex flex-col gap-0.5">
              <dt class="text-control text-muted-foreground">Tanggal Terima</dt>
              <dd class="text-control font-medium text-foreground">
                {{ formatGregorianDate(letter.receivedDate) }}
              </dd>
            </div>
          </dl>

          <div class="space-y-1">
            <p class="text-control font-medium text-muted-foreground">
              Ringkasan Isi Surat
            </p>
            <p class="whitespace-pre-line text-control text-foreground">
              {{ letter.summary || 'Tidak ada ringkasan.' }}
            </p>
          </div>
        </CardContent>
      </Card>

      <div class="grid gap-4 xl:grid-cols-2">
        <Card
          gap="none"
          data-testid="incoming-scan-card"
        >
          <CardHeader standard>
            <CardTitle size="md">Berkas Scan Surat</CardTitle>
            <div
              v-if="letter.fileStorageKey"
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
                data-testid="download-incoming-file-button"
                @click="() => letter && void downloadFile(letter)"
              >
                <Download aria-hidden="true" />
                Unduh
              </Button>
            </div>
          </CardHeader>

          <CardContent
            variant="standard"
            class="space-y-3"
          >
            <template v-if="letter.fileStorageKey">
              <p class="text-control text-muted-foreground">
                <span class="font-medium text-foreground">{{
                  letter.fileOriginalName || 'Berkas scan'
                }}</span>
                <span v-if="letter.fileSizeBytes">
                  · {{ formatFileSize(letter.fileSizeBytes) }}
                </span>
              </p>

              <Skeleton
                v-if="scanLoading"
                class="h-72 w-full"
              />

              <Alert
                v-else-if="scanError"
                variant="destructive"
                role="alert"
              >
                <AlertTitle>Gagal memuat pratinjau berkas</AlertTitle>
                <AlertDescription
                  class="flex items-center justify-between gap-2"
                >
                  <span>Pratinjau scan surat masuk tidak dapat dimuat.</span>
                  <Button
                    type="button"
                    variant="outline"
                    @click="() => void reloadScan()"
                  >
                    <RefreshCw aria-hidden="true" />
                    Muat Ulang
                  </Button>
                </AlertDescription>
              </Alert>

              <img
                v-else-if="scanUrl && isImageFile"
                :src="scanUrl"
                :alt="letter.fileOriginalName || 'Scan surat masuk'"
                data-testid="incoming-scan-image"
                class="mx-auto max-h-[32rem] w-full rounded-md border bg-muted/20 object-contain"
              />

              <iframe
                v-else-if="scanUrl && isPdfFile"
                :src="scanUrl"
                :title="letter.fileOriginalName || 'Pratinjau PDF surat masuk'"
                data-testid="incoming-scan-pdf"
                class="h-[32rem] w-full rounded-md border"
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
                  Unggah salinan PDF atau gambar surat masuk sebagai arsip
                  digital.
                </EmptyDescription>
              </EmptyHeader>
            </Empty>

            <FileDropzone
              v-if="canUpdateIncoming"
              accept=".pdf,.png,.jpg,.jpeg,.webp"
              aria-label="Unggah atau ganti berkas scan surat masuk"
              :placeholder="
                letter.fileStorageKey
                  ? 'Klik atau tarik berkas untuk mengganti scan'
                  : 'Klik atau tarik PDF/gambar scan ke sini'
              "
              hint="PDF, PNG, JPG, atau WebP (maks 5 MB)"
              :disabled="uploadFileMutation.isPending.value"
              @change="handleScanUpload"
            />
          </CardContent>
        </Card>

        <DispositionPanel
          :dispositions="letter.dispositions"
          :can-manage="canManageDispositions"
          :deleting-id="deletingDispositionId"
          @add="openAddDisposition"
          @edit="openEditDisposition"
          @update-status="openStatusDialog"
          @delete="handleDeleteDisposition"
        />
      </div>

      <IncomingFormDialog
        v-model:open="editDialogOpen"
        :editing="letter"
        :submitting="isEditSubmitting"
        :error-message="editError"
        :can-upload-file="canUpdateIncoming"
        @update="handleUpdateLetter"
      />

      <DispositionFormDialog
        v-model:open="dispositionFormOpen"
        :editing="editingDisposition"
        :submitting="isDispositionSubmitting"
        :error-message="dispositionFormError"
        @create="handleCreateDisposition"
        @update="handleUpdateDisposition"
      />

      <DispositionStatusDialog
        v-model:open="statusDialogOpen"
        :disposition="statusTarget"
        :submitting="updateDispositionMutation.isPending.value"
        :error-message="statusError"
        @submit="handleUpdateStatus"
      />

      <AlertDialog v-model:open="deleteConfirmOpen">
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Hapus Surat Masuk?</AlertDialogTitle>
            <AlertDialogDescription>
              Surat masuk {{ letter.subject }} beserta disposisinya akan dihapus
              dan tidak dapat dipulihkan.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <Button
              type="button"
              variant="outline"
              :disabled="deleteLetterMutation.isPending.value"
              @click="deleteConfirmOpen = false"
            >
              Batal
            </Button>
            <Button
              type="button"
              variant="destructive"
              :disabled="deleteLetterMutation.isPending.value"
              data-testid="confirm-delete-incoming"
              @click="confirmDeleteLetter"
            >
              {{
                deleteLetterMutation.isPending.value ? 'Menghapus...' : 'Hapus'
              }}
            </Button>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </template>
  </div>
</template>
