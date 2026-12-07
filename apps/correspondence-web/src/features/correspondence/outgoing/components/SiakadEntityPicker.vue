<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { AlertTriangle, Check, Users } from '@lucide/vue'
import { SearchInput } from '@mts241alikhlash/ui'
import { Alert, AlertDescription, AlertTitle } from '@mts241alikhlash/ui/alert'
import { Button } from '@mts241alikhlash/ui/button'
import { Checkbox } from '@mts241alikhlash/ui/checkbox'
import { Input } from '@mts241alikhlash/ui/input'
import type { TemplateEntitySource } from '@/features/correspondence/templates/services/templatesService'
import {
  type SiakadLookupMode,
  useSiakadLookup,
} from '../composables/useOutgoingLetters'
import type {
  EmployeeLookupItem,
  StudentLookupItem,
} from '../services/outgoingService'
import { formatGregorianDate } from '../utils/hijriDate'
import {
  buildEmployeeTableHtml,
  type EmployeeTableRow,
} from '../utils/sanitizeLetterHtml'

const props = withDefaults(
  defineProps<{
    entitySource?: TemplateEntitySource
    disabled?: boolean
  }>(),
  {
    entitySource: 'NONE',
    disabled: false,
  },
)

const emit = defineEmits<{
  'apply-student': [
    payload: {
      entityId: string
      entityType: 'STUDENT'
      placeholders: Record<string, string>
      summary: string
    },
  ]
  'apply-employee': [
    payload: {
      entityId: string
      entityType: 'EMPLOYEE'
      placeholders: Record<string, string>
      summary: string
    },
  ]
  'apply-employees-table': [
    payload: {
      rows: EmployeeTableRow[]
      tableHtml: string
      summary: string
    },
  ]
  degraded: [value: boolean]
}>()

const activeMode = ref<SiakadLookupMode>(
  props.entitySource === 'NONE' ? 'STUDENT' : props.entitySource,
)
const searchTerm = ref('')
const selectedEmployees = ref<
  Record<string, { item: EmployeeLookupItem; role: string }>
>({})

watch(
  () => props.entitySource,
  (next) => {
    if (next !== 'NONE') {
      activeMode.value = next
    }
  },
)

const lookupMode = computed(() => activeMode.value)
const { students, employees, isPending, degraded } = useSiakadLookup(
  lookupMode,
  computed(() => searchTerm.value),
)

watch(
  degraded,
  (val) => {
    emit('degraded', val)
  },
  { immediate: true },
)

const selectedEmployeeList = computed(() =>
  Object.values(selectedEmployees.value),
)

function formatGender(raw: string | null): string {
  if (!raw) return '-'
  const normalized = raw.trim().toUpperCase()
  if (
    normalized === 'L' ||
    normalized === 'MALE' ||
    normalized === 'LAKI_LAKI'
  ) {
    return 'Laki-laki'
  }
  if (
    normalized === 'P' ||
    normalized === 'FEMALE' ||
    normalized === 'PEREMPUAN'
  ) {
    return 'Perempuan'
  }
  return raw
}

function formatBirthInfo(
  birthPlace: string | null,
  birthDate: string | null,
): string {
  const formattedDate = birthDate ? formatGregorianDate(birthDate) : ''
  if (birthPlace && formattedDate) return `${birthPlace}, ${formattedDate}`
  if (birthPlace) return birthPlace
  if (formattedDate) return formattedDate
  return '-'
}

function selectStudent(student: StudentLookupItem): void {
  if (props.disabled) return
  const classroom = student.classroomName ?? '-'
  emit('apply-student', {
    entityId: student.id,
    entityType: 'STUDENT',
    summary: `${student.name} (${classroom})`,
    placeholders: {
      nama_siswa: student.name,
      nis: student.nis || '-',
      nisn: student.nisn || '-',
      kelas: classroom,
      kelas_siswa: classroom,
      ttl_siswa: formatBirthInfo(student.birthPlace, student.birthDate),
      jenis_kelamin_siswa: formatGender(student.gender),
    },
  })
}

