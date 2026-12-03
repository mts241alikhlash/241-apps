<script setup lang="ts">
import { lookupService } from '@/features/lookup'
import { AppCombobox, DatePicker } from '@mts241alikhlash/ui'
import { Button } from '@mts241alikhlash/ui/button'
import {
  Dialog,
  DialogBody,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@mts241alikhlash/ui/dialog'
import { Input } from '@mts241alikhlash/ui/input'
import {
  FloatingField,
  FormControl,
  toTypedSchema,
} from '@mts241alikhlash/ui/form'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@mts241alikhlash/ui/select'
import { Textarea } from '@mts241alikhlash/ui/textarea'
import { ref, watch } from 'vue'
import { useForm } from 'vee-validate'
import * as z from 'zod'
import { employeeAttendanceService } from '../services/employeeAttendanceService'
import { useEmployeeAttendanceStore } from '../stores/employeeAttendanceStore'
import { DAY_STATUS_LABEL, DAY_STATUSES } from '../types'
import type { PresenceDayStatus } from '../types'
import { notifyError } from '@mts241alikhlash/web-shared/utils/notify-error'

const open = defineModel<boolean>('open', { required: true })

const store = useEmployeeAttendanceStore()

const loadingEmployees = ref(false)
const employeeOptions = ref<{ label: string; value: string }[]>([])

const { handleSubmit, resetForm, setFieldValue } = useForm({
  validationSchema: toTypedSchema(
    z.object({
      userId: z.string().min(1, 'Pilih pegawai.'),
      date: z.string().min(1, 'Tanggal wajib diisi.'),
      status: z.enum(DAY_STATUSES),
      checkInAt: z.string().optional(),
      checkOutAt: z.string().optional(),
      reason: z
        .string()
        .trim()
        .min(3, 'Alasan minimal 3 karakter.')
        .max(255, 'Alasan maksimal 255 karakter.'),
    }),
  ),
  initialValues: {
    userId: '',
    date: '',
    status: 'PRESENT' as PresenceDayStatus,
    checkInAt: '',
    checkOutAt: '',
    reason: '',
  },
})

async function loadEmployees() {
  if (employeeOptions.value.length > 0) return
  loadingEmployees.value = true
  try {
    const employees = await lookupService.listEmployees()
    employeeOptions.value = employees.map((employee) => ({
      label: `${employee.name} (${employee.identifier})`,
      value: employee.userId,
    }))
  } catch (err) {
    notifyError(err, 'Gagal memuat daftar pegawai.')
  } finally {
    loadingEmployees.value = false
  }
}

watch(open, (isOpen) => {
  if (isOpen) {
    setFieldValue('date', store.selectedDate)
    void loadEmployees()
  } else {
    resetForm()
  }
})

function toInstant(date: string, time?: string) {
  return time ? new Date(`${date}T${time}:00.000Z`).toISOString() : undefined
}

const submit = handleSubmit(async (values) => {
  const ok = await employeeAttendanceService.createManual({
    userId: values.userId,
    subjectType: 'EMPLOYEE',
    date: values.date,
    status: values.status,
    reason: values.reason,
    ...(values.checkInAt && {
      checkInAt: toInstant(values.date, values.checkInAt),
    }),
    ...(values.checkOutAt && {
      checkOutAt: toInstant(values.date, values.checkOutAt),
    }),
  })

  if (ok) open.value = false
})
</script>

<template>
  <Dialog v-model:open="open">
    <DialogContent class="sm:max-w-lg flex flex-col gap-0 p-0 overflow-hidden">
      <DialogHeader standard>
        <DialogTitle>Catat Kehadiran Manual</DialogTitle>
        <DialogDescription />
      </DialogHeader>

      <DialogBody>
        <form
          id="manual-entry-form"
          class="space-y-4"
          @submit.prevent="submit"
        >
          <FloatingField
            v-slot="{ value, handleChange }"
            name="userId"
            label="Pegawai"
            required
            always-float
          >
            <div class="content-start">
              <FormControl>
                <AppCombobox
                  :model-value="value"
                  :options="employeeOptions"
                  placeholder="Pilih Pegawai"
                  search-placeholder="Cari nama atau NIP pegawai..."
                  empty-text="Pegawai tidak ditemukan."
                  :disabled="loadingEmployees"
                  @update:model-value="handleChange"
                />
              </FormControl>
            </div>
          </FloatingField>

          <div class="grid grid-cols-2 gap-4">
            <FloatingField
              v-slot="{ value, handleChange }"
              name="date"
              label="Tanggal"
              required
            >
              <div class="content-start">
                <FormControl>
                  <DatePicker
                    :model-value="value ?? ''"
                    @update:model-value="handleChange"
                  />
                </FormControl>
              </div>
            </FloatingField>

            <FloatingField
              v-slot="{ value, handleChange }"
              name="status"
              label="Status"
              required
            >
              <div>
                <Select
                  :model-value="value"
                  @update:model-value="handleChange"
                >
                  <FormControl>
                    <SelectTrigger class="w-full">
                      <SelectValue placeholder="Pilih status" />
                    </SelectTrigger>
                  </FormControl>
                  <SelectContent>
                    <SelectItem
                      v-for="(label, key) in DAY_STATUS_LABEL"
                      :key="key"
                      :value="key"
                    >
                      {{ label }}
                    </SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </FloatingField>
          </div>

          <div class="grid grid-cols-2 gap-4">
            <FloatingField
              v-slot="{ componentField }"
              name="checkInAt"
              label="Jam masuk"
              always-float
            >
              <div class="content-start">
                <FormControl>
                  <Input
                    v-bind="componentField"
                    type="time"
                  />
                </FormControl>
              </div>
            </FloatingField>

            <FloatingField
              v-slot="{ componentField }"
              name="checkOutAt"
              label="Jam pulang"
              always-float
            >
              <div class="content-start">
                <FormControl>
                  <Input
                    v-bind="componentField"
                    type="time"
                  />
                </FormControl>
              </div>
            </FloatingField>
          </div>

          <FloatingField
            v-slot="{ componentField }"
            name="reason"
            label="Alasan"
            required
          >
            <div class="content-start">
              <FormControl>
                <Textarea
                  v-bind="componentField"
                  rows="2"
                  class="resize-none"
                />
              </FormControl>
            </div>
          </FloatingField>
        </form>
      </DialogBody>

      <DialogFooter standard>
        <Button
          variant="outline"
          @click="open = false"
        >
          Batal
        </Button>
        <Button
          type="submit"
          form="manual-entry-form"
          :disabled="store.isSaving"
        >
          Simpan
        </Button>
      </DialogFooter>
    </DialogContent>
  </Dialog>
</template>
