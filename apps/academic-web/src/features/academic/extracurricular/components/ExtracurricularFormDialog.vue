<script setup lang="ts">
import { ref, useId, watch } from 'vue'
import { Loader2, Plus, Trash2 } from '@lucide/vue'
import { toast } from 'vue-sonner'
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
import { FloatingLabelField } from '@mts241alikhlash/ui/form'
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
  type ExtracurricularSchedule,
} from '../api/extracurricularApi'

const props = defineProps<{
  item: Extracurricular | null
  employees: EmployeeRosterRef[]
}>()
const open = defineModel<boolean>('open', { required: true })
const emit = defineEmits<{ saved: [] }>()

const NONE = 'none'
const id = useId()
const name = ref('')
const description = ref('')
const supervisor = ref(NONE)
const schedules = ref<ExtracurricularSchedule[]>([])
const saving = ref(false)
const nameError = ref<string | undefined>()

watch(open, (isOpen) => {
  if (!isOpen) return
  name.value = props.item?.name ?? ''
  description.value = props.item?.description ?? ''
  supervisor.value = props.item?.supervisorEmployeeId ?? NONE
  schedules.value = (props.item?.schedules ?? []).map((s) => ({
    dayOfWeek: s.dayOfWeek,
    startTime: s.startTime,
    endTime: s.endTime,
    place: s.place,
  }))
  nameError.value = undefined
})

function addSchedule() {
  schedules.value.push({
    dayOfWeek: 6,
    startTime: '14:00',
    endTime: '15:30',
    place: null,
  })
}

async function submit() {
  if (!name.value.trim()) {
    nameError.value = 'Nama ekstrakurikuler wajib diisi'
    return
  }
  saving.value = true
  try {
    const payload = {
      name: name.value.trim(),
      description: description.value.trim() || null,
      supervisorEmployeeId: supervisor.value === NONE ? null : supervisor.value,
      schedules: schedules.value.map((s) => ({
        ...s,
        place: s.place?.trim() || null,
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
}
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
            <FloatingLabelField
              label="Nama ekstrakurikuler"
              :for="`${id}-name`"
              :error="nameError"
              required
              floating
            >
              <Input
                :id="`${id}-name`"
                v-model="name"
                maxlength="100"
              />
            </FloatingLabelField>
            <FloatingLabelField
              label="Pembina"
              :for="`${id}-supervisor`"
              floating
            >
              <Select v-model="supervisor">
                <SelectTrigger
                  :id="`${id}-supervisor`"
                  class="w-full"
                >
                  <SelectValue />
                </SelectTrigger>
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
            </FloatingLabelField>
          </div>
          <FloatingLabelField
            label="Deskripsi"
            :for="`${id}-description`"
            floating
          >
            <Textarea
              :id="`${id}-description`"
              v-model="description"
              rows="2"
              maxlength="500"
            />
          </FloatingLabelField>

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
              :key="index"
              class="grid grid-cols-[8rem_6rem_6rem_1fr_auto] items-end gap-2"
            >
              <FloatingLabelField
                label="Hari"
                :for="`${id}-day-${index}`"
                floating
              >
                <Select
                  :model-value="String(schedule.dayOfWeek)"
                  @update:model-value="(v) => (schedule.dayOfWeek = Number(v))"
                >
                  <SelectTrigger
                    :id="`${id}-day-${index}`"
                    class="w-full"
                  >
                    <SelectValue />
                  </SelectTrigger>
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
              </FloatingLabelField>
              <FloatingLabelField
                label="Mulai"
                :for="`${id}-start-${index}`"
                floating
              >
                <Input
                  :id="`${id}-start-${index}`"
                  v-model="schedule.startTime"
                  type="time"
                />
              </FloatingLabelField>
              <FloatingLabelField
                label="Selesai"
                :for="`${id}-end-${index}`"
                floating
              >
                <Input
                  :id="`${id}-end-${index}`"
                  v-model="schedule.endTime"
                  type="time"
                />
              </FloatingLabelField>
              <FloatingLabelField
                label="Tempat"
                :for="`${id}-place-${index}`"
                floating
              >
                <Input
                  :id="`${id}-place-${index}`"
                  :model-value="schedule.place ?? ''"
                  maxlength="100"
                  @update:model-value="(v) => (schedule.place = String(v))"
                />
              </FloatingLabelField>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                :aria-label="`Hapus jadwal ${index + 1}`"
                @click="schedules.splice(index, 1)"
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
