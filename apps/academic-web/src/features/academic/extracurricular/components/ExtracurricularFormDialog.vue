<script setup lang="ts">
import { ref, useId, watch } from 'vue'
import { Loader2, Plus, Trash2 } from '@lucide/vue'
import { toast } from 'vue-sonner'
import { useFieldArray, useForm } from 'vee-validate'
import * as z from 'zod'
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
import {
  FloatingField,
  FormControl,
  toTypedSchema,
} from '@mts241alikhlash/ui/form'
import { Input } from '@mts241alikhlash/ui/input'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@mts241alikhlash/ui/select'
import { Textarea } from '@mts241alikhlash/ui/textarea'
import type { EmployeeRosterRef } from '@/features/academic/shared/roster/rosterApi'
import {
  DAY_LABELS,
  extracurricularApi,
  type Extracurricular,
} from '../api/extracurricularApi'

const props = defineProps<{
  item: Extracurricular | null
  employees: EmployeeRosterRef[]
}>()
const open = defineModel<boolean>('open', { required: true })
const emit = defineEmits<{ saved: [] }>()

const NONE = 'none'
const TIME = /^([01]\d|2[0-3]):[0-5]\d$/
const id = useId()
const saving = ref(false)

const scheduleSchema = z
  .object({
    dayOfWeek: z.number().int().min(1).max(7),
    startTime: z.string().regex(TIME, 'Jam mulai tidak valid.'),
    endTime: z.string().regex(TIME, 'Jam selesai tidak valid.'),
    place: z.string().trim().max(100, 'Tempat maksimal 100 karakter.'),
  })
  .refine((s) => s.endTime > s.startTime, {
    message: 'Jam selesai harus setelah jam mulai.',
    path: ['endTime'],
  })

const { handleSubmit, resetForm } = useForm({
  validationSchema: toTypedSchema(
    z.object({
      name: z
        .string()
        .trim()
        .min(1, 'Nama ekstrakurikuler wajib diisi.')
        .max(100, 'Nama maksimal 100 karakter.'),
      supervisor: z.string(),
      description: z
        .string()
        .trim()
        .max(500, 'Deskripsi maksimal 500 karakter.'),
      schedules: z.array(scheduleSchema).max(14, 'Jadwal latihan maksimal 14.'),
    }),
  ),
})
const scheduleArray = useFieldArray<z.input<typeof scheduleSchema>>('schedules')
const schedules = scheduleArray.fields

watch(open, (isOpen) => {
  if (!isOpen) return
  resetForm({
    values: {
      name: props.item?.name ?? '',
      description: props.item?.description ?? '',
      supervisor: props.item?.supervisorEmployeeId ?? NONE,
      schedules: (props.item?.schedules ?? []).map((s) => ({
        dayOfWeek: s.dayOfWeek,
        startTime: s.startTime,
        endTime: s.endTime,
        place: s.place ?? '',
      })),
    },
  })
})

function addSchedule() {
  scheduleArray.push({
    dayOfWeek: 6,
    startTime: '14:00',
    endTime: '15:30',
    place: '',
  })
}

const submit = handleSubmit(async (values) => {
  saving.value = true
  try {
    const payload = {
      name: values.name,
      description: values.description || null,
      supervisorEmployeeId:
        values.supervisor === NONE ? null : values.supervisor,
      schedules: values.schedules.map((s) => ({
        ...s,
        place: s.place || null,
      })),
    }
    if (props.item) await extracurricularApi.update(props.item.id, payload)
    else await extracurricularApi.create(payload)
    toast.success('Ekstrakurikuler disimpan.')
    emit('saved')
    open.value = false
  } finally {
    saving.value = false
  }
})
</script>

