<script setup lang="ts">
import { computed, ref, useId, watch } from 'vue'
import { Loader2 } from '@lucide/vue'
import { toast } from 'vue-sonner'
import { PAGINATION } from '@mts241alikhlash/web-shared/constants/pagination'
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
  type AcceptableValue,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@mts241alikhlash/ui/select'
import { studentEnrollmentApi } from '@/features/academic/classroom'
import type {
  Classroom,
  StudentEnrollment,
} from '@/features/academic/classroom/types'
import {
  achievementApi,
  type Achievement,
  type CompetitionRef,
} from '../api/achievementApi'

const props = defineProps<{
  item: Achievement | null
  semesterId: string
  classrooms: Classroom[]
  fields: CompetitionRef[]
  levels: CompetitionRef[]
}>()
const open = defineModel<boolean>('open', { required: true })
const emit = defineEmits<{ saved: [] }>()

const NONE = 'none'
const id = useId()
const classroomId = ref('')
const enrollmentId = ref('')
const students = ref<StudentEnrollment[]>([])
const name = ref('')
const fieldId = ref(NONE)
const levelId = ref(NONE)
const rank = ref('')
const achievedOn = ref('')
const saving = ref(false)
const submitted = ref(false)

const studentError = computed(() =>
  submitted.value && !enrollmentId.value ? 'Siswa wajib dipilih' : undefined,
)
const nameError = computed(() =>
  submitted.value && !name.value.trim()
    ? 'Nama prestasi wajib diisi'
    : undefined,
)

const options = computed(() =>
  students.value
    .filter((e) => e.classroomId === classroomId.value)
    .map((e) => ({ id: e.id, name: e.student?.user?.profile?.name ?? '-' }))
    .sort((a, b) => a.name.localeCompare(b.name, 'id')),
)

watch(open, async (isOpen) => {
  if (!isOpen) return
  classroomId.value = ''
  enrollmentId.value = props.item?.enrollmentId ?? ''
  name.value = props.item?.name ?? ''
  fieldId.value = props.item?.fieldId ?? NONE
  levelId.value = props.item?.levelId ?? NONE
  rank.value = props.item?.rank ?? ''
  achievedOn.value = props.item?.achievedOn ?? ''
  submitted.value = false
  if (props.item) return
  const res = await studentEnrollmentApi.getEnrollments({
    semesterId: props.semesterId,
    limit: PAGINATION.REFERENCE_LIMIT,
  })
  students.value = res.data?.data ?? []
})

function chooseClassroom(value: AcceptableValue) {
  classroomId.value = typeof value === 'string' ? value : ''
  enrollmentId.value = ''
}

const reference = (value: string) => (value === NONE ? null : value)

async function submit() {
  submitted.value = true
  if (studentError.value || nameError.value) return
  saving.value = true
  try {
    const payload = {
      enrollmentId: enrollmentId.value,
      semesterId: props.item?.semesterId ?? props.semesterId,
      name: name.value.trim(),
      fieldId: reference(fieldId.value),
      levelId: reference(levelId.value),
      rank: rank.value.trim() || null,
      achievedOn: achievedOn.value || null,
    }
    if (props.item) await achievementApi.update(props.item.id, payload)
    else await achievementApi.create(payload)
    toast.success('Prestasi disimpan.')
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
          {{ item ? 'Ubah Prestasi' : 'Tambah Prestasi' }}
        </DialogTitle>
        <DialogDescription>
          Prestasi siswa yang dicetak di rapor semester ini.
        </DialogDescription>
      </DialogHeader>
      <DialogBody>
        <form
          :id="`${id}-form`"
          class="grid gap-4 sm:grid-cols-2"
          @submit.prevent="submit"
        >
          <template v-if="!item">
            <FloatingLabelField
              label="Kelas"
              :for="`${id}-classroom`"
              floating
            >
              <Select
                :model-value="classroomId"
                @update:model-value="chooseClassroom"
              >
                <SelectTrigger
                  :id="`${id}-classroom`"
                  class="w-full"
                >
                  <SelectValue placeholder="Pilih kelas" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem
                    v-for="c in classrooms"
                    :key="c.id"
                    :value="c.id"
                  >
                    {{ c.code }}
                  </SelectItem>
                </SelectContent>
              </Select>
            </FloatingLabelField>
            <FloatingLabelField
              label="Siswa"
              :for="`${id}-student`"
              :error="studentError"
              required
              floating
            >
              <Select v-model="enrollmentId">
                <SelectTrigger
                  :id="`${id}-student`"
                  class="w-full"
                >
                  <SelectValue placeholder="Pilih siswa" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem
                    v-for="s in options"
                    :key="s.id"
                    :value="s.id"
                  >
                    {{ s.name }}
                  </SelectItem>
                </SelectContent>
              </Select>
            </FloatingLabelField>
          </template>
          <FloatingLabelField
            label="Nama prestasi"
            :for="`${id}-name`"
            :error="nameError"
            class="sm:col-span-2"
            required
            floating
          >
            <Input
              :id="`${id}-name`"
              v-model="name"
              maxlength="150"
            />
          </FloatingLabelField>
          <FloatingLabelField
            label="Bidang lomba"
            :for="`${id}-field`"
            floating
          >
            <Select v-model="fieldId">
              <SelectTrigger
                :id="`${id}-field`"
                class="w-full"
              >
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem :value="NONE">-</SelectItem>
                <SelectItem
                  v-for="f in fields"
                  :key="f.id"
                  :value="f.id"
                >
                  {{ f.name }}
                </SelectItem>
              </SelectContent>
            </Select>
          </FloatingLabelField>
          <FloatingLabelField
            label="Tingkat lomba"
            :for="`${id}-level`"
            floating
          >
            <Select v-model="levelId">
              <SelectTrigger
                :id="`${id}-level`"
                class="w-full"
              >
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem :value="NONE">-</SelectItem>
                <SelectItem
                  v-for="l in levels"
                  :key="l.id"
                  :value="l.id"
                >
                  {{ l.name }}
                </SelectItem>
              </SelectContent>
            </Select>
          </FloatingLabelField>
          <FloatingLabelField
            label="Peringkat"
            :for="`${id}-rank`"
            floating
          >
            <Input
              :id="`${id}-rank`"
              v-model="rank"
              maxlength="50"
            />
          </FloatingLabelField>
          <FloatingLabelField
            label="Tanggal"
            :for="`${id}-date`"
            floating
          >
            <Input
              :id="`${id}-date`"
              v-model="achievedOn"
              type="date"
            />
          </FloatingLabelField>
        </form>
      </DialogBody>
      <DialogFooter
        standard
        class="justify-between"
      >
        <Button
          type="button"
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
