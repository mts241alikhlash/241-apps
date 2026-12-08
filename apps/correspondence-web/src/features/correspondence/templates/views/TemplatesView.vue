<script setup lang="ts">
import { ref } from 'vue'
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from '@mts241alikhlash/ui/tabs'
import { extractCorrespondenceError } from '@/shared/api/errorMessage'
import CategoryFormDialog from '../components/CategoryFormDialog.vue'
import CategoryManagerTab from '../components/CategoryManagerTab.vue'
import SequenceOffsetDialog from '../components/SequenceOffsetDialog.vue'
import TemplateEditorDialog from '../components/TemplateEditorDialog.vue'
import TemplateListTab from '../components/TemplateListTab.vue'
import { useTemplates } from '../composables/useTemplates'
import type {
  CreateCategoryPayload,
  CreateTemplatePayload,
  LetterCategory,
  LetterTemplate,
  UpdateCategoryPayload,
  UpdateTemplatePayload,
} from '../services/templatesService'

const {
  canManage,
  selectedYear,
  yearOptions,
  setYear,
  categories,
  categoriesPending,
  categoriesError,
  refetchCategories,
  templates,
  templatesPending,
  templatesError,
  refetchTemplates,
  createCategoryMutation,
  updateCategoryMutation,
  deleteCategoryMutation,
  setCategorySequenceMutation,
  createTemplateMutation,
  updateTemplateMutation,
  deleteTemplateMutation,
  duplicateTemplateMutation,
} = useTemplates()

const activeTab = ref('categories')

const categoryDialogOpen = ref(false)
const editingCategory = ref<LetterCategory | null>(null)
const categoryError = ref<string | null>(null)

const sequenceDialogOpen = ref(false)
const sequenceCategory = ref<LetterCategory | null>(null)
const sequenceError = ref<string | null>(null)

const templateDialogOpen = ref(false)
const editingTemplate = ref<LetterTemplate | null>(null)
const templateError = ref<string | null>(null)

function openCreateCategory(): void {
  editingCategory.value = null
  categoryError.value = null
  categoryDialogOpen.value = true
}

function openEditCategory(category: LetterCategory): void {
  editingCategory.value = category
  categoryError.value = null
  categoryDialogOpen.value = true
}

function openSequenceDialog(category: LetterCategory): void {
  sequenceCategory.value = category
  sequenceError.value = null
  sequenceDialogOpen.value = true
}

async function handleCreateCategory(
  payload: CreateCategoryPayload,
): Promise<void> {
  categoryError.value = null
  try {
    await createCategoryMutation.mutateAsync(payload)
    categoryDialogOpen.value = false
  } catch (error: unknown) {
    categoryError.value = extractCorrespondenceError(
      error,
      'Gagal menambahkan kategori surat.',
    )
  }
}

async function handleUpdateCategory(payload: {
  id: string
  data: UpdateCategoryPayload
}): Promise<void> {
  categoryError.value = null
  try {
    await updateCategoryMutation.mutateAsync({
      id: payload.id,
      payload: payload.data,
    })
    categoryDialogOpen.value = false
  } catch (error: unknown) {
    categoryError.value = extractCorrespondenceError(
      error,
      'Gagal memperbarui kategori surat.',
    )
  }
}

async function handleSetSequence(payload: {
  categoryId: string
  year: number
  lastNumber: number
}): Promise<void> {
  sequenceError.value = null
  try {
    await setCategorySequenceMutation.mutateAsync({
      id: payload.categoryId,
      payload: {
        year: payload.year,
        lastNumber: payload.lastNumber,
      },
    })
    sequenceDialogOpen.value = false
  } catch (error: unknown) {
    sequenceError.value = extractCorrespondenceError(
      error,
      'Gagal memperbarui nomor urut kategori.',
      {
        conflictFallback:
          'Nomor urut tidak boleh lebih kecil dari nomor surat yang sudah terbit atau terjadi konflik.',
      },
    )
  }
}