<template>
  <Dialog
    :open="open"
    @update:open="(value) => !saving && (open = value)"
  >
    <DialogContent size="xl">
      <DialogHeader standard>
        <DialogTitle>
          {{ item ? 'Ubah Ekstrakurikuler' : 'Tambah Ekstrakurikuler' }}
        </DialogTitle>
        <DialogDescription>
          Nama, pembina, dan jadwal latihan ekstrakurikuler.
        </DialogDescription>
      </DialogHeader>
      <DialogBody class="space-y-4">
        <form
          :id="`${id}-form`"
          class="space-y-3"
          @submit.prevent="submit"
        >
          <div class="grid gap-4 sm:grid-cols-2">
            <FloatingField
              v-slot="{ componentField }"
              name="name"
              label="Nama ekstrakurikuler"
              required
            >
              <FormControl>
                <Input
                  v-bind="componentField"
                  maxlength="100"
                />
              </FormControl>
            </FloatingField>
            <FloatingField
              v-slot="{ value, handleChange }"
              name="supervisor"
              label="Pembina"
              always-float
            >
              <div>
                <Select
                  :model-value="value"
                  @update:model-value="handleChange"
                >
                  <FormControl>
                    <SelectTrigger class="w-full">
                      <SelectValue />
                    </SelectTrigger>
                  </FormControl>
                  <SelectContent>
                    <SelectItem :value="NONE">Belum ditentukan</SelectItem>
                    <SelectItem
                      v-for="e in employees"
                      :key="e.id"
                      :value="e.id"
                    >
                      {{ e.user?.profile?.name ?? e.nip ?? e.id }}
                    </SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </FloatingField>
          </div>
          <FloatingField
            v-slot="{ componentField }"
            name="description"
            label="Deskripsi"
          >
            <div class="content-start">
              <FormControl>
                <Textarea
                  v-bind="componentField"
                  rows="2"
                  maxlength="500"
                  class="resize-none"
                />
              </FormControl>
            </div>
          </FloatingField>

          <section class="space-y-2">
            <h3 class="text-md font-medium">Jadwal Latihan</h3>
            <p
              v-if="schedules.length === 0"
              class="text-muted-foreground"
            >
              Belum ada jadwal latihan.
            </p>
            <div
              v-for="(schedule, index) in schedules"
              :key="schedule.key"
              class="grid grid-cols-[8rem_6rem_6rem_1fr_auto] items-start gap-2"
            >
              <FloatingField
                v-slot="{ value, handleChange }"
                :name="`schedules[${index}].dayOfWeek`"
                label="Hari"
                always-float
              >
                <div>
                  <Select
                    :model-value="String(value)"
                    @update:model-value="(v) => handleChange(Number(v))"
                  >
                    <FormControl>
                      <SelectTrigger class="w-full">
                        <SelectValue />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      <SelectItem
                        v-for="day in 7"
                        :key="day"
                        :value="String(day)"
                      >
                        {{ DAY_LABELS[day] }}
                      </SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </FloatingField>
              <FloatingField
                v-slot="{ componentField }"
                :name="`schedules[${index}].startTime`"
                label="Mulai"
                always-float
              >
                <FormControl>
                  <Input
                    v-bind="componentField"
                    type="time"
                  />
                </FormControl>
              </FloatingField>
              <FloatingField
                v-slot="{ componentField }"
                :name="`schedules[${index}].endTime`"
                label="Selesai"
                always-float
              >
                <FormControl>
                  <Input
                    v-bind="componentField"
                    type="time"
                  />
                </FormControl>
              </FloatingField>
              <FloatingField
                v-slot="{ componentField }"
                :name="`schedules[${index}].place`"
                label="Tempat"
              >
                <FormControl>
                  <Input
                    v-bind="componentField"
                    maxlength="100"
                  />
                </FormControl>
              </FloatingField>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                class="mt-3"
                :aria-label="`Hapus jadwal ${index + 1}`"
                @click="scheduleArray.remove(index)"
              >
                <Trash2 />
              </Button>
            </div>
            <Button
              type="button"
              variant="outline"
              @click="addSchedule"
            >
              <Plus />
              Tambah Jadwal
            </Button>
          </section>
        </form>
      </DialogBody>
      <DialogFooter
        standard
        class="justify-between"
      >
        <Button
          variant="outline"
          :disabled="saving"
          @click="open = false"
        >
          Batal
        </Button>
        <Button
          type="submit"
          :form="`${id}-form`"
          :disabled="saving"
        >
          <Loader2
            v-if="saving"
            class="animate-spin"
          />
          Simpan
        </Button>
      </DialogFooter>
    </DialogContent>
  </Dialog>
</template>
