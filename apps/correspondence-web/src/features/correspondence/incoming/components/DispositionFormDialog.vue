<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { useForm } from 'vee-validate'
import { AlertTriangle, Check } from '@lucide/vue'
import { DatePicker, SearchInput } from '@mts241alikhlash/ui'
import { Alert, AlertDescription, AlertTitle } from '@mts241alikhlash/ui/alert'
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
  FloatingLabelField,
  FormControl,
} from '@mts241alikhlash/ui/form'
import { Input } from '@mts241alikhlash/ui/input'
import { Textarea } from '@mts241alikhlash/ui/textarea'
import { toDateInputValue } from '@/features/correspondence/outgoing/utils/hijriDate'
import { useEmployeeLookup } from '../composables/useIncomingLetters'
import { dispositionFormSchema } from '../schemas/incomingSchemas'
import type {
  CreateDispositionPayload,
  EmployeeLookupItem,
  IncomingLetterDisposition,
  UpdateDispositionPayload,
} from '../services/incomingService'

const props = withDefaults(
  defineProps<{
    open: boolean
    editing: IncomingLetterDisposition | null
    submitting?: boolean
    errorMessage?: string | null
  }>(),
  {
    submitting: false,
    errorMessage: null,
  },
)

const emit = defineEmits<{
  'update:open': [value: boolean]
  create: [payload: CreateDispositionPayload]
  update: [payload: { id: string; data: UpdateDispositionPayload }]
}>()

const employeeSearch = ref('')
const manualMode = ref(false)

const lookupEnabled = computed(() => props.open && !props.editing)
const {
  employees,
  isPending: lookupPending,
  degraded,
} = useEmployeeLookup(
  computed(() => employeeSearch.value),
  lookupEnabled,
)

const { handleSubmit, resetForm, values, setFieldValue } = useForm({
  validationSchema: dispositionFormSchema,
  initialValues: {
    isEdit: false,
    assigneeUserId: '',
    assigneeName: '',
    assigneePosition: '',
    instruction: '',
    dueDate: '',
  },
})

watch(
  () => [props.open, props.editing] as const,
  ([isOpen, editing]) => {
    if (!isOpen) return
    employeeSearch.value = ''
    manualMode.value = false
    resetForm({
      values: {
        isEdit: Boolean(editing),
        assigneeUserId: editing?.assigneeUserId ?? '',
        assigneeName: editing?.assigneeNameSnapshot ?? '',
        assigneePosition: editing?.assigneePositionSnapshot ?? '',
        instruction: editing?.instruction ?? '',
        dueDate: editing?.dueDate ? toDateInputValue(editing.dueDate) : '',
      },
    })
  },
  { immediate: true },
)

const showManualFields = computed(() => degraded.value || manualMode.value)

function selectEmployee(emp: EmployeeLookupItem): void {
  setFieldValue('assigneeUserId', emp.userId)
  setFieldValue('assigneeName', emp.name)
  setFieldValue('assigneePosition', emp.positions.join(', '))
}

const onSubmit = handleSubmit((form) => {
  const dueDateValue = form.dueDate.trim() || null
  if (props.editing) {
    emit('update', {
      id: props.editing.id,
      data: {
        instruction: form.instruction.trim(),
        dueDate: dueDateValue,
      },
    })
    return
  }

  emit('create', {
    assigneeUserId: form.assigneeUserId.trim(),
    assigneeName: form.assigneeName.trim() || null,
    assigneePosition: form.assigneePosition.trim() || null,
    instruction: form.instruction.trim(),
    dueDate: dueDateValue,
  })
})
</script>

