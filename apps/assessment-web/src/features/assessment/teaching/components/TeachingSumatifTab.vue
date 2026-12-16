<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { FileSpreadsheet, Plus } from '@lucide/vue'
import { useRoleGuard } from '@mts241alikhlash/platform/auth'
import {
  BackButton,
  DataTable,
  DataTableEmpty,
  SearchInput,
} from '@mts241alikhlash/ui'
import { Button } from '@mts241alikhlash/ui/button'
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from '@mts241alikhlash/ui/card'
import { getIndonesianErrorMessage } from '@mts241alikhlash/web-shared/utils/error-handler'
import { toast } from 'vue-sonner'
import {
  assessmentItemApi,
  type AssessmentItem,
} from '@/features/assessment/assessment-item'
import { createAssessmentItemColumns } from '@/features/assessment/assessment-item/components/columns'
import { ASSESSMENT_TYPE_ORDER } from '@/features/assessment/assessment-item/constants/category'
import { ScoreExchangeDialog } from '@/features/assessment/rdm'
import TeachingItemDialog from './TeachingItemDialog.vue'
import TeachingScorePanel from './TeachingScorePanel.vue'

const props = defineProps<{
  teachingAssignmentId: string
  items: AssessmentItem[]
  loading: boolean
  defaultKktp?: number | null
  showBack?: boolean
}>()

const emit = defineEmits<{ refresh: []; back: [] }>()

const { can } = useRoleGuard()
const canCreate = computed(() => can('assessment-items.create'))
const canUpdate = computed(() => can('assessment-items.update'))
const canDelete = computed(() => can('assessment-items.delete'))
const canExchange = computed(() => can('assessment-items.rdm'))

const selectedItemId = ref<string | null>(null)
const dialogOpen = ref(false)
const exchangeOpen = ref(false)
const editingItem = ref<AssessmentItem | null>(null)
const search = ref('')
const page = ref(1)
const pageSize = ref(25)

watch(
  () => props.teachingAssignmentId,
  () => {
    selectedItemId.value = null
    exchangeOpen.value = false
    search.value = ''
    page.value = 1
  },
)

const sortedItems = computed(() =>
  [...props.items].sort(
    (left, right) =>
      ASSESSMENT_TYPE_ORDER[left.type] - ASSESSMENT_TYPE_ORDER[right.type] ||
      left.name.localeCompare(right.name, 'id', { numeric: true }),
  ),
)

const filteredItems = computed(() => {
  const keyword = search.value.trim().toLowerCase()
  if (!keyword) return sortedItems.value
  return sortedItems.value.filter((item) =>
    `${item.name} ${item.material ?? ''}`.toLowerCase().includes(keyword),
  )
})

const selectedItem = computed(
  () =>
    sortedItems.value.find((item) => item.id === selectedItemId.value) ?? null,
)

const emptyMessage = computed(() =>
  search.value.trim()
    ? 'Tidak ada tugas yang cocok dengan pencarian.'
    : 'Belum ada tugas sumatif.',
)

function openCreate() {
  editingItem.value = null
  dialogOpen.value = true
}

function openEdit(item: AssessmentItem) {
  editingItem.value = item
  dialogOpen.value = true
}

const columns = computed(() =>
  createAssessmentItemColumns({
    canUpdate: canUpdate.value,
    canDelete: canDelete.value,
    typeFirst: true,
    nameLabel: 'Nama Tugas',
    showDate: true,
    showStatus: true,
    onGrade: (item) => {
      setTimeout(() => {
        selectedItemId.value = item.id
      }, 0)
    },
    onEdit: openEdit,
    onDelete: async (item, { closeAlert, setLoading }) => {
      setLoading(true)
      try {
        await assessmentItemApi.deleteAssessmentItem(item.id)
        if (selectedItemId.value === item.id) selectedItemId.value = null
        toast.success('Tugas sumatif berhasil dihapus.')
        closeAlert()
        emit('refresh')
      } catch (err) {
        toast.error(
          getIndonesianErrorMessage(err, 'Gagal menghapus tugas sumatif.'),
        )
      } finally {
        setLoading(false)
      }
    },
  }),
)
</script>

<template>
  <div class="flex min-h-0 flex-1 flex-col space-y-4">
    <Card
      v-if="selectedItem"
      gap="none"
      class="flex min-h-0 flex-1 flex-col overflow-hidden"
    >
      <CardHeader standard>
        <div class="flex min-w-0 items-center gap-3">
          <BackButton
            label="Kembali ke Daftar Tugas"
            @click="selectedItemId = null"
          />
          <CardTitle size="md">{{ selectedItem.name }}</CardTitle>
        </div>
      </CardHeader>

      <TeachingScorePanel
        :assessment-item-id="selectedItem.id"
        @saved="emit('refresh')"
      />
    </Card>

    <Card
      v-else
      gap="none"
    >
      <CardHeader standard>
        <div class="flex min-w-0 items-center gap-3">
          <BackButton
            v-if="showBack"
            label="Kembali ke Penilaian"
            @click="emit('back')"
          />
          <CardTitle size="md">Daftar Tugas Sumatif</CardTitle>
        </div>
        <div
          v-if="canExchange || canCreate"
          class="flex shrink-0 items-center gap-2"
        >
          <Button
            v-if="canExchange"
            variant="outline"
            @click="exchangeOpen = true"
          >
            <FileSpreadsheet />
            Impor / Ekspor
          </Button>
          <Button
            v-if="canCreate"
            @click="openCreate"
          >
            <Plus />
            Tambah
          </Button>
        </div>
      </CardHeader>

      <CardContent variant="standard">
        <DataTable
          mobile="cards"
          :columns="columns"
          :data="filteredItems"
          :page="page"
          :page-size="pageSize"
          :hide-pagination="filteredItems.length <= 25"
          :is-loading="loading"
          item-label="tugas"
          :row-clickable="() => true"
          @row-click="(item: AssessmentItem) => (selectedItemId = item.id)"
          @update:page="page = $event"
          @update:page-size="
            (size) => {
              pageSize = size
              page = 1
            }
          "
        >
          <template #header-right>
            <SearchInput
              v-model="search"
              class="sm:w-48"
              label="Cari nama tugas"
            />
          </template>
          <template #mobile-toolbar>
            <SearchInput
              v-model="search"
              class="w-full"
              label="Cari nama tugas"
            />
          </template>
          <template #empty>
            <DataTableEmpty :message="emptyMessage" />
          </template>
        </DataTable>
      </CardContent>
    </Card>

    <TeachingItemDialog
      v-model:open="dialogOpen"
      :teaching-assignment-id="teachingAssignmentId"
      mode="sumatif"
      :editing-item="editingItem"
      :default-kktp="defaultKktp"
      @saved="emit('refresh')"
    />

    <ScoreExchangeDialog
      v-if="canExchange"
      v-model:open="exchangeOpen"
      :teaching-assignment-id="teachingAssignmentId"
      title="Impor / Ekspor Nilai"
      @imported="emit('refresh')"
    />
  </div>
</template>
