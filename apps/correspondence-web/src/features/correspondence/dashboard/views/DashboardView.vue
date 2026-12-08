<script setup lang="ts">
import { computed } from 'vue'
import { RouterLink, useRouter } from 'vue-router'
import { AlertTriangle, ArrowRight, RefreshCw } from '@lucide/vue'
import { Alert, AlertDescription, AlertTitle } from '@mts241alikhlash/ui/alert'
import { Button } from '@mts241alikhlash/ui/button'
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from '@mts241alikhlash/ui/card'
import {
  type AcceptableValue,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@mts241alikhlash/ui/select'
import { Skeleton } from '@mts241alikhlash/ui/skeleton'
import { useDashboard } from '../composables/useDashboard'

interface QuickActionItem {
  key: string
  label: string
  description: string
  to: string
  allowed: boolean
}

const router = useRouter()

const {
  selectedYear,
  yearOptions,
  setYear,
  canReadLetters,
  canCreateLetters,
  canReadIncoming,
  canCreateIncoming,
  canReadMyDispositions,
  canReadTemplates,
  canReadSettings,
  summary,
  context,
  logoUrl,
  isPending,
  isError,
  refetch,
} = useDashboard()

const kpiCards = computed(() => {
  if (!summary.value) return []
  return [
    {
      key: 'issued',
      label: 'Surat Keluar Terbit',
      value: summary.value.outgoingIssuedCount,
      hint: null as string | null,
      tone: 'text-foreground',
    },
    {
      key: 'draft',
      label: 'Draf Aktif',
      value: summary.value.outgoingDraftCount,
      hint: `${summary.value.outgoingReservedCount} nomor dipesan`,
      tone: 'text-foreground',
    },
    {
      key: 'incoming',
      label: 'Surat Masuk',
      value: summary.value.incomingCount,
      hint: null as string | null,
      tone: 'text-foreground',
    },
    {
      key: 'pending-disposition',
      label: 'Disposisi Menunggu',
      value: summary.value.pendingDispositionCount,
      hint: null as string | null,
      tone:
        summary.value.pendingDispositionCount > 0
          ? 'text-warning'
          : 'text-foreground',
    },
  ]
})

function isRouteRegistered(target: string): boolean {
  return router
    .resolve(target)
    .matched.some((record) => record.name !== 'not-found')
}

const quickActions = computed(() => {
  const candidates: QuickActionItem[] = [
    {
      key: 'outgoing-new',
      label: 'Buat Surat Keluar',
      description: 'Susun draf atau terbitkan surat keluar baru.',
      to: '/outgoing/new',
      allowed: canCreateLetters.value,
    },
    {
      key: 'outgoing',
      label: 'Surat Keluar',
      description: 'Kelola arsip, draf, dan penomoran surat keluar.',
      to: '/outgoing',
      allowed: canReadLetters.value && !canCreateLetters.value,
    },
    {
      key: 'incoming-create',
      label: 'Catat Surat Masuk',
      description: 'Catat surat masuk baru, unggah scan, dan kelola disposisi.',
      to: '/incoming',
      allowed: canReadIncoming.value && canCreateIncoming.value,
    },
    {
      key: 'incoming',
      label: 'Surat Masuk',
      description: 'Lihat arsip surat masuk dan tindak lanjut disposisi.',
      to: '/incoming',
      allowed: canReadIncoming.value && !canCreateIncoming.value,
    },
    {
      key: 'my-dispositions',
      label: 'Disposisi Saya',
      description: 'Tindak lanjuti disposisi yang ditugaskan kepada Anda.',
      to: '/my-dispositions',
      allowed: canReadMyDispositions.value,
    },
    {
      key: 'templates',
      label: 'Kategori & Template',
      description: 'Atur klasifikasi kode surat dan template redaksi.',
      to: '/templates',
      allowed: canReadTemplates.value,
    },
    {
      key: 'settings',
      label: 'Pengaturan Kop & Penandatangan',
      description: 'Kelola kop surat, stempel, basmalah, dan penandatangan.',
      to: '/settings',
      allowed: canReadSettings.value,
    },
    {
      key: 'profile',
      label: 'Profil Akun',
      description: 'Perbarui informasi profil dan kata sandi akun Anda.',
      to: '/profile',
      allowed: true,
    },
  ]

  return candidates.filter((item) => item.allowed && isRouteRegistered(item.to))
})

function handleYearChange(value: AcceptableValue): void {
  const parsed = Number(value)
  if (Number.isInteger(parsed) && parsed > 0) {
    setYear(parsed)
  }
}
</script>

<template>
  <div class="space-y-4 px-4 pb-4 pt-1 sm:px-6 sm:pb-6 sm:pt-2">
    <div class="flex flex-wrap items-center justify-between gap-2">
      <p class="text-control text-muted-foreground">
        Ringkasan aktivitas persuratan tahun
        <span class="font-medium text-foreground tabular-nums">
          {{ selectedYear }}
        </span>
      </p>
      <div class="flex items-center gap-2">
        <span class="text-control text-muted-foreground">Tahun</span>
        <Select
          :model-value="String(selectedYear)"
          @update:model-value="handleYearChange"
        >
          <SelectTrigger
            aria-label="Pilih tahun"
            data-testid="dashboard-year-select"
            class="w-28"
          >
            <SelectValue placeholder="Tahun" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem
              v-for="year in yearOptions"
              :key="year"
              :value="String(year)"
            >
              {{ year }}
            </SelectItem>
          </SelectContent>
        </Select>
      </div>
    </div>

    <div
      v-if="isPending"
      class="space-y-4"
      data-testid="dashboard-loading"
    >
      <div class="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Card
          v-for="n in 4"
          :key="n"
          gap="none"
        >
          <CardContent
            variant="standard"
            class="space-y-2"
          >
            <Skeleton class="h-4 w-32" />
            <Skeleton class="h-8 w-20" />
          </CardContent>
        </Card>
      </div>
      <div class="grid gap-4 lg:grid-cols-2">
        <Card gap="none">
          <CardContent
            variant="standard"
            class="space-y-2"
          >
            <Skeleton class="h-5 w-40" />
            <Skeleton class="h-16 w-full" />
          </CardContent>
        </Card>
        <Card gap="none">
          <CardContent
            variant="standard"
            class="space-y-2"
          >
            <Skeleton class="h-5 w-40" />
            <Skeleton class="h-16 w-full" />
          </CardContent>
        </Card>
      </div>
    </div>

    <Alert
      v-else-if="isError"
      variant="destructive"
      role="alert"
    >
      <AlertTitle>Gagal memuat ringkasan persuratan</AlertTitle>
      <AlertDescription
        class="flex flex-wrap items-center justify-between gap-2"
      >
        <span>
          Terjadi gangguan saat mengambil rekap surat dan konteks madrasah.
        </span>
        <Button
          type="button"
          variant="outline"
          data-testid="dashboard-retry"
          @click="() => void refetch()"
        >
          <RefreshCw aria-hidden="true" />
          Muat Ulang
        </Button>
      </AlertDescription>
    </Alert>

    <template v-else-if="summary">
      <div class="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Card
          v-for="item in kpiCards"
          :key="item.key"
          gap="none"
          :data-testid="`dashboard-kpi-${item.key}`"
        >
          <CardHeader standard>
            <CardTitle size="md">{{ item.label }}</CardTitle>
          </CardHeader>
          <CardContent
            variant="standard"
            class="space-y-1"
          >
            <p
              class="text-2xl font-semibold tabular-nums"
              :class="item.tone"
            >
              {{ item.value }}
            </p>
            <p
              v-if="item.hint"
              class="text-control text-muted-foreground tabular-nums"
            >
              {{ item.hint }}
            </p>
          </CardContent>
        </Card>
      </div>

      <div class="grid gap-4 lg:grid-cols-2">
        <Card
          gap="none"
          data-testid="dashboard-context-card"
        >
          <CardHeader standard>
            <CardTitle size="md">Konteks Madrasah</CardTitle>
          </CardHeader>
          <CardContent
            variant="standard"
            class="space-y-3"
          >
            <div class="flex items-center gap-3">
              <img
                :src="logoUrl ?? '/logo.webp'"
                alt="Logo madrasah"
                class="size-12 shrink-0 rounded-md border border-border bg-background object-contain p-1"
              />
              <div class="min-w-0 space-y-1">
                <p class="truncate text-md font-semibold text-foreground">
                  {{
                    context?.schoolProfile?.name ?? 'MTs Persis 241 Al-Ikhlash'
                  }}
                </p>
                <p class="text-control text-muted-foreground">
                  Tahun Ajaran Aktif:
                  <span class="font-medium text-foreground">
                    {{ context?.activeAcademicYearName ?? 'Belum tersedia' }}
                  </span>
                </p>
              </div>
            </div>

            <Alert
              v-if="context?.degraded"
              data-testid="context-degraded-alert"
              class="border-warning/30 bg-warning/10 text-warning"
            >
              <AlertTriangle class="size-4" />
              <AlertTitle>Mode konteks terbatas</AlertTitle>
              <AlertDescription>
                Sebagian informasi tahun ajaran atau profil madrasah sedang
                dalam mode terbatas.
              </AlertDescription>
            </Alert>

            <dl
              class="flex flex-wrap items-start justify-between gap-x-6 gap-y-2 rounded-md border bg-muted/30 px-4 py-2"
            >
              <div class="flex flex-col gap-0.5">
                <dt class="text-control text-muted-foreground">NPSN</dt>
                <dd
                  class="text-control font-medium text-foreground tabular-nums"
                >
                  {{ context?.schoolProfile?.npsn ?? '-' }}
                </dd>
              </div>
              <div class="flex flex-col gap-0.5">
                <dt class="text-control text-muted-foreground">NSM</dt>
                <dd
                  class="text-control font-medium text-foreground tabular-nums"
                >
                  {{ context?.schoolProfile?.nsm ?? '-' }}
                </dd>
              </div>
              <div class="flex flex-col gap-0.5">
                <dt class="text-control text-muted-foreground">Telepon</dt>
                <dd class="text-control font-medium text-foreground">
                  {{ context?.schoolProfile?.phone ?? '-' }}
                </dd>
              </div>
              <div class="flex flex-col gap-0.5">
                <dt class="text-control text-muted-foreground">Email</dt>
                <dd class="text-control font-medium text-foreground">
                  {{ context?.schoolProfile?.email ?? '-' }}
                </dd>
              </div>
              <div class="flex flex-col gap-0.5">
                <dt class="text-control text-muted-foreground">Alamat</dt>
                <dd class="text-control font-medium text-foreground">
                  {{ context?.schoolProfile?.address ?? '-' }}
                </dd>
              </div>
            </dl>
          </CardContent>
        </Card>

        <Card
          gap="none"
          data-testid="dashboard-quick-actions"
        >
          <CardHeader standard>
            <CardTitle size="md">Akses Cepat</CardTitle>
          </CardHeader>
          <CardContent
            variant="standard"
            class="space-y-2"
          >
            <RouterLink
              v-for="action in quickActions"
              :key="action.key"
              :to="action.to"
              class="flex items-center justify-between gap-3 rounded-md border border-border p-3 transition-colors hover:bg-muted/40"
            >
              <div class="min-w-0 space-y-0.5">
                <p class="text-control font-medium text-foreground">
                  {{ action.label }}
                </p>
                <p class="text-control text-muted-foreground">
                  {{ action.description }}
                </p>
              </div>
              <ArrowRight
                class="size-4 shrink-0 text-muted-foreground"
                aria-hidden="true"
              />
            </RouterLink>
          </CardContent>
        </Card>
      </div>
    </template>
  </div>
</template>
