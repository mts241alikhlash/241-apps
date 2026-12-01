<script setup lang="ts">
import { gradeText } from '@mts241alikhlash/web-shared/utils/grade'
import { onMounted, ref } from 'vue'
import {
  Card,
  CardContent,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@mts241alikhlash/ui/card'
import { Skeleton } from '@mts241alikhlash/ui/skeleton'
import { Badge } from '@mts241alikhlash/ui/badge'
import { DataTable } from '@mts241alikhlash/ui'
import { School, Users } from '@lucide/vue'
import { classroomApi } from '../api/classroomApi'
import type { MyClassroom } from '../types'
import { baseColumns } from '../components/enrollment-columns'
import { formatEntityName } from '@mts241alikhlash/web-shared/utils/utils'
import { notifyError } from '@mts241alikhlash/web-shared/utils/notify-error'

const data = ref<MyClassroom | null>(null)
const loading = ref(true)

onMounted(async () => {
  try {
    const res = await classroomApi.getMyClassroom()
    data.value = res.data?.data ?? null
  } catch (error: unknown) {
    notifyError(error, 'Gagal memuat data kelas.')
  } finally {
    loading.value = false
  }
})

function committee(structure: MyClassroom['structure']) {
  if (!structure) return []
  return [
    { role: 'Ketua Kelas', student: structure.president },
    { role: 'Wakil Ketua', student: structure.vicePresident },
    { role: 'Sekretaris', student: structure.secretary },
    { role: 'Bendahara', student: structure.treasurer },
  ].filter((seat) => seat.student)
}

function supervisorName(supervisor: MyClassroom['supervisor']) {
  return supervisor?.employee?.user?.profile?.name ?? null
}
</script>

<template>
  <div class="flex min-h-0 flex-1 flex-col">
    <Card
      gap="none"
      class="flex min-h-0 flex-1 flex-col overflow-hidden"
    >
      <CardHeader standard>
        <CardTitle size="lg">
          {{ data ? `Kelas ${data.classroom.code}` : 'Kelas Saya' }}
        </CardTitle>
      </CardHeader>
      <CardContent
        class="flex min-h-0 flex-1 flex-col gap-4 overflow-auto px-4 pt-2 pb-4"
      >
        <div
          v-if="loading"
          class="space-y-4"
        >
          <Skeleton class="h-[72px] w-full rounded-2xl" />
          <div class="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <div class="rounded-2xl border p-5 space-y-3">
              <Skeleton class="h-4 w-32" />
              <Skeleton class="h-px w-full" />
              <div class="space-y-3">
                <div
                  v-for="i in 4"
                  :key="i"
                  class="flex justify-between"
                >
                  <Skeleton class="h-3.5 w-20" />
                  <Skeleton class="h-3.5 w-28" />
                </div>
              </div>
            </div>
            <div class="rounded-2xl border p-5 space-y-3">
              <Skeleton class="h-4 w-32" />
              <Skeleton class="h-px w-full" />
              <div class="space-y-3">
                <div
                  v-for="i in 4"
                  :key="i"
                  class="flex justify-between"
                >
                  <Skeleton class="h-3.5 w-24" />
                  <Skeleton class="h-3.5 w-32" />
                </div>
              </div>
            </div>
          </div>
          <div class="rounded-2xl border p-5 space-y-3">
            <Skeleton class="h-4 w-28" />
            <Skeleton class="h-px w-full" />
            <div class="space-y-2">
              <Skeleton
                v-for="i in 6"
                :key="i"
                class="h-[var(--control-h-lg,2.25rem)] w-full rounded-lg"
              />
            </div>
          </div>
        </div>
        <div
          v-else-if="!data"
          class="py-16 text-center"
        >
          <School class="mx-auto size-10 text-muted-foreground opacity-40" />
          <p class="mt-3 text-sm font-medium">Anda belum terdaftar di kelas</p>
          <p class="mt-1 text-sm text-muted-foreground">
            Ini terjadi bila pendaftaran Anda pada semester berjalan belum
            diproses. Hubungi wali kelas atau tata usaha.
          </p>
        </div>
        <template v-else>
          <div class="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <Card
              gap="none"
              class="shadow-none"
            >
              <CardHeader plain>
                <div class="flex items-center gap-3">
                  <CardTitle size="md"> Informasi Kelas </CardTitle>
                </div>
              </CardHeader>
              <CardContent class="px-4 py-4 space-y-3">
                <div class="flex items-center justify-between gap-4">
                  <span class="text-muted-foreground shrink-0">Nama</span>
                  <span class="font-medium text-right">
                    {{
                      data.classroom.displayName
                        ? `${data.classroom.displayName} (${data.classroom.code})`
                        : (data.classroom.code ?? '-')
                    }}
                  </span>
                </div>
                <div class="flex items-center justify-between gap-4">
                  <span class="text-muted-foreground shrink-0">Tingkat</span>
                  <span class="font-medium text-right">
                    {{
                      gradeText(
                        data.classroom.grade?.name ??
                          data.classroom.classroomLevel?.name,
                      )
                    }}
                  </span>
                </div>
                <div class="flex items-center justify-between gap-4">
                  <span class="text-muted-foreground shrink-0"
                    >Tahun Ajaran</span
                  >
                  <span class="font-medium text-right">
                    {{ data.classroom.academicYear?.name ?? '-' }}
                  </span>
                </div>
                <div class="flex items-center justify-between gap-4">
                  <span class="text-muted-foreground shrink-0">Wali Kelas</span>
                  <span
                    :class="[
                      'text-right',
                      supervisorName(data.supervisor)
                        ? 'font-medium'
                        : 'text-muted-foreground italic',
                    ]"
                  >
                    {{ supervisorName(data.supervisor) ?? 'Belum ditentukan' }}
                  </span>
                </div>
              </CardContent>
            </Card>

            <Card
              gap="none"
              class="shadow-none"
            >
              <CardHeader plain>
                <div class="flex items-center gap-3">
                  <CardTitle size="md"> Struktur Kelas </CardTitle>
                </div>
              </CardHeader>
              <CardContent class="px-4 py-4">
                <p
                  v-if="committee(data.structure).length === 0"
                  class="text-muted-foreground"
                >
                  Struktur kelas belum disusun untuk semester ini.
                </p>
                <div
                  v-else
                  class="space-y-3"
                >
                  <div
                    v-for="seat in committee(data.structure)"
                    :key="seat.role"
                    class="flex items-center justify-between gap-4"
                  >
                    <span class="text-muted-foreground shrink-0">{{
                      seat.role
                    }}</span>
                    <span class="font-medium text-right">
                      {{
                        seat.student?.user?.profile?.name
                          ? formatEntityName(seat.student.user.profile.name)
                          : '-'
                      }}
                    </span>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>

          <Card
            gap="none"
            class="shadow-none"
          >
            <CardHeader plain>
              <div class="flex items-center gap-3">
                <div class="flex items-center gap-2">
                  <CardTitle size="md"> Teman Sekelas </CardTitle>
                  <Badge variant="secondary">
                    {{ data.classmates.length }}
                  </Badge>
                </div>
              </div>
            </CardHeader>
            <CardContent
              variant="standard"
              class="space-y-4"
            >
              <div
                v-if="data.classmates.length === 0"
                class="flex flex-col items-center justify-center py-12 text-center border border-dashed rounded-lg bg-muted/20"
              >
                <Users class="h-12 w-12 text-muted-foreground/30 mb-4" />
                <p class="text-sm font-medium text-muted-foreground">
                  Belum ada siswa terdaftar di kelas ini.
                </p>
              </div>

              <DataTable
                v-else
                :columns="baseColumns"
                :data="data.classmates"
                filter-column="name"
                filter-placeholder="Cari nama siswa..."
                item-label="siswa"
                hide-per-page
                hide-pagination
                :page-size="500"
              />
            </CardContent>
          </Card>
        </template>
      </CardContent>
      <CardFooter plain />
    </Card>
  </div>
</template>
