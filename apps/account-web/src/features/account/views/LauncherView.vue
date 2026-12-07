<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref } from 'vue'
import { useRoute } from 'vue-router'
import { useAuthStore, useSsoApps } from '@mts241alikhlash/platform/auth'
import { SearchInput } from '@mts241alikhlash/ui'
import { agendaService, type UpcomingAgenda } from '../services/agendaService'
import { Tabs, TabsList, TabsTrigger } from '@mts241alikhlash/ui/tabs'
import {
  AppWindow,
  ArrowUpRight,
  ChevronRight,
  BookOpenCheck,
  ClipboardList,
  GraduationCap,
  Mail,
  Newspaper,
  Package,
  ShieldCheck,
  UserPlus,
  Users,
  Wallet,
  type LucideIcon,
} from '@lucide/vue'

const LABELS: Record<string, string> = {
  academic: 'Akademik',
  admin: 'Administrasi',
  admission: 'PPDB',
  assessment: 'Penilaian',
  correspondence: 'Persuratan',
  exam: 'Ujian',
  finance: 'Keuangan',
  hr: 'Kepegawaian',
  inventory: 'Inventaris',
  portal: 'Website Sekolah',
}

const DETAILS: Record<
  string,
  {
    icon: LucideIcon
    tile: string
    wash: string
    mark: string
    description: string
  }
> = {
  academic: {
    icon: GraduationCap,
    tile: 'bg-primary',
    wash: 'from-primary/8',
    mark: 'text-primary',
    description:
      'Data siswa, kelas, kurikulum, jadwal pelajaran, dan kalender akademik',
  },
  admin: {
    icon: ShieldCheck,
    tile: 'bg-muted-foreground',
    wash: 'from-muted-foreground/8',
    mark: 'text-muted-foreground',
    description: 'Pengguna, peran, hak akses, dan data kelembagaan',
  },
  admission: {
    icon: UserPlus,
    tile: 'bg-success',
    wash: 'from-success/8',
    mark: 'text-success',
    description: 'Pendaftaran santri baru',
  },
  assessment: {
    icon: BookOpenCheck,
    tile: 'bg-chart-2',
    wash: 'from-chart-2/8',
    mark: 'text-chart-2',
    description: 'Nilai, rapor, dan presensi kelas',
  },
  correspondence: {
    icon: Mail,
    tile: 'bg-chart-4',
    wash: 'from-chart-4/8',
    mark: 'text-chart-4',
    description: 'Surat keluar, surat masuk, template, dan disposisi',
  },
  exam: {
    icon: ClipboardList,
    tile: 'bg-info',
    wash: 'from-info/8',
    mark: 'text-info',
    description: 'Paket soal, jadwal, dan pelaksanaan ujian berbasis komputer',
  },
  finance: {
    icon: Wallet,
    tile: 'bg-success',
    wash: 'from-success/8',
    mark: 'text-success',
    description:
      'Kas harian, akuntansi, periode pembukuan, dan laporan keuangan',
  },
  hr: {
    icon: Users,
    tile: 'bg-chart-1',
    wash: 'from-chart-1/8',
    mark: 'text-chart-1',
    description: 'Data pegawai, presensi, izin dan cuti, serta slip gaji',
  },
  inventory: {
    icon: Package,
    tile: 'bg-warning',
    wash: 'from-warning/8',
    mark: 'text-warning',
    description: 'Aset, unit barang, dan peminjaman',
  },
  portal: {
    icon: Newspaper,
    tile: 'bg-chart-3',
    wash: 'from-chart-3/8',
    mark: 'text-chart-3',
    description: 'Berita, agenda, galeri, dan halaman situs madrasah',
  },
}

const GROUPS = [
  { title: 'Pembelajaran', keys: ['academic', 'assessment', 'exam'] },
  {
    title: 'Administrasi dan Keuangan',
    keys: ['hr', 'finance', 'inventory', 'correspondence'],
  },
  { title: 'Penerimaan dan Publikasi', keys: ['admission', 'portal'] },
  { title: 'Pengaturan', keys: ['admin'] },
]