function selectEmployee(employee: EmployeeLookupItem): void {
  if (props.disabled) return
  const position = employee.positions.join(', ') || '-'
  emit('apply-employee', {
    entityId: employee.id,
    entityType: 'EMPLOYEE',
    summary: employee.name,
    placeholders: {
      nama_pegawai: employee.name,
      nip: employee.nip ?? '-',
      nip_pegawai: employee.nip ?? '-',
      jabatan_pegawai: position,
    },
  })
}

function isEmployeeSelected(id: string): boolean {
  return Boolean(selectedEmployees.value[id])
}

function toggleEmployeeSelection(employee: EmployeeLookupItem): void {
  if (props.disabled) return
  const next = { ...selectedEmployees.value }
  if (next[employee.id]) {
    delete next[employee.id]
  } else {
    next[employee.id] = { item: employee, role: '' }
  }
  selectedEmployees.value = next
}

function updateEmployeeRole(id: string, value: string | number): void {
  const entry = selectedEmployees.value[id]
  if (!entry) return
  selectedEmployees.value = {
    ...selectedEmployees.value,
    [id]: { ...entry, role: String(value) },
  }
}

function applyEmployeesTable(): void {
  if (props.disabled || selectedEmployeeList.value.length === 0) return
  const rows: EmployeeTableRow[] = selectedEmployeeList.value.map((entry) => ({
    name: entry.item.name,
    position: entry.item.positions.join(', ') || '-',
    role: entry.role.trim() || undefined,
  }))
  const tableHtml = buildEmployeeTableHtml(rows)
  emit('apply-employees-table', {
    rows,
    tableHtml,
    summary: `${rows.length} Pegawai`,
  })
}

const MODE_OPTIONS: readonly { value: SiakadLookupMode; label: string }[] = [
  { value: 'STUDENT', label: '1 Santri' },
  { value: 'EMPLOYEE', label: '1 Pegawai' },
  { value: 'EMPLOYEES_MULTI', label: 'Banyak Pegawai' },
]
</script>

