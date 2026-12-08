<script setup lang="ts">
import { computed } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { Download, Printer, RefreshCw } from '@lucide/vue'
import { BackButton } from '@mts241alikhlash/ui'
import { Alert, AlertDescription, AlertTitle } from '@mts241alikhlash/ui/alert'
import { Badge } from '@mts241alikhlash/ui/badge'
import { Button } from '@mts241alikhlash/ui/button'
import { Skeleton } from '@mts241alikhlash/ui/skeleton'
import { useBreadcrumbs } from '@mts241alikhlash/web-shared/composables/useBreadcrumbs'
import LetterPrintDocument from '../components/LetterPrintDocument.vue'
import { useOutgoingPrintData } from '../composables/useOutgoingLetters'
import {
  OUTGOING_STATUS_LABELS,
  OUTGOING_STATUS_VARIANTS,
} from '../schemas/outgoingSchemas'
import type {
  LetterPrintLetterhead,
  LetterPrintSigner,
} from '../services/outgoingService'

const route = useRoute()
const router = useRouter()

const letterId = computed(() =>
  typeof route.params.id === 'string' ? route.params.id : '',
)

const {
  letter,
  isPending,
  isError,
  refetch,
  setting,
  liveSigner,
  assetUrls,
  downloadArchive,
} = useOutgoingPrintData(letterId)

const isFrozen = computed(
  () => letter.value?.status === 'ISSUED' || letter.value?.status === 'VOID',
)

const resolvedLetterhead = computed<LetterPrintLetterhead>(() => {
  const source = isFrozen.value
    ? letter.value?.letterheadSnapshot
    : setting.value
  return {
    arabicInstitutionName:
      source?.arabicInstitutionName ??
      'المدرسة الثانوية برساتوان إسلام ٢٤١ الإخلاص',
    institutionTitle:
      source?.institutionTitle ?? 'MADRASAH TSANAWIYAH PERSIS 241 AL-IKHLASH',
    addressLines: source?.addressLines ?? 'Bandung, Jawa Barat',
    phone: source?.phone ?? null,
    email: source?.email ?? null,
    accreditationBar: source?.accreditationBar ?? null,
    closingMottoArabic: source?.closingMottoArabic ?? null,
  }
})

const resolvedSigner = computed<LetterPrintSigner | null>(() => {
  if (isFrozen.value && letter.value?.signerSnapshot) {
    return letter.value.signerSnapshot
  }
  return liveSigner.value
})

useBreadcrumbs(() => {
  if (!letter.value) return null
  const trail = route.meta.breadcrumbs ?? []
  const label = letter.value.letterNumber || letter.value.subject || 'Cetak'
  return [...trail.slice(0, -1), { title: label }]
})

function triggerPrint(): void {
  window.print()
}

function goBack(): void {
  if (letterId.value) {
    void router.push(`/outgoing/${letterId.value}`)
    return
  }
  void router.push('/outgoing')
}
</script>