<template>
  <Dialog
    :open="open"
    @update:open="emit('update:open', $event)"
  >
    <DialogContent
      size="md"
      data-testid="disposition-form-dialog"
    >
      <DialogHeader standard>
        <DialogTitle>
          {{ editing ? 'Ubah Disposisi' : 'Tambah Disposisi' }}
        </DialogTitle>
        <DialogDescription>
          Tetapkan penerima disposisi, instruksi tindak lanjut, dan tenggat
          waktu opsional.
        </DialogDescription>
      </DialogHeader>

      <form
        class="flex min-h-0 flex-1 flex-col"
        @submit.prevent="onSubmit"
      >
        <DialogBody class="space-y-3">
          <Alert
            v-if="errorMessage"
            variant="destructive"
            role="alert"
          >
            <AlertDescription>{{ errorMessage }}</AlertDescription>
          </Alert>

          <dl
            v-if="editing"
            class="flex flex-wrap items-start justify-between gap-x-6 gap-y-2 rounded-md border bg-muted/30 px-4 py-2"
          >
            <div class="flex flex-col gap-0.5">
              <dt class="text-control text-muted-foreground">Penerima</dt>
              <dd class="text-control font-medium text-foreground">
                {{ editing.assigneeNameSnapshot }}
              </dd>
            </div>
            <div
              v-if="editing.assigneePositionSnapshot"
              class="flex flex-col gap-0.5"
            >
              <dt class="text-control text-muted-foreground">Jabatan</dt>
              <dd class="text-control font-medium text-foreground">
                {{ editing.assigneePositionSnapshot }}
              </dd>
            </div>
          </dl>

          <template v-else>
            <div class="space-y-2 rounded-md border bg-muted/20 p-3">
              <div class="flex flex-wrap items-center justify-between gap-2">
                <span class="text-control font-medium text-foreground">
                  Penerima Disposisi
                </span>
                <Button
                  v-if="!degraded"
                  type="button"
                  size="xs"
                  variant="outline"
                  @click="manualMode = !manualMode"
                >
                  {{ manualMode ? 'Tutup Input Manual' : 'Input Manual' }}
                </Button>
              </div>

              <Alert
                v-if="degraded"
                data-testid="employee-lookup-degraded-alert"
                class="border-warning/30 bg-warning/10 text-warning"
              >
                <AlertTriangle class="size-4" />
                <AlertTitle>Direktori pegawai terbatas</AlertTitle>
                <AlertDescription>
                  Pencarian pegawai sedang terganggu. Isi UUID akun dan nama
                  penerima secara manual di bawah ini.
                </AlertDescription>
              </Alert>

              <template v-if="!degraded">
                <SearchInput
                  v-model="employeeSearch"
                  class="w-full sm:w-full"
                  label="Cari nama atau NIP pegawai"
                />

                <p
                  v-if="lookupPending"
                  class="text-control text-muted-foreground"
                >
                  Mencari data pegawai...
                </p>

                <p
                  v-else-if="employees.length === 0"
                  class="text-control text-muted-foreground"
                >
                  Tidak ada pegawai yang cocok.
                </p>

                <div
                  v-else
                  class="max-h-40 space-y-1 overflow-y-auto"
                >
                  <div
                    v-for="emp in employees"
                    :key="emp.id"
                    class="flex items-center justify-between gap-2 rounded-md border bg-background px-2 py-1.5"
                  >
                    <div class="min-w-0">
                      <p
                        class="truncate text-control font-medium text-foreground"
                      >
                        {{ emp.name }}
                      </p>
                      <p class="truncate text-control text-muted-foreground">
                        {{ emp.positions.join(', ') || 'Pegawai' }}
                      </p>
                    </div>
                    <Button
                      type="button"
                      size="xs"
                      :variant="
                        values.assigneeUserId === emp.userId
                          ? 'default'
                          : 'outline'
                      "
                      :disabled="submitting"
                      :data-testid="`select-assignee-${emp.id}`"
                      @click="selectEmployee(emp)"
                    >
                      <Check
                        v-if="values.assigneeUserId === emp.userId"
                        aria-hidden="true"
                      />
                      {{
                        values.assigneeUserId === emp.userId
                          ? 'Dipilih'
                          : 'Pilih'
                      }}
                    </Button>
                  </div>
                </div>
              </template>

              <dl
                v-if="values.assigneeUserId && !showManualFields"
                class="flex flex-wrap items-start justify-between gap-x-6 gap-y-2 rounded-md border bg-card px-4 py-2"
              >
                <div class="flex flex-col gap-0.5">
                  <dt class="text-control text-muted-foreground">Dipilih</dt>
                  <dd class="text-control font-medium text-foreground">
                    {{ values.assigneeName || '-' }}
                  </dd>
                </div>
                <div
                  v-if="values.assigneePosition"
                  class="flex flex-col gap-0.5"
                >
                  <dt class="text-control text-muted-foreground">Jabatan</dt>
                  <dd class="text-control font-medium text-foreground">
                    {{ values.assigneePosition }}
                  </dd>
                </div>
              </dl>
            </div>

            <div
              v-if="showManualFields"
              class="space-y-3"
            >
              <FloatingField
                v-slot="{ componentField }"
                name="assigneeUserId"
                label="ID Akun Pegawai (UUID)"
                required
              >
                <FormControl>
                  <Input
                    v-bind="componentField"
                    name="assigneeUserId"
                    class="tabular-nums"
                    :disabled="submitting"
                  />
                </FormControl>
              </FloatingField>

              <FloatingField
                v-slot="{ componentField }"
                name="assigneeName"
                label="Nama Penerima"
                required
              >
                <FormControl>
                  <Input
                    v-bind="componentField"
                    name="assigneeName"
                    :disabled="submitting"
                  />
                </FormControl>
              </FloatingField>

              <FloatingField
                v-slot="{ componentField }"
                name="assigneePosition"
                label="Jabatan Penerima (Opsional)"
              >
                <FormControl>
                  <Input
                    v-bind="componentField"
                    name="assigneePosition"
                    :disabled="submitting"
                  />
                </FormControl>
              </FloatingField>
            </div>
          </template>

          <FloatingField
            v-slot="{ componentField }"
            name="instruction"
            label="Instruksi Disposisi"
            required
            always-float
          >
            <FormControl>
              <Textarea
                v-bind="componentField"
                name="instruction"
                rows="3"
                :disabled="submitting"
              />
            </FormControl>
          </FloatingField>

          <div class="space-y-1">
            <FloatingLabelField
              label="Tenggat Waktu (Opsional)"
              floating
            >
              <DatePicker
                :model-value="values.dueDate ?? ''"
                allow-future-dates
                :disabled="submitting"
                @update:model-value="
                  (val: string) => setFieldValue('dueDate', val)
                "
              />
            </FloatingLabelField>
            <div
              v-if="values.dueDate"
              class="flex justify-end"
            >
              <Button
                type="button"
                variant="ghost"
                size="xs"
                :disabled="submitting"
                @click="setFieldValue('dueDate', '')"
              >
                Hapus Tenggat
              </Button>
            </div>
          </div>
        </DialogBody>

        <DialogFooter
          standard
          class="justify-between"
        >
          <Button
            type="button"
            variant="outline"
            :disabled="submitting"
            @click="emit('update:open', false)"
          >
            Batal
          </Button>
          <Button
            type="submit"
            :disabled="submitting"
          >
            {{ submitting ? 'Menyimpan...' : 'Simpan' }}
          </Button>
        </DialogFooter>
      </form>
    </DialogContent>
  </Dialog>
</template>
