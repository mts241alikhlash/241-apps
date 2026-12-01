<script setup lang="ts">
import type { CurriculumSubject, CurriculumSubjectSavePayload } from '../types'
import CurriculumSubjectFormDialog from '../components/CurriculumSubjectFormDialog.vue'
import AddCurriculumSubjectDialog from '../components/AddCurriculumSubjectDialog.vue'
import { createCurriculumSubjectColumns } from '../components/columns'
import { useCurriculumSubject } from '../composables/useCurriculumSubject'
import { useBreadcrumbs } from '@mts241alikhlash/web-shared/composables/useBreadcrumbs'
import { DataTable, BackButton } from '@mts241alikhlash/ui'
import { Button } from '@mts241alikhlash/ui/button'
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@mts241alikhlash/ui/card'
import { useRoleGuard } from '@mts241alikhlash/platform/auth'
import { Plus } from '@lucide/vue'
import { onMounted, ref, watch, computed } from 'vue'
import { useRoute, useRouter } from 'vue-router'

const route = useRoute()
const router = useRouter()
const curriculumId = route.params.id as string

const {
  items,
  loading,
  isSaving,
  formError,
  curriculumName,
  curriculumAcademicYear,
  fetchCurriculumSubjects,
  fetchCurriculumInfo,
  saveCurriculumSubject,
  bulkCreateCurriculumSubjects,
  deleteCurriculumSubject,
} = useCurriculumSubject()

useBreadcrumbs(() => [
  { title: 'Akademik', href: '#' },
  { title: 'Kurikulum', href: '/academic/curriculum' },
  { title: curriculumName.value || 'Detail', href: route.path },
])

const isAddDialogOpen = ref(false)
const isEditSheetOpen = ref(false)
const editingItem = ref<CurriculumSubject | null>(null)
const { can } = useRoleGuard()

const existingSubjectIds = computed(() =>
  items.value.map((item) => item.subjectId),
)

const tableColumns = createCurriculumSubjectColumns({
  showActions:
    can('curriculum-subjects.update') || can('curriculum-subjects.delete'),
  canUpdate: can('curriculum-subjects.update'),
  canDelete: can('curriculum-subjects.delete'),
  onEdit: (item: CurriculumSubject) => {
    editingItem.value = item
    isEditSheetOpen.value = true
  },
  onDelete: async (item: CurriculumSubject, { closeAlert, setLoading }) => {
    setLoading(true)
    const result = await deleteCurriculumSubject(item.id)
    setLoading(false)
    if (result.success) {
      closeAlert()
      void fetchCurriculumSubjects(curriculumId)
    }
  },
})

async function handleSaveCurriculumSubject(
  payload: CurriculumSubjectSavePayload,
) {
  const result = await saveCurriculumSubject(
    editingItem.value?.id ?? null,
    payload,
  )
  if (result.success) {
    isEditSheetOpen.value = false
    void fetchCurriculumSubjects(curriculumId)
  }
}

async function handleBulkSave(subjectIds: string[]) {
  const result = await bulkCreateCurriculumSubjects(curriculumId, subjectIds)
  if (result.success) {
    isAddDialogOpen.value = false
    void fetchCurriculumSubjects(curriculumId)
  }
}

watch(isEditSheetOpen, (isOpen) => {
  if (!isOpen) {
    editingItem.value = null
    formError.value = null
  }
})

onMounted(async () => {
  await Promise.all([
    fetchCurriculumInfo(curriculumId),
    fetchCurriculumSubjects(curriculumId),
  ])
})
</script>

<template>
  <div class="flex min-h-0 flex-1 flex-col">
    <Card
      gap="none"
      class="flex min-h-0 flex-1 flex-col overflow-hidden"
    >
      <CardHeader standard>
        <div class="flex items-center gap-3">
          <BackButton
            label="Kembali ke daftar kurikulum"
            @click="router.push('/academic/curriculum')"
          />
          <div class="grid gap-0.5">
            <CardTitle size="lg"> Mata Pelajaran Kurikulum </CardTitle>
            <CardDescription v-if="curriculumName">
              Kurikulum: {{ curriculumName }} ({{ curriculumAcademicYear }})
            </CardDescription>
          </div>
        </div>
        <Button
          v-if="can('curriculum-subjects.create')"
          @click="isAddDialogOpen = true"
        >
          <Plus class="size-4" />
          Tambah
        </Button>
      </CardHeader>

      <CardContent
        class="flex min-h-0 flex-1 flex-col gap-4 overflow-auto px-4 pt-2 pb-4"
      >
        <DataTable
          :columns="tableColumns"
          :data="items"
          :is-loading="loading"
          item-label="mata pelajaran kurikulum"
          filter-column="subject"
          filter-placeholder="Cari mata pelajaran..."
        />

        <CurriculumSubjectFormDialog
          v-if="can('curriculum-subjects.update') && isEditSheetOpen"
          v-model:open="isEditSheetOpen"
          :form-error="formError"
          :is-saving="isSaving"
          :curriculum-id="curriculumId"
          :edit-data="editingItem"
          @save="handleSaveCurriculumSubject"
        />

        <AddCurriculumSubjectDialog
          v-if="isAddDialogOpen"
          v-model:open="isAddDialogOpen"
          :existing-subject-ids="existingSubjectIds"
          :saving="isSaving"
          @save="handleBulkSave"
        />
      </CardContent>
      <CardFooter plain />
    </Card>
  </div>
</template>
