<script setup lang="ts">
import { computed, ref, useId, watch } from 'vue'
import { Loader2, Trash2 } from '@lucide/vue'
import { toast } from 'vue-sonner'
import { PAGINATION } from '@mts241alikhlash/web-shared/constants/pagination'
import { Button } from '@mts241alikhlash/ui/button'
import { Checkbox } from '@mts241alikhlash/ui/checkbox'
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@mts241alikhlash/ui/select'
import { studentEnrollmentApi } from '@/features/lookup/classroom'
import type { StudentEnrollment } from '@/features/lookup/classroom/types'
import { extracurricularApi } from '../api/extracurricularApi'

const props = defineProps<{
  item: { id: string; name: string } | null
  semesterId: string
}>()
const open = defineModel<boolean>('open', { required: true })
const emit = defineEmits<{ saved: [] }>()

const id = useId()
const enrollments = ref<StudentEnrollment[]>([])
const memberIds = ref(new Set<string>())
const classroomId = ref('')
const picked = ref(new Set<string>())
const loading = ref(false)
const saving = ref(false)

const byId = computed(() => new Map(enrollments.value.map((e) => [e.id, e])))
const classrooms = computed(() =>
  [
    ...new Map(
      enrollments.value.map((e) => [
        e.classroomId,
        { id: e.classroomId, code: e.classroom?.displayName ?? '-' },
      ]),
    ).values(),
  ].sort((a, b) => a.code.localeCompare(b.code, 'id', { numeric: true })),
)
const classroomCode = (cid: string) =>
  classrooms.value.find((c) => c.id === cid)?.code ?? '-'
const nameOf = (e: StudentEnrollment | undefined) =>
  e?.student?.user?.profile?.name ?? '-'

const members = computed(() =>
  [...memberIds.value]
    .map((eid) => byId.value.get(eid))
    .filter((e): e is StudentEnrollment => Boolean(e))
    .sort(
      (a, b) =>
        classroomCode(a.classroomId).localeCompare(
          classroomCode(b.classroomId),
          'id',
          { numeric: true },
        ) || nameOf(a).localeCompare(nameOf(b), 'id'),
    ),
)

const candidates = computed(() =>
  enrollments.value
    .filter(
      (e) => e.classroomId === classroomId.value && !memberIds.value.has(e.id),
    )
    .sort((a, b) => nameOf(a).localeCompare(nameOf(b), 'id')),
)

watch(open, async (isOpen) => {
  if (!isOpen || !props.item) return
  classroomId.value = ''
  picked.value = new Set()
  loading.value = true
  try {
    const [roster, enrolled] = await Promise.all([
      extracurricularApi.members(props.item.id, props.semesterId),
      studentEnrollmentApi.getEnrollments({
        semesterId: props.semesterId,
        limit: PAGINATION.REFERENCE_LIMIT,
      }),
    ])
    memberIds.value = new Set(roster.data.data)
    enrollments.value = enrolled.data?.data ?? []
  } finally {
    loading.value = false
  }
})

watch(classroomId, () => {
  picked.value = new Set()
})

function toggle(eid: string, checked: boolean) {
  const next = new Set(picked.value)
  if (checked) next.add(eid)
  else next.delete(eid)
  picked.value = next
}

function addPicked() {
  memberIds.value = new Set([...memberIds.value, ...picked.value])
  picked.value = new Set()
}

function removeMember(eid: string) {
  const next = new Set(memberIds.value)
  next.delete(eid)
  memberIds.value = next
}

async function save() {
  if (!props.item) return
  saving.value = true
  try {
    await extracurricularApi.saveMembers(props.item.id, props.semesterId, [
      ...memberIds.value,
    ])
    toast.success('Anggota disimpan.')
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
        <DialogTitle>Anggota · {{ item?.name }}</DialogTitle>
        <DialogDescription
          >Anggota ekstrakurikuler semester ini.</DialogDescription
        >
      </DialogHeader>
      <DialogBody class="space-y-4">
        <p
          v-if="loading"
          class="text-muted-foreground"
        >
          Memuat…
        </p>
        <template v-else>
          <section class="space-y-2">
            <h3 class="text-md font-medium">Tambah dari kelas</h3>
            <FloatingLabelField
              label="Kelas"
              :for="`${id}-classroom`"
              class="w-fit min-w-36"
              floating
            >
              <Select v-model="classroomId">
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
            <div
              v-if="candidates.length > 0"
              class="space-y-2"
            >
              <div
                class="max-h-48 space-y-1 overflow-y-auto rounded-md border p-2"
              >
                <label
                  v-for="e in candidates"
                  :key="e.id"
                  class="flex items-center gap-2"
                >
                  <Checkbox
                    :model-value="picked.has(e.id)"
                    @update:model-value="(v) => toggle(e.id, v === true)"
                  />
                  {{ nameOf(e) }}
                  <span class="text-muted-foreground">{{
                    e.student?.nis
                  }}</span>
                </label>
              </div>
              <Button
                variant="outline"
                :disabled="picked.size === 0"
                @click="addPicked"
              >
                Tambah {{ picked.size || '' }} siswa
              </Button>
            </div>
            <p
              v-else-if="classroomId"
              class="text-muted-foreground"
            >
              Semua siswa kelas ini sudah menjadi anggota.
            </p>
          </section>

          <section class="space-y-2">
            <h3 class="text-md font-medium">Anggota ({{ members.length }})</h3>
            <p
              v-if="members.length === 0"
              class="text-muted-foreground"
            >
              Belum ada anggota.
            </p>
            <ul
              v-else
              class="max-h-72 divide-y overflow-y-auto rounded-md border"
            >
              <li
                v-for="e in members"
                :key="e.id"
                class="flex items-center justify-between gap-2 px-4 py-1"
              >
                <span>
                  {{ nameOf(e) }}
                  <span class="text-muted-foreground">
                    · {{ classroomCode(e.classroomId) }}
                  </span>
                </span>
                <Button
                  variant="ghost"
                  size="icon-sm"
                  :aria-label="`Keluarkan ${nameOf(e)}`"
                  @click="removeMember(e.id)"
                >
                  <Trash2 />
                </Button>
              </li>
            </ul>
          </section>
        </template>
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
          :disabled="saving || loading"
          @click="save"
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
