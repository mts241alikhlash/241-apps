<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { toast } from 'vue-sonner'
import { Plus } from '@lucide/vue'
import { DataTable } from '@mts241alikhlash/ui'
import { Button } from '@mts241alikhlash/ui/button'
import {
  Card,
  CardContent,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@mts241alikhlash/ui/card'
import { useRoleGuard } from '@mts241alikhlash/platform/auth'
import { timeSlotApi } from '../api/timeSlotApi'
import { createTimeSlotTypeColumns } from '../components/timeSlotTypeColumns'
import TimeSlotTypeFormDialog from '../components/TimeSlotTypeFormDialog.vue'
import type { TimeSlotType } from '../types'
import { notifyError } from '@mts241alikhlash/web-shared/utils/notify-error'

const { can } = useRoleGuard()

const data = ref<TimeSlotType[]>([])
const isLoading = ref(false)
const isAddOpen = ref(false)
const isEditOpen = ref(false)
const selectedItem = ref<TimeSlotType | null>(null)

async function fetchTypes() {
  isLoading.value = true
  try {
    const res = await timeSlotApi.getTimeSlotTypes()
    data.value = res.data.data ?? []
  } catch (error: unknown) {
    notifyError(error, 'Gagal memuat tipe jam.')
  } finally {
    isLoading.value = false
  }
}

function openEdit(item: TimeSlotType) {
  selectedItem.value = { ...item }
  isEditOpen.value = true
}

async function handleDelete(
  item: TimeSlotType,
  callbacks: { closeAlert: () => void; setLoading: (state: boolean) => void },
) {
  callbacks.setLoading(true)
  try {
    await timeSlotApi.deleteTimeSlotType(item.id)
    toast.success('Tipe jam berhasil dihapus')
    callbacks.closeAlert()
    await fetchTypes()
  } catch (error: unknown) {
    notifyError(error, 'Gagal menghapus tipe jam.')
  } finally {
    callbacks.setLoading(false)
  }
}

const columns = createTimeSlotTypeColumns(
  openEdit,
  (item, callbacks) => {
    void handleDelete(item, callbacks)
  },
  can('time-slots.update') || can('time-slots.delete'),
)

onMounted(fetchTypes)
</script>

<template>
  <div class="flex min-h-0 flex-1 flex-col">
    <Card
      gap="none"
      class="flex min-h-0 flex-1 flex-col overflow-hidden"
    >
      <CardHeader standard>
        <CardTitle size="lg"> Tipe Jam </CardTitle>
        <Button
          v-if="can('time-slots.create')"
          @click="isAddOpen = true"
        >
          <Plus class="size-4" />
          Tambah Tipe
        </Button>
      </CardHeader>

      <CardContent
        class="flex min-h-0 flex-1 flex-col gap-4 overflow-auto px-4 pt-2 pb-4"
      >
        <DataTable
          :columns="columns"
          :data="data"
          :is-loading="isLoading"
          item-label="tipe jam"
          filter-column="name"
          filter-placeholder="Cari tipe jam..."
        />
      </CardContent>
      <CardFooter plain />
    </Card>

    <TimeSlotTypeFormDialog
      v-if="can('time-slots.create')"
      v-model:open="isAddOpen"
      @success="fetchTypes"
    />

    <TimeSlotTypeFormDialog
      v-if="can('time-slots.update')"
      v-model:open="isEditOpen"
      :initial-data="selectedItem"
      @success="fetchTypes"
    />
  </div>
</template>
