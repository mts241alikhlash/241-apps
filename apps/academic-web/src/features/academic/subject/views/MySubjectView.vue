<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import type { ColumnDef } from '@tanstack/vue-table'
import {
  Card,
  CardContent,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@mts241alikhlash/ui/card'
import { DataTable } from '@mts241alikhlash/ui'
import { Skeleton } from '@mts241alikhlash/ui/skeleton'
import { BookOpen } from '@lucide/vue'
import { classroomApi } from '@/features/academic/classroom'
import type { TeachingAssignment } from '@/features/academic/teaching-assignment'
import { formatEntityName } from '@mts241alikhlash/web-shared/utils/utils'
import { notifyError } from '@mts241alikhlash/web-shared/utils/notify-error'

const items = ref<TeachingAssignment[]>([])
const loading = ref(true)
const classroomCode = ref<string | null>(null)

const sortedItems = computed(() =>
  [...items.value].sort((a, b) =>
    (a.subject?.name ?? '').localeCompare(b.subject?.name ?? '', 'id'),
  ),
)

const columns: ColumnDef<TeachingAssignment>[] = [
  {
    id: 'subject',
    header: 'Mata Pelajaran',
    meta: { align: 'left' },
    cell: ({ row }) => row.original.subject?.name ?? '-',
  },
  {
    id: 'code',
    header: 'Kode',
    meta: { align: 'center' },
    cell: ({ row }) => row.original.subject?.code ?? '-',
  },
  {
    id: 'employee',
    header: 'Guru Pengampu',
    meta: { align: 'left' },
    cell: ({ row }) => {
      const name = row.original.employee?.user?.profile?.name
      return name ? formatEntityName(name) : '-'
    },
  },
]

onMounted(async () => {
  try {
    const classroomRes = await classroomApi.getMyClassroom()
    const classroomData = classroomRes.data?.data
    if (!classroomData) {
      loading.value = false
      return
    }

    classroomCode.value = classroomData.classroom.code ?? null
    items.value = classroomData.subjects ?? []
  } catch (error: unknown) {
    notifyError(error, 'Gagal memuat daftar mata pelajaran.')
  } finally {
    loading.value = false
  }
})
</script>

<template>
  <div class="flex min-h-0 flex-1 flex-col">
    <Card
      gap="none"
      class="flex min-h-0 flex-1 flex-col overflow-hidden"
    >
      <CardHeader standard>
        <CardTitle size="lg"> Mata Pelajaran Saya </CardTitle>
      </CardHeader>
      <CardContent
        class="flex min-h-0 flex-1 flex-col gap-4 overflow-auto px-4 pt-2 pb-4"
      >
        <div
          v-if="loading"
          class="space-y-4"
        >
          <Skeleton class="h-[72px] w-full rounded-2xl" />
          <div class="space-y-2">
            <Skeleton
              v-for="i in 8"
              :key="i"
              class="h-[var(--control-h-lg,2.25rem)] w-full rounded-lg"
            />
          </div>
        </div>
        <template v-else>
          <Card
            v-if="!classroomCode"
            class="shadow-none"
          >
            <CardContent class="py-10 text-center text-muted-foreground">
              Anda belum terdaftar di kelas pada semester ini. Mata pelajaran
              akan muncul setelah Anda terdaftar di sebuah kelas.
            </CardContent>
          </Card>

          <Card
            v-else-if="sortedItems.length === 0"
            class="shadow-none"
          >
            <CardContent
              class="flex flex-col items-center justify-center py-14 text-center"
            >
              <BookOpen class="h-10 w-10 text-muted-foreground/40 mb-3" />
              <p class="text-sm font-medium">
                Belum ada mata pelajaran untuk kelas
                {{ classroomCode }}.
              </p>
              <p class="mt-1 text-xs text-muted-foreground">
                Penugasan mengajar belum diatur oleh sekolah untuk semester ini.
              </p>
            </CardContent>
          </Card>

          <DataTable
            v-else
            :columns="columns"
            :data="sortedItems"
            :total-items="sortedItems.length"
            filter-column="subject"
            filter-placeholder="Cari mata pelajaran..."
            item-label="mata pelajaran"
            hide-per-page
            hide-pagination
          />
        </template>
      </CardContent>
      <CardFooter plain />
    </Card>
  </div>
</template>
