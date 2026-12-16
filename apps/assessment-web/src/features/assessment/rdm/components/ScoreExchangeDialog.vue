<script setup lang="ts">
import { ref, watch } from 'vue'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@mts241alikhlash/ui/dialog'
import { FileSpreadsheet } from '@lucide/vue'
import { Tabs, TabsList, TabsTrigger } from '@mts241alikhlash/ui/tabs'
import RdmImportPanel from './RdmImportPanel.vue'
import ScoreSheetExportPanel from './ScoreSheetExportPanel.vue'

defineProps<{
  teachingAssignmentId: string
  title: string
}>()
const open = defineModel<boolean>('open', { required: true })
const emit = defineEmits<{ imported: [] }>()

const tab = ref<'export' | 'import'>('import')

watch(open, (isOpen) => {
  if (isOpen) tab.value = 'import'
})

function close(value: boolean) {
  if (!value) open.value = false
}
</script>

<template>
  <Dialog v-model:open="open">
    <DialogContent
      size="md"
      @open-auto-focus.prevent
    >
      <DialogHeader standard>
        <DialogTitle class="flex items-center gap-2">
          <FileSpreadsheet class="size-4 text-success" />
          {{ title }}
        </DialogTitle>
        <DialogDescription>
          Impor atau ekspor nilai sumatif lewat file Excel.
        </DialogDescription>
      </DialogHeader>

      <Tabs
        v-model="tab"
        class="shrink-0 px-4"
      >
        <TabsList class="grid w-full grid-cols-2 overflow-visible">
          <TabsTrigger value="import">Impor</TabsTrigger>
          <TabsTrigger value="export">Ekspor</TabsTrigger>
        </TabsList>
      </Tabs>

      <ScoreSheetExportPanel
        v-if="tab === 'export'"
        :teaching-assignment-id="teachingAssignmentId"
      />
      <RdmImportPanel
        v-else
        :open="open"
        :teaching-assignment-id="teachingAssignmentId"
        @update:open="close"
        @import-success="emit('imported')"
      />
    </DialogContent>
  </Dialog>
</template>