<template>
  <div
    class="space-y-3 rounded-md border bg-muted/20 p-3"
    data-testid="siakad-entity-picker"
  >
    <div class="flex flex-wrap items-center justify-between gap-2">
      <div class="flex items-center gap-1.5 text-control font-semibold">
        <Users
          class="size-4 text-muted-foreground"
          aria-hidden="true"
        />
        <span>Ambil Data SIAKAD</span>
      </div>
      <div class="flex flex-wrap gap-1">
        <Button
          v-for="opt in MODE_OPTIONS"
          :key="opt.value"
          type="button"
          size="xs"
          :variant="activeMode === opt.value ? 'default' : 'outline'"
          :disabled="disabled"
          :data-testid="`siakad-mode-${opt.value}`"
          @click="activeMode = opt.value"
        >
          {{ opt.label }}
        </Button>
      </div>
    </div>

    <Alert
      v-if="degraded"
      data-testid="siakad-degraded-alert"
      class="border-warning/30 bg-warning/10 text-warning"
    >
      <AlertTriangle class="size-4" />
      <AlertTitle>Koneksi SIAKAD terbatas</AlertTitle>
      <AlertDescription>
        Data SIAKAD sedang terganggu. Anda tetap dapat mengetik isi surat dan
        data penerima secara manual.
      </AlertDescription>
    </Alert>

    <SearchInput
      v-model="searchTerm"
      class="w-full sm:w-full"
      :disabled="disabled"
      :label="
        activeMode === 'STUDENT'
          ? 'Cari nama atau NIS santri'
          : 'Cari nama atau NIP pegawai'
      "
    />

    <p
      v-if="isPending"
      class="text-control text-muted-foreground"
    >
      Mencari data SIAKAD...
    </p>

    <template v-else-if="activeMode === 'STUDENT'">
      <p
        v-if="students.length === 0"
        class="text-control text-muted-foreground"
      >
        Tidak ada data santri yang cocok.
      </p>
      <div
        v-else
        class="max-h-48 space-y-1 overflow-y-auto"
      >
        <div
          v-for="student in students"
          :key="student.id"
          class="flex items-center justify-between gap-2 rounded-md border bg-background px-2 py-1.5"
        >
          <div class="min-w-0">
            <p class="truncate text-control font-medium text-foreground">
              {{ student.name }}
            </p>
            <p class="truncate text-control text-muted-foreground tabular-nums">
              NIS {{ student.nis }} · NISN {{ student.nisn }}
              {{ student.classroomName ? `· ${student.classroomName}` : '' }}
            </p>
          </div>
          <Button
            type="button"
            size="xs"
            variant="outline"
            :disabled="disabled"
            :data-testid="`siakad-select-student-${student.id}`"
            @click="selectStudent(student)"
          >
            <Check aria-hidden="true" />
            Sisipkan
          </Button>
        </div>
      </div>
    </template>

    <template v-else-if="activeMode === 'EMPLOYEE'">
      <p
        v-if="employees.length === 0"
        class="text-control text-muted-foreground"
      >
        Tidak ada data pegawai yang cocok.
      </p>
      <div
        v-else
        class="max-h-48 space-y-1 overflow-y-auto"
      >
        <div
          v-for="emp in employees"
          :key="emp.id"
          class="flex items-center justify-between gap-2 rounded-md border bg-background px-2 py-1.5"
        >
          <div class="min-w-0">
            <p class="truncate text-control font-medium text-foreground">
              {{ emp.name }}
            </p>
            <p class="truncate text-control text-muted-foreground tabular-nums">
              {{ emp.positions.join(', ') || 'Pegawai' }}
              {{ emp.nip ? `· NIP ${emp.nip}` : '' }}
            </p>
          </div>
          <Button
            type="button"
            size="xs"
            variant="outline"
            :disabled="disabled"
            :data-testid="`siakad-select-employee-${emp.id}`"
            @click="selectEmployee(emp)"
          >
            <Check aria-hidden="true" />
            Sisipkan
          </Button>
        </div>
      </div>
    </template>

    <template v-else>
      <p
        v-if="employees.length === 0"
        class="text-control text-muted-foreground"
      >
        Tidak ada data pegawai yang cocok.
      </p>
      <div
        v-else
        class="max-h-56 space-y-1.5 overflow-y-auto"
      >
        <div
          v-for="emp in employees"
          :key="emp.id"
          class="space-y-1.5 rounded-md border bg-background px-2 py-1.5"
        >
          <label class="flex cursor-pointer items-center gap-2">
            <Checkbox
              :model-value="isEmployeeSelected(emp.id)"
              :disabled="disabled"
              :data-testid="`siakad-employee-toggle-${emp.id}`"
              @update:model-value="() => toggleEmployeeSelection(emp)"
            />
            <div class="min-w-0 flex-1">
              <p class="truncate text-control font-medium text-foreground">
                {{ emp.name }}
              </p>
              <p class="truncate text-control text-muted-foreground">
                {{ emp.positions.join(', ') || 'Pegawai' }}
              </p>
            </div>
          </label>
          <Input
            v-if="isEmployeeSelected(emp.id)"
            :model-value="selectedEmployees[emp.id]?.role ?? ''"
            placeholder="Tugas / Jabatan di kepanitiaan (opsional)"
            :disabled="disabled"
            :data-testid="`siakad-employee-role-${emp.id}`"
            @update:model-value="(val) => updateEmployeeRole(emp.id, val)"
          />
        </div>
      </div>

      <div class="flex items-center justify-between gap-2 pt-1">
        <span class="text-control text-muted-foreground">
          {{ selectedEmployeeList.length }} pegawai dipilih
        </span>
        <Button
          type="button"
          size="xs"
          :disabled="disabled || selectedEmployeeList.length === 0"
          data-testid="siakad-apply-employees-button"
          @click="applyEmployeesTable"
        >
          Sisipkan Tabel Pegawai
        </Button>
      </div>
    </template>
  </div>
</template>
