<script setup lang="ts">
import { computed } from 'vue'
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from '@mts241alikhlash/ui/card'
import type { SchoolLiveSnapshot } from '../types'

const props = defineProps<{
  snapshot: SchoolLiveSnapshot
}>()

const syncedAtLabel = computed(() => {
  const date = new Date(props.snapshot.syncedAt)
  if (Number.isNaN(date.getTime())) return props.snapshot.syncedAt
  return new Intl.DateTimeFormat('id-ID', {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(date)
})

const statusText = computed(() => {
  if (props.snapshot.identity?.status === 'PRIVATE') return 'Swasta'
  if (props.snapshot.identity?.status === 'PUBLIC') return 'Negeri'
  return '-'
})
</script>

<template>
  <div class="space-y-4">
    <p class="text-xs text-muted-foreground">
      Ringkasan berikut ditarik otomatis dari layanan internal madrasah
      (terakhir sinkron: {{ syncedAtLabel }}) dan bersifat baca-saja di sini.
    </p>

    <div class="grid gap-4 md:grid-cols-2">
      <Card gap="none">
        <CardHeader standard>
          <CardTitle size="md">Identitas Madrasah</CardTitle>
        </CardHeader>
        <CardContent
          variant="standard"
          class="space-y-2"
        >
          <p
            v-if="!snapshot.identity"
            class="text-xs text-muted-foreground"
          >
            Data layanan identitas sedang tidak tersedia.
          </p>
          <dl
            v-else
            class="space-y-1.5 text-xs"
          >
            <div class="flex justify-between gap-2">
              <dt class="text-muted-foreground">Nama Satuan</dt>
              <dd class="font-medium">{{ snapshot.identity.name }}</dd>
            </div>
            <div class="flex justify-between gap-2">
              <dt class="text-muted-foreground">NSM / NPSN</dt>
              <dd class="font-medium tabular-nums">
                {{ snapshot.identity.nsm ?? '-' }} /
                {{ snapshot.identity.npsn ?? '-' }}
              </dd>
            </div>
            <div class="flex justify-between gap-2">
              <dt class="text-muted-foreground">Status / Jenjang</dt>
              <dd class="font-medium">
                {{ statusText }} / {{ snapshot.identity.typeName ?? '-' }}
              </dd>
            </div>
            <div class="flex justify-between gap-2">
              <dt class="text-muted-foreground">Telepon / Email</dt>
              <dd class="text-right font-medium">
                {{ snapshot.identity.phone ?? '-' }} ·
                {{ snapshot.identity.email ?? '-' }}
              </dd>
            </div>
          </dl>
          <p class="text-xs text-muted-foreground">
            Ubah melalui aplikasi Administrasi (admin-web).
          </p>
        </CardContent>
      </Card>

      <Card gap="none">
        <CardHeader standard>
          <CardTitle size="md">Akademik &amp; Kurikulum</CardTitle>
        </CardHeader>
        <CardContent
          variant="standard"
          class="space-y-2"
        >
          <p
            v-if="!snapshot.academic"
            class="text-xs text-muted-foreground"
          >
            Data layanan akademik sedang tidak tersedia.
          </p>
          <dl
            v-else
            class="space-y-1.5 text-xs"
          >
            <div class="flex justify-between gap-2">
              <dt class="text-muted-foreground">Tahun Ajaran Aktif</dt>
              <dd class="font-medium tabular-nums">
                {{ snapshot.academic.academicYear?.name ?? '-' }}
              </dd>
            </div>
            <div class="flex justify-between gap-2">
              <dt class="text-muted-foreground">Kurikulum</dt>
              <dd class="text-right font-medium">
                {{
                  snapshot.academic.curricula.length > 0
                    ? snapshot.academic.curricula.join(', ')
                    : '-'
                }}
              </dd>
            </div>
            <div class="flex justify-between gap-2">
              <dt class="text-muted-foreground">Rombel / Mata Pelajaran</dt>
              <dd class="font-medium tabular-nums">
                {{ snapshot.academic.classroomCount }} rombel /
                {{ snapshot.academic.subjectCount }} mapel
              </dd>
            </div>
            <div class="flex justify-between gap-2">
              <dt class="text-muted-foreground">Ekstrakurikuler</dt>
              <dd class="font-medium tabular-nums">
                {{ snapshot.academic.extracurriculars.length }} kegiatan
              </dd>
            </div>
          </dl>
          <p class="text-xs text-muted-foreground">
            Ubah melalui aplikasi Akademik (academic-web).
          </p>
        </CardContent>
      </Card>

      <Card gap="none">
        <CardHeader standard>
          <CardTitle size="md">Kepegawaian &amp; Pimpinan</CardTitle>
        </CardHeader>
        <CardContent
          variant="standard"
          class="space-y-2"
        >
          <p
            v-if="!snapshot.hr"
            class="text-xs text-muted-foreground"
          >
            Data layanan kepegawaian sedang tidak tersedia.
          </p>
          <dl
            v-else
            class="space-y-1.5 text-xs"
          >
            <div class="flex justify-between gap-2">
              <dt class="text-muted-foreground">Total Pegawai</dt>
              <dd class="font-medium tabular-nums">
                {{ snapshot.hr.totalEmployees }}
              </dd>
            </div>
            <div class="flex justify-between gap-2">
              <dt class="text-muted-foreground">
                Guru Pendidik / Tenaga Kependidikan
              </dt>
              <dd class="font-medium tabular-nums">
                {{ snapshot.hr.teacherCount }} / {{ snapshot.hr.staffCount }}
              </dd>
            </div>
            <div class="flex justify-between gap-2">
              <dt class="text-muted-foreground">Pimpinan Madrasah</dt>
              <dd class="text-right font-medium">
                {{
                  snapshot.hr.leadership.length > 0
                    ? snapshot.hr.leadership
                        .map(
                          (member) =>
                            `${member.name ?? 'Pimpinan'} (${member.positionName})`,
                        )
                        .join(', ')
                    : '-'
                }}
              </dd>
            </div>
          </dl>
          <p class="text-xs text-muted-foreground">
            Ubah melalui aplikasi Kepegawaian (hr-web).
          </p>
        </CardContent>
      </Card>

      <Card gap="none">
        <CardHeader standard>
          <CardTitle size="md">Kesantrian</CardTitle>
        </CardHeader>
        <CardContent
          variant="standard"
          class="space-y-2"
        >
          <p
            v-if="!snapshot.student"
            class="text-xs text-muted-foreground"
          >
            Data layanan kesantrian sedang tidak tersedia.
          </p>
          <dl
            v-else
            class="space-y-1.5 text-xs"
          >
            <div class="flex justify-between gap-2">
              <dt class="text-muted-foreground">Santri Aktif</dt>
              <dd class="font-medium tabular-nums">
                {{ snapshot.student.activeStudentCount }}
              </dd>
            </div>
            <div class="flex justify-between gap-2">
              <dt class="text-muted-foreground">Alumni / Lulus</dt>
              <dd class="font-medium tabular-nums">
                {{ snapshot.student.graduatedStudentCount }}
              </dd>
            </div>
          </dl>
          <p class="text-xs text-muted-foreground">
            Ubah melalui modul Kesantrian pada aplikasi Akademik (academic-web /
            student).
          </p>
        </CardContent>
      </Card>
    </div>
  </div>
</template>
