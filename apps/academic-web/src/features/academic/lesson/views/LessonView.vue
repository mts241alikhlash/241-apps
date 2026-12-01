<script setup lang="ts">
import { onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { DataTable } from '@mts241alikhlash/ui'
import {
  Card,
  CardContent,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@mts241alikhlash/ui/card'
import { createLessonColumns } from '../components/columns'
import { useLessonClassrooms } from '../composables/useLessonClassrooms'
import type { LessonClassItem } from '../types'

const router = useRouter()
const {
  classrooms,
  loading: isLoading,
  fetchClassrooms,
} = useLessonClassrooms()

const tableColumns = createLessonColumns({
  onManageSchedule: (cls: LessonClassItem) => {
    void router.push({
      name: 'classroom-schedule-editor',
      params: { classroomId: cls.id },
    })
  },
})

onMounted(() => {
  void fetchClassrooms()
})
</script>

<template>
  <div class="flex min-h-0 flex-1 flex-col">
    <Card
      gap="none"
      class="flex min-h-0 flex-1 flex-col overflow-hidden"
    >
      <CardHeader standard>
        <CardTitle size="lg"> Jadwal Pelajaran </CardTitle>
      </CardHeader>
      <CardContent
        class="flex min-h-0 flex-1 flex-col gap-4 overflow-auto px-4 pt-2 pb-4"
      >
        <DataTable
          :columns="tableColumns"
          :data="classrooms"
          :is-loading="isLoading"
          item-label="kelas"
          filter-column="code"
          filter-placeholder="Cari kelas..."
        />
      </CardContent>
      <CardFooter plain />
    </Card>
  </div>
</template>