function openCreateTemplate(): void {
  editingTemplate.value = null
  templateError.value = null
  templateDialogOpen.value = true
}

function openEditTemplate(template: LetterTemplate): void {
  editingTemplate.value = template
  templateError.value = null
  templateDialogOpen.value = true
}

async function handleCreateTemplate(
  payload: CreateTemplatePayload,
): Promise<void> {
  templateError.value = null
  try {
    await createTemplateMutation.mutateAsync(payload)
    templateDialogOpen.value = false
  } catch (error: unknown) {
    templateError.value = extractCorrespondenceError(
      error,
      'Gagal menambahkan template surat.',
    )
  }
}

async function handleUpdateTemplate(payload: {
  id: string
  data: UpdateTemplatePayload
}): Promise<void> {
  templateError.value = null
  try {
    await updateTemplateMutation.mutateAsync({
      id: payload.id,
      payload: payload.data,
    })
    templateDialogOpen.value = false
  } catch (error: unknown) {
    templateError.value = extractCorrespondenceError(
      error,
      'Gagal memperbarui template surat.',
    )
  }
}

function handleDuplicateTemplate(template: LetterTemplate): void {
  duplicateTemplateMutation.mutate(template.id)
}
</script>

<template>
  <div class="space-y-4 px-4 pb-4 pt-1 sm:px-6 sm:pb-6 sm:pt-2">
    <Tabs v-model="activeTab">
      <TabsList>
        <TabsTrigger
          value="categories"
          data-testid="tab-categories"
        >
          Kategori &amp; Penomoran
        </TabsTrigger>
        <TabsTrigger
          value="templates"
          data-testid="tab-templates"
        >
          Template Surat
        </TabsTrigger>
      </TabsList>

      <TabsContent
        value="categories"
        class="pt-4"
      >
        <CategoryManagerTab
          :categories="categories"
          :selected-year="selectedYear"
          :year-options="yearOptions"
          :is-loading="categoriesPending"
          :is-error="categoriesError"
          :can-manage="canManage"
          :delete-category="(cat) => deleteCategoryMutation.mutateAsync(cat.id)"
          @update:year="setYear"
          @add="openCreateCategory"
          @edit="openEditCategory"
          @sequence="openSequenceDialog"
          @retry="() => void refetchCategories()"
        />
      </TabsContent>

      <TabsContent
        value="templates"
        class="pt-4"
      >
        <TemplateListTab
          :templates="templates"
          :categories="categories"
          :is-loading="templatesPending"
          :is-error="templatesError"
          :can-manage="canManage"
          :delete-template="(tpl) => deleteTemplateMutation.mutateAsync(tpl.id)"
          @add="openCreateTemplate"
          @edit="openEditTemplate"
          @duplicate="handleDuplicateTemplate"
          @retry="() => void refetchTemplates()"
        />
      </TabsContent>
    </Tabs>

    <CategoryFormDialog
      v-model:open="categoryDialogOpen"
      :editing="editingCategory"
      :submitting="
        createCategoryMutation.isPending.value ||
        updateCategoryMutation.isPending.value
      "
      :error-message="categoryError"
      @create="handleCreateCategory"
      @update="handleUpdateCategory"
    />

    <SequenceOffsetDialog
      v-model:open="sequenceDialogOpen"
      :category="sequenceCategory"
      :initial-year="selectedYear"
      :submitting="setCategorySequenceMutation.isPending.value"
      :error-message="sequenceError"
      @submit="handleSetSequence"
    />

    <TemplateEditorDialog
      v-model:open="templateDialogOpen"
      :categories="categories"
      :editing="editingTemplate"
      :submitting="
        createTemplateMutation.isPending.value ||
        updateTemplateMutation.isPending.value
      "
      :error-message="templateError"
      @create="handleCreateTemplate"
      @update="handleUpdateTemplate"
    />
  </div>
</template>