<template>
  <div class="space-y-4 px-4 pb-4 pt-1 sm:px-6 sm:pb-6 sm:pt-2">
    <div
      class="no-print flex flex-wrap items-center justify-between gap-2 rounded-md border bg-card p-3"
    >
      <div class="flex min-w-0 items-center gap-2">
        <BackButton
          label="Kembali ke detail surat"
          @click="goBack"
        />
        <div class="min-w-0">
          <p class="truncate text-md font-semibold text-foreground">
            {{ letter?.subject || 'Cetak Surat Keluar' }}
          </p>
          <p class="text-control text-muted-foreground tabular-nums">
            {{ letter?.letterNumber || 'Draf (Belum Bernomor)' }}
          </p>
        </div>
        <Badge
          v-if="letter"
          :variant="OUTGOING_STATUS_VARIANTS[letter.status]"
        >
          {{ OUTGOING_STATUS_LABELS[letter.status] }}
        </Badge>
      </div>

      <div class="flex flex-wrap items-center gap-2">
        <Button
          v-if="letter?.archiveFileStorageKey"
          type="button"
          variant="outline"
          @click="() => letter && void downloadArchive(letter)"
        >
          <Download aria-hidden="true" />
          Unduh Berkas Arsip
        </Button>
        <Button
          v-if="letter && letter.mode === 'COMPOSED'"
          type="button"
          data-testid="print-trigger-button"
          @click="triggerPrint"
        >
          <Printer aria-hidden="true" />
          Cetak / Simpan PDF
        </Button>
      </div>
    </div>

    <Alert
      v-if="letter && letter.mode === 'COMPOSED'"
      class="no-print"
    >
      <AlertTitle>Panduan Cetak Browser</AlertTitle>
      <AlertDescription>
        Aktifkan opsi <strong>Grafis latar belakang</strong> (<em
          >Background graphics</em
        >) pada dialog cetak browser agar kop surat, watermark, dan stempel
        tampil utuh pada kertas A4.
      </AlertDescription>
    </Alert>

    <div
      v-if="isPending"
      class="no-print space-y-3"
    >
      <Skeleton class="h-12 w-full" />
      <Skeleton class="h-96 w-full" />
    </div>

    <Alert
      v-else-if="isError || !letter"
      variant="destructive"
      role="alert"
      class="no-print"
    >
      <AlertTitle>Gagal memuat dokumen surat</AlertTitle>
      <AlertDescription class="flex items-center justify-between gap-2">
        <span>Data surat keluar tidak ditemukan atau gagal diambil.</span>
        <Button
          type="button"
          variant="outline"
          @click="() => void refetch()"
        >
          <RefreshCw aria-hidden="true" />
          Muat Ulang
        </Button>
      </AlertDescription>
    </Alert>

    <Alert
      v-else-if="letter.mode === 'EXTERNAL_UPLOAD'"
      class="no-print"
    >
      <AlertTitle>Surat Arsip Eksternal</AlertTitle>
      <AlertDescription
        class="flex flex-wrap items-center justify-between gap-2"
      >
        <span>
          Surat ini dicatat dari dokumen luar aplikasi. Gunakan tombol unduh
          berkas arsip untuk membuka salinan PDF atau gambar aslinya.
        </span>
        <Button
          v-if="letter.archiveFileStorageKey"
          type="button"
          variant="outline"
          @click="() => letter && void downloadArchive(letter)"
        >
          <Download aria-hidden="true" />
          Unduh Berkas Arsip
        </Button>
      </AlertDescription>
    </Alert>

    <Alert
      v-else-if="letter.mode === 'RESERVED_ONLY'"
      data-testid="reserved-only-print-alert"
      class="no-print"
    >
      <AlertTitle>Surat Reservasi Nomor Belum Dilengkapi</AlertTitle>
      <AlertDescription
        class="flex flex-wrap items-center justify-between gap-2"
      >
        <span>
          Nomor surat ini masih berupa reservasi dan belum memiliki isi surat
          atau arsip eksternal. Lengkapi surat terlebih dahulu sebelum mencetak.
        </span>
        <Button
          type="button"
          variant="outline"
          data-testid="open-reserved-editor-button"
          @click="goBack"
        >
          Lengkapi Surat
        </Button>
      </AlertDescription>
    </Alert>

    <LetterPrintDocument
      v-else
      :layout-type="letter.layoutType"
      :status="letter.status"
      :letter-number="letter.letterNumber"
      :letter-date="letter.letterDate"
      :hijri-date-text="letter.hijriDateText"
      :city="letter.city"
      :subject="letter.subject"
      :recipient-summary="letter.recipientSummary"
      :attachment-label="letter.attachmentLabel"
      :show-recipient-block="letter.showRecipientBlock"
      :recipient-html="letter.recipientHtml"
      :show-basmalah="letter.showBasmalah"
      :show-hijri-date="letter.showHijriDate"
      :show-closing-motto="letter.showClosingMotto"
      :body-html="letter.bodyHtml"
      :decree-sections="letter.decreeSections"
      :has-appendix="letter.hasAppendix"
      :appendix-title="letter.appendixTitle"
      :appendix-html="letter.appendixHtml"
      :use-digital-signature="letter.useDigitalSignature"
      :use-digital-stamp="letter.useDigitalStamp"
      :letterhead="resolvedLetterhead"
      :signer="resolvedSigner"
      :asset-urls="assetUrls"
    />
  </div>
</template>
