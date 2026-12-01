<script setup lang="ts">
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@mts241alikhlash/ui/dialog'
import type { RdmWorkbookKind } from '../types'
import RdmFillPanel from './RdmFillPanel.vue'

defineProps<{
  teachingAssignmentId: string
  kind: RdmWorkbookKind
  title: string
}>()
const open = defineModel<boolean>('open', { required: true })
</script>

<template>
  <Dialog v-model:open="open">
    <DialogContent
      size="xl"
      @open-auto-focus.prevent
    >
      <DialogHeader standard>
        <DialogTitle>Isi Template RDM · {{ title }}</DialogTitle>
        <DialogDescription>
          Unggah template kosong dari RDM untuk diisi dengan nilai dari sistem.
        </DialogDescription>
      </DialogHeader>
      <RdmFillPanel
        :open="open"
        :teaching-assignment-id="teachingAssignmentId"
        :kind="kind"
        @update:open="(value) => !value && (open = false)"
      />
    </DialogContent>
  </Dialog>
</template>