const route = useRoute()
const store = useAuthStore()
const fullName = computed(
  () => store.user?.name?.trim() || store.user?.identifier || 'Pengguna',
)
const initials = computed(() =>
  fullName.value
    .split(/\s+/)
    .slice(0, 2)
    .map((word) => word[0]?.toUpperCase() ?? '')
    .join(''),
)
const firstName = computed(
  () => store.user?.name?.trim().split(/\s+/)[0] || null,
)

const now = ref(new Date())
let clock: ReturnType<typeof setInterval> | undefined

const greeting = computed(() => {
  const hour = now.value.getHours()
  if (hour < 11) return 'Selamat pagi'
  if (hour < 15) return 'Selamat siang'
  if (hour < 18) return 'Selamat sore'
  return 'Selamat malam'
})
const today = computed(() =>
  new Intl.DateTimeFormat('id-ID', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(now.value),
)
const time = computed(() =>
  new Intl.DateTimeFormat('id-ID', {
    hour: '2-digit',
    minute: '2-digit',
  }).format(now.value),
)

const HIJRI_MONTHS = [
  'Muharram',
  'Safar',
  'Rabiul Awal',
  'Rabiul Akhir',
  'Jumadil Awal',
  'Jumadil Akhir',
  'Rajab',
  "Sya'ban",
  'Ramadhan',
  'Syawal',
  "Dzulqa'dah",
  'Dzulhijjah',
]
const hijriParts = new Intl.DateTimeFormat('en-u-ca-islamic-umalqura-nu-latn', {
  day: 'numeric',
  month: 'numeric',
  year: 'numeric',
})
const hijri = computed(() => {
  const part = (type: string) =>
    Number(
      hijriParts.formatToParts(now.value).find((item) => item.type === type)
        ?.value,
    )
  return `${part('day')} ${HIJRI_MONTHS[part('month') - 1]} ${part('year')} H`
})

const agenda = ref<UpcomingAgenda[]>([])
const agendaLoaded = ref(false)
const agendaDay = new Intl.DateTimeFormat('id-ID', { day: '2-digit' })
const agendaMonth = new Intl.DateTimeFormat('id-ID', { month: 'short' })
const agendaWhen = new Intl.DateTimeFormat('id-ID', {
  weekday: 'long',
  hour: '2-digit',
  minute: '2-digit',
})

const { apps, load } = useSsoApps()
const loaded = ref(false)
const query = ref('')
const category = ref('all')

const tiles = computed(() => {
  const needle = query.value.trim().toLowerCase()
  const groupOf = (key: string) =>
    GROUPS.find((group) => group.keys.includes(key))
  const rank = (key: string) => {
    const group = groupOf(key)
    return group
      ? GROUPS.indexOf(group) * 100 + group.keys.indexOf(key)
      : Number.MAX_SAFE_INTEGER
  }
  return apps.value
    .map((app) => ({
      ...app,
      label: app.key === 'portal' ? LABELS.portal : app.label,
      group: groupOf(app.key)?.title ?? 'Lainnya',
    }))
    .filter(
      (app) =>
        !needle ||
        `${app.label} ${DETAILS[app.key]?.description ?? ''}`
          .toLowerCase()
          .includes(needle),
    )
    .filter((app) => category.value === 'all' || app.group === category.value)
    .sort((left, right) => rank(left.key) - rank(right.key))
})

const categories = computed(() => {
  const titles = apps.value.map(
    (app) =>
      GROUPS.find((group) => group.keys.includes(app.key))?.title ?? 'Lainnya',
  )
  return [...GROUPS.map((group) => group.title), 'Lainnya'].filter((title) =>
    titles.includes(title),
  )
})

const denied = computed(() => {
  const key = route.query.denied
  return typeof key === 'string' ? (LABELS[key] ?? key) : null
})

onMounted(async () => {
  clock = setInterval(() => {
    now.value = new Date()
  }, 30_000)
  void agendaService.upcoming(3).then((items) => {
    agenda.value = items
    agendaLoaded.value = true
  })
  await load()
  loaded.value = true
})

onUnmounted(() => clearInterval(clock))
</script>

<template>
  <div class="flex w-full flex-1 flex-col gap-4 pt-2 pb-4 sm:pt-4">
    <p
      v-if="denied"
      class="rounded-xl border border-destructive/40 bg-destructive/10 p-4 text-sm"
      role="alert"
    >
      Akun Anda belum punya akses ke {{ denied }}. Minta admin menambahkan peran
      yang sesuai.
    </p>

    <div class="grid flex-1 gap-3 md:grid-cols-2 xl:grid-cols-3">
      <section
        class="relative flex min-h-80 flex-col gap-6 overflow-hidden rounded-2xl bg-primary p-6 text-primary-foreground shadow-sm"
      >
        <span
          aria-hidden="true"
          class="pointer-events-none absolute -top-24 -right-20 size-72 rounded-full bg-white/10"
        />
        <img
          src="/logo.webp"
          alt=""
          aria-hidden="true"
          class="pointer-events-none absolute -right-10 -bottom-10 size-72 object-contain opacity-10 brightness-0 invert"
        />
        <div class="relative space-y-5">
          <div class="flex items-center justify-between gap-4">
            <div class="min-w-0 space-y-0.5">
              <p class="text-base font-medium">{{ today }}</p>
              <p class="text-sm text-primary-foreground/75">{{ hijri }}</p>
            </div>
            <p
              class="shrink-0 text-4xl font-semibold tracking-tight tabular-nums md:text-5xl"
            >
              {{ time }}
            </p>
          </div>
          <div class="space-y-1">
            <h1 class="text-3xl font-semibold tracking-tight md:text-4xl">
              {{ greeting
              }}<template v-if="firstName">,<br />{{ firstName }}</template>
            </h1>
            <p
              v-if="apps.length"
              class="text-sm text-primary-foreground/80"
            >
              Anda punya akses ke {{ apps.length }} aplikasi.
            </p>
          </div>
        </div>
        <div
          v-if="agendaLoaded"
          class="relative space-y-2"
        >
          <h2 class="text-xs font-medium text-primary-foreground/70">
            Agenda terdekat
          </h2>
          <p
            v-if="!agenda.length"
            class="rounded-xl bg-white/10 px-3 py-3 text-sm text-primary-foreground/80"
          >
            Belum ada agenda madrasah dalam waktu dekat.
          </p>
          <ul
            v-else
            class="space-y-1.5"
          >
            <li
              v-for="item in agenda"
              :key="item.id"
              class="flex items-center gap-3 rounded-xl bg-white/10 p-2 pr-3"
            >
              <time
                :datetime="item.startTime"
                class="flex w-11 shrink-0 flex-col items-center rounded-lg bg-card py-1 text-primary"
              >
                <span
                  class="text-base leading-tight font-semibold tabular-nums"
                >
                  {{ agendaDay.format(new Date(item.startTime)) }}
                </span>
                <span class="text-xs leading-tight font-medium">
                  {{ agendaMonth.format(new Date(item.startTime)) }}
                </span>
              </time>
              <span class="min-w-0 flex-1">
                <span class="block truncate text-sm font-medium">
                  {{ item.title }}
                </span>
                <span class="block truncate text-xs text-primary-foreground/70">
                  {{ agendaWhen.format(new Date(item.startTime))
                  }}<template v-if="item.location">
                    · {{ item.location }}</template
                  >
                </span>
              </span>
            </li>
          </ul>
        </div>
        <RouterLink
          :to="{ name: 'profile-view' }"
          class="group relative flex items-center gap-3 rounded-xl bg-white/10 p-3 transition-colors hover:bg-white/15 focus-visible:ring-2 focus-visible:ring-white focus-visible:outline-none"
        >
          <span
            class="flex size-11 shrink-0 items-center justify-center rounded-full bg-card text-base font-semibold text-primary"
            aria-hidden="true"
          >
            {{ initials }}
          </span>
          <span class="min-w-0 flex-1">
            <span class="block truncate text-sm font-semibold">
              {{ fullName }}
            </span>
            <span
              class="block truncate text-xs text-primary-foreground/70 tabular-nums"
            >
              {{ store.user?.identifier }}
            </span>
          </span>
          <span
            class="flex shrink-0 items-center gap-1 text-xs font-medium text-primary-foreground/80 group-hover:text-primary-foreground"
          >
            Profil saya
            <ChevronRight
              class="size-4 transition-transform group-hover:translate-x-0.5"
              aria-hidden="true"
            />
          </span>
        </RouterLink>
        <div class="relative mt-auto">
          <SearchInput
            v-if="apps.length"
            v-model="query"
            label="Cari aplikasi"
            class="sm:w-full [&_input]:h-10 [&_input]:border-transparent [&_input]:bg-card [&_input]:text-foreground"
          />
        </div>
      </section>
      <div class="flex min-h-0 flex-col gap-3 xl:col-span-2">
        <Tabs
          v-if="categories.length > 1"
          v-model="category"
        >
          <TabsList aria-label="Kategori aplikasi">
            <TabsTrigger value="all">Semua</TabsTrigger>
            <TabsTrigger
              v-for="title in categories"
              :key="title"
              :value="title"
            >
              {{ title }}
            </TabsTrigger>
          </TabsList>
        </Tabs>

        <ul
          class="grid flex-1 auto-rows-[minmax(9rem,1fr)] grid-cols-2 gap-3 xl:grid-cols-4"
        >
          <li
            v-for="app in tiles"
            :key="app.key"
          >
            <a
              :href="app.url"
              :class="[
                'group relative flex h-full flex-col gap-4 overflow-hidden rounded-2xl border bg-card bg-linear-to-br to-card p-4 shadow-xs transition hover:-translate-y-0.5 hover:border-primary/30 hover:shadow-md focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none',
                DETAILS[app.key]?.wash,
              ]"
            >
              <span class="relative flex items-start justify-between gap-2">
                <span
                  :class="[
                    'flex size-11 items-center justify-center rounded-xl text-white shadow-sm md:size-12',
                    DETAILS[app.key]?.tile ?? 'bg-muted-foreground',
                  ]"
                >
                  <component
                    :is="DETAILS[app.key]?.icon ?? AppWindow"
                    class="size-5"
                    aria-hidden="true"
                  />
                </span>
                <ArrowUpRight
                  class="size-4 text-muted-foreground transition group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-primary"
                  aria-hidden="true"
                />
              </span>
              <span class="relative space-y-1">
                <span class="block font-semibold md:text-base">{{
                  app.label
                }}</span>
                <span
                  v-if="DETAILS[app.key]"
                  class="line-clamp-3 block text-xs text-muted-foreground md:text-sm"
                >
                  {{ DETAILS[app.key].description }}
                </span>
              </span>
              <span
                class="relative mt-auto w-fit rounded-full border bg-card/80 px-2 py-0.5 text-xs text-muted-foreground"
              >
                {{ app.group }}
              </span>
              <component
                :is="DETAILS[app.key]?.icon ?? AppWindow"
                :class="[
                  'pointer-events-none absolute -right-6 -bottom-6 size-32 opacity-[0.07] transition-transform duration-300 group-hover:-rotate-6 group-hover:scale-110',
                  DETAILS[app.key]?.mark ?? 'text-muted-foreground',
                ]"
                aria-hidden="true"
              />
            </a>
          </li>
        </ul>
      </div>
    </div>

    <p
      v-if="apps.length && !tiles.length"
      class="text-sm text-muted-foreground"
    >
      Tidak ada aplikasi yang cocok dengan pencarian "{{ query.trim() }}".
    </p>
    <p
      v-else-if="loaded && !apps.length"
      class="text-sm text-muted-foreground"
    >
      Akun Anda belum terhubung ke aplikasi mana pun. Minta admin menambahkan
      peran untuk akun Anda.
    </p>
  </div>
</template>
