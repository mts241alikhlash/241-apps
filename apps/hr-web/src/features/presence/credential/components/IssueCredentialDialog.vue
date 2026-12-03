<script setup lang="ts">
import { lookupService } from '@/features/lookup'
import { AppCombobox } from '@mts241alikhlash/ui'
import type { ComboboxOption } from '@mts241alikhlash/ui'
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
import { Label } from '@mts241alikhlash/ui/label'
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
import { AlertTriangle, Check, Copy } from '@lucide/vue'
import { computed, ref, watch } from 'vue'
import { toast } from 'vue-sonner'
import { useForm } from 'vee-validate'
import * as z from 'zod'
import { credentialService } from '../services/credentialService'
import { useCredentialStore } from '../stores/credentialStore'
import type { PersonOption, PresenceSubjectType } from '../types'
import { notifyError } from '@mts241alikhlash/web-shared/utils/notify-error'

const open = defineModel<boolean>('open', { required: true })

const store = useCredentialStore()
const { handleSubmit, resetForm, setFieldValue, values } = useForm({
  validationSchema: toTypedSchema(
    z.object({
      subjectType: z.enum(['STUDENT', 'EMPLOYEE']),
      userId: z.string().min(1, 'Pilih pemegang kartu.'),
    }),
  ),
  initialValues: { subjectType: 'STUDENT' as PresenceSubjectType, userId: '' },
})
const subjectType = computed(() => values.subjectType ?? 'STUDENT')
const copied = ref(false)
const personOptions = ref<PersonOption[]>([])
const loadingPersons = ref(false)

const comboboxOptions = computed<ComboboxOption[]>(() =>
  personOptions.value.map((person) => ({
    value: person.userId,
    label: person.name,
  })),
)

async function loadPersons() {
  loadingPersons.value = true
  personOptions.value = []
  try {
    personOptions.value =
      subjectType.value === 'STUDENT'
        ? await lookupService.listStudents()
        : await lookupService.listEmployees()
  } catch (error: unknown) {
    notifyError(error, 'Gagal memuat data pengguna.')
  } finally {
    loadingPersons.value = false
  }
}

watch(subjectType, () => {
  setFieldValue('userId', '')
  if (open.value) {
    void loadPersons()
  }
})

watch(open, (isOpen) => {
  if (isOpen) {
    void loadPersons()
  } else {
    resetForm()
    copied.value = false
    store.clearIssued()
  }
})

const submit = handleSubmit(async (form) => {
  await credentialService.issue({
    userId: form.userId,
    subjectType: form.subjectType,
  })
})

async function copyCode() {
  if (!store.lastIssued) return
  await navigator.clipboard.writeText(store.lastIssued.code)
  copied.value = true
  toast.success('Kode disalin.')
}
</script>

<template>
  <Dialog v-model:open="open">
    <DialogContent class="sm:max-w-md flex flex-col gap-0 p-0 overflow-hidden">
      <DialogHeader standard>
        <DialogTitle>Terbitkan Kartu Presensi</DialogTitle>
        <DialogDescription />
      </DialogHeader>

      <DialogBody class="space-y-4">
        <div
          v-if="store.lastIssued"
          class="space-y-3"
        >
          <div
            class="flex items-start gap-2 rounded-lg border border-warning/30 bg-warning/10 p-3 text-xs text-warning"
          >
            <AlertTriangle class="mt-0.5 h-4 w-4 shrink-0" />
            <p>
              Kode ini hanya ditampilkan sekali. Salin atau langsung cetak
              kartunya, setelah dialog ditutup, kode tidak bisa dilihat lagi.
            </p>
          </div>

          <div class="space-y-1.5">
            <Label>Kode Kartu Presensi</Label>
            <div class="flex gap-2">
              <Input
                :model-value="store.lastIssued.code"
                readonly
              />
              <Button
                type="button"
                variant="outline"
                @click="copyCode"
              >
                <Check
                  v-if="copied"
                  class="h-4 w-4"
                />
                <Copy
                  v-else
                  class="h-4 w-4"
                />
              </Button>
            </div>
          </div>
        </div>

        <form
          v-else
          id="issue-credential-form"
          class="space-y-4"
          @submit.prevent="submit"
        >
          <FloatingField
            v-slot="{ value, handleChange }"
            name="subjectType"
            label="Jenis Pemegang Kartu"
            required
          >
            <div>
              <Select
                :model-value="value"
                @update:model-value="handleChange"
              >
                <FormControl>
                  <SelectTrigger class="w-full">
                    <SelectValue placeholder="Pilih jenis" />
                  </SelectTrigger>
                </FormControl>
                <SelectContent>
                  <SelectItem value="STUDENT">Siswa</SelectItem>
                  <SelectItem value="EMPLOYEE">Pegawai</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </FloatingField>

          <FloatingField
            v-slot="{ value, handleChange }"
            name="userId"
            label="Pemegang Kartu"
            required
            always-float
          >
            <div class="content-start">
              <FormControl>
                <AppCombobox
                  :model-value="value"
                  :options="comboboxOptions"
                  :placeholder="
                    loadingPersons
                      ? 'Memuat data...'
                      : subjectType === 'STUDENT'
                        ? 'Pilih siswa'
                        : 'Pilih pegawai'
                  "
                  :search-placeholder="
                    subjectType === 'STUDENT'
                      ? 'Cari nama siswa...'
                      : 'Cari nama pegawai...'
                  "
                  empty-text="Data tidak ditemukan."
                  :disabled="loadingPersons"
                  @update:model-value="handleChange"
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
          {{ store.lastIssued ? 'Selesai' : 'Batal' }}
        </Button>
        <Button
          v-if="!store.lastIssued"
          type="submit"
          form="issue-credential-form"
          :disabled="store.isSaving || loadingPersons"
        >
          Terbitkan
        </Button>
      </DialogFooter>
    </DialogContent>
  </Dialog>
</template>
