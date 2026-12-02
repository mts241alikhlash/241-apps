<script setup lang="ts">
import { computed, h, onMounted, ref, watch } from 'vue'
import { Filter, Send, Undo2, ToggleLeft, ToggleRight } from '@lucide/vue'
import { ActionCell, DataTable, DataTableEmpty } from '@mts241alikhlash/ui'
import {
  EVERY_CLASSROOM,
  EVERY_GRADE,
} from '@/features/lookup/teaching-assignment'
import { Button } from '@mts241alikhlash/ui/button'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@mts241alikhlash/ui/alert-dialog'
import {
  Card,
  CardContent,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@mts241alikhlash/ui/card'
import { useRapor } from '../composables/useRapor'
import { useHomeroomClassroom } from '../../homeroom/composables/useHomeroomClassroom'
import HomeroomFilters from '../../homeroom/components/HomeroomFilters.vue'
import HomeroomFilterDialog from '../../homeroom/components/HomeroomFilterDialog.vue'
import { columns, type RaporRow } from '../components/columns'
import type { RaporData } from '../types'
import { useRoleGuard } from '@mts241alikhlash/platform/auth'
import { toast } from 'vue-sonner'

const {
  rapors,
  summary,
  loading,
  selectedClassroomId: storeClassroomId,
  selectedSemesterId: storeSemesterId,
  fetchRapors,
  togglePublish,
  publishClass,
  unpublishClass,
  isPublishing,
} = useRapor()

const {
  semesters,
  gradeOptions,
  classroomOptions,
  selectedSemesterId,
  selectedGradeId,
  selectedClassroomId,
  loadSemesters,
} = useHomeroomClassroom()

const filterOpen = ref(false)
const confirmOpen = ref(false)
const confirmMode = ref<'publish' | 'unpublish'>('publish')
const { can } = useRoleGuard()

const classroomId = computed(() =>
  selectedClassroomId.value === EVERY_CLASSROOM
    ? null
    : selectedClassroomId.value,
)

const rows = computed<RaporRow[]>(() =>
  classroomId.value
    ? [...rapors.value]
        .sort((a, b) =>
          (a.enrollment?.student?.user?.profile?.name ?? '').localeCompare(
            b.enrollment?.student?.user?.profile?.name ?? '',
            'id',
          ),
        )
        .map((rapor, index) => ({ ...rapor, no: index + 1 }))
    : [],
)

const allPublished = computed(() => {
  const scored = rows.value.filter((row) => row.totalAverage !== null)
  return scored.length > 0 && scored.every((row) => row.isPublished)
})

const emptyMessage = computed(() => {
  if (classroomOptions.value.length === 0) {
    return 'Tidak ada kelas yang bisa Anda lihat di semester ini.'
  }
  if (!classroomId.value) return 'Pilih tingkat dan kelas terlebih dahulu.'
  return 'Belum ada siswa di kelas ini.'
})

const canEdit = computed(
  () => can('report-cards.update') || can('report-cards.delete'),
)

const tableColumns = computed(() => [
  ...columns,
  {
    id: 'actions',
    header: 'Aksi',
    enableSorting: false,
    meta: { align: 'center' as const },
    cell: ({ row }: { row: { original: RaporData } }) => {
      const rapor = row.original
      return h(ActionCell, {
        hideEdit: true,
        hideDelete: true,
        items: [
          ...(canEdit.value
            ? [
                {
                  label: rapor.isPublished ? 'Batalkan Terbit' : 'Terbitkan',
                  icon: rapor.isPublished ? ToggleLeft : ToggleRight,
                  onClick: () => {
                    if (!rapor.isPublished && rapor.totalAverage === null) {
                      toast.error(
                        'Rapor belum bisa diterbitkan karena belum ada nilai.',
                      )
                      return
                    }
                    void togglePublish(rapor.id, rapor.isPublished)
                  },
                },
              ]
            : []),
        ],
      })
    },
  },
])

function openConfirm() {
  confirmMode.value = allPublished.value ? 'unpublish' : 'publish'
  confirmOpen.value = true
}

async function runConfirm() {
  if (confirmMode.value === 'unpublish') await unpublishClass()
  else await publishClass()
}

watch(
  classroomOptions,
  (options) => {
    if (
      selectedClassroomId.value === EVERY_CLASSROOM &&
      selectedGradeId.value === EVERY_GRADE &&
      options.length === 1
    ) {
      selectedGradeId.value = options[0].gradeId ?? EVERY_GRADE
      selectedClassroomId.value = options[0].id
    }
  },
  { immediate: true },
)

watch(
  [classroomId, selectedSemesterId],
  ([classroom, semester]) => {
    storeClassroomId.value = classroom
    storeSemesterId.value = semester || null
    if (classroom && semester) {
      void fetchRapors()
    } else {
      rapors.value = []
      summary.value = null
    }
  },
  { immediate: true },
)

onMounted(() => void loadSemesters())
</script>

<template>
  <div class="flex min-h-0 flex-1 flex-col">
    <Card
      gap="none"
      class="flex min-h-0 flex-1 flex-col overflow-hidden"
    >
      <CardHeader standard>
        <CardTitle size="lg">Rapor Siswa</CardTitle>
        <Button
          v-if="classroomId && can('report-cards.publish')"
          class="shrink-0"
          :disabled="isPublishing || rows.length === 0"
          @click="openConfirm"
        >
          <component
            :is="allPublished ? Undo2 : Send"
            class="size-4"
          />
          {{ allPublished ? 'Batalkan' : 'Terbitkan' }}
        </Button>
      </CardHeader>

      <CardContent
        class="flex min-h-0 flex-1 flex-col space-y-4 overflow-auto pt-2 px-4 pb-4"
      >
        <DataTable
          mobile="cards"
          :columns="tableColumns"
          :data="rows"
          :is-loading="loading"
          item-label="rapor"
          filter-column="name"
          filter-placeholder="Cari nama siswa"
          hide-pagination
        >
          <template #filters>
            <HomeroomFilters
              v-model:semester-id="selectedSemesterId"
              v-model:grade-id="selectedGradeId"
              v-model:classroom-id="selectedClassroomId"
              :semesters="semesters"
              :grade-options="gradeOptions"
              :classrooms="classroomOptions"
              without-all
            />
          </template>
          <template #mobile-filter>
            <Button
              variant="outline"
              class="shrink-0"
              @click="filterOpen = true"
            >
              <Filter class="size-4" />
              Filter
            </Button>
          </template>
          <template #empty>
            <DataTableEmpty :message="emptyMessage" />
          </template>
        </DataTable>
      </CardContent>
      <CardFooter plain />
    </Card>

    <HomeroomFilterDialog
      v-model:open="filterOpen"
      v-model:semester-id="selectedSemesterId"
      v-model:grade-id="selectedGradeId"
      v-model:classroom-id="selectedClassroomId"
      :semesters="semesters"
      :grade-options="gradeOptions"
      :classrooms="classroomOptions"
      without-all
    />

    <AlertDialog
      :open="confirmOpen"
      @update:open="confirmOpen = $event"
    >
      <AlertDialogContent class="border bg-card ring-0">
        <AlertDialogHeader>
          <AlertDialogTitle>
            {{
              confirmMode === 'unpublish'
                ? 'Batalkan Penerbitan Rapor?'
                : 'Terbitkan Rapor?'
            }}
          </AlertDialogTitle>
          <AlertDialogDescription>
            {{
              confirmMode === 'unpublish'
                ? 'Semua rapor yang sudah terbit di kelas ini dikembalikan ke draf dan tidak lagi terlihat oleh siswa dan orang tua. Lanjutkan?'
                : 'Rapor yang sudah punya nilai di kelas ini akan diterbitkan dan langsung terlihat oleh siswa dan orang tua. Lanjutkan?'
            }}
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel :disabled="isPublishing">Batal</AlertDialogCancel>
          <AlertDialogAction
            :disabled="isPublishing"
            @click="runConfirm"
          >
            {{ isPublishing ? 'Memproses...' : 'Ya, Lanjutkan' }}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  </div>
</template>
