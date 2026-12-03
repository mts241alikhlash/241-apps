<script setup lang="ts">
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
  FloatingLabelField,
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
import { watch } from 'vue'
import { useForm } from 'vee-validate'
import * as z from 'zod'
import { employeeAttendanceService } from '../services/employeeAttendanceService'
import { useEmployeeAttendanceStore } from '../stores/employeeAttendanceStore'
import { DAY_STATUS_LABEL, DAY_STATUSES } from '../types'
import type { DailyPresence } from '../types'

const props = defineProps<{ record: DailyPresence | null }>()
const open = defineModel<boolean>('open', { required: true })

const store = useEmployeeAttendanceStore()

const { handleSubmit, resetForm } = useForm({
  validationSchema: toTypedSchema(
    z.object({
      status: z.enum(DAY_STATUSES, { error: 'Pilih status.' }),
      checkInAt: z.string().optional(),
      checkOutAt: z.string().optional(),
      note: z.string().max(500, 'Catatan maksimal 500 karakter.').optional(),
      reason: z
        .string()
        .trim()
        .min(3, 'Alasan koreksi minimal 3 karakter.')
        .max(255, 'Alasan koreksi maksimal 255 karakter.'),
    }),
  ),
})

function toTimeInput(value: string | null) {
  return value ? new Date(value).toISOString().slice(11, 16) : ''
}

function toInstant(time: string | undefined, date: string) {
  return time ? new Date(`${date}T${time}:00.000Z`).toISOString() : null
}

watch(
  () => props.record,
  (record) => {
    resetForm({
      values: {
        status: record?.status,
        checkInAt: toTimeInput(record?.checkInAt ?? null),
        checkOutAt: toTimeInput(record?.checkOutAt ?? null),
        note: record?.note ?? '',
        reason: '',
      },
    })
  },
  { immediate: true },
)

const submit = handleSubmit(async (values) => {
  const record = props.record
  if (!record) return

  const date = record.date.slice(0, 10)
  const checkInAt = toInstant(values.checkInAt, date)
  const checkOutAt = toInstant(values.checkOutAt, date)
  const note = values.note ?? ''
  const ok = await employeeAttendanceService.correct(record.id, {
    reason: values.reason,
    ...(values.status !== record.status && { status: values.status }),
    ...(checkInAt !== record.checkInAt && { checkInAt }),
    ...(checkOutAt !== record.checkOutAt && { checkOutAt }),
    ...(note !== (record.note ?? '') && { note: note || null }),
  })

  if (ok) open.value = false
})
</script>

<template>
  <Dialog v-model:open="open">
    <DialogContent class="sm:max-w-lg flex flex-col gap-0 p-0 overflow-hidden">
      <DialogHeader standard>
        <DialogTitle>Koreksi Kehadiran</DialogTitle>
        <DialogDescription />
      </DialogHeader>

      <DialogBody>
        <form
          id="correction-form"
          class="space-y-4"
          @submit.prevent="submit"
        >
          <FloatingLabelField
            label="Pegawai"
            floating
          >
            <Input
              :model-value="record?.holder.displayName ?? '-'"
              disabled
            />
          </FloatingLabelField>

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

          <FloatingField
            v-slot="{ componentField }"
            name="note"
            label="Catatan"
          >
            <FormControl>
              <Input v-bind="componentField" />
            </FormControl>
          </FloatingField>

          <FloatingField
            v-slot="{ componentField }"
            name="reason"
            label="Alasan koreksi"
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
          form="correction-form"
          :disabled="store.isSaving"
        >
          Simpan
        </Button>
      </DialogFooter>
    </DialogContent>
  </Dialog>
</template>
