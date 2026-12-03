<script setup lang="ts">
import { DataTable, DatePicker } from '@mts241alikhlash/ui'
import { Button } from '@mts241alikhlash/ui/button'
import {
  Card,
  CardHeader,
  CardTitle,
  CardContent,
} from '@mts241alikhlash/ui/card'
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@mts241alikhlash/ui/select'
import { Textarea } from '@mts241alikhlash/ui/textarea'
import { Plus } from '@lucide/vue'
import { computed, onMounted, ref, watch } from 'vue'
import { useForm } from 'vee-validate'
import * as z from 'zod'
import { createMyLeaveColumns } from '../components/myLeaveColumns'
import {
  balances,
  leaveService,
  loading,
  myRequests,
  types,
} from '../services/leaveService'

const open = ref(false)

const { handleSubmit, resetForm, values, isSubmitting } = useForm({
  validationSchema: toTypedSchema(
    z
      .object({
        leaveTypeId: z.string().min(1, 'Pilih jenis izin / cuti.'),
        startDate: z.string().min(1, 'Tanggal mulai wajib diisi.'),
        endDate: z.string().min(1, 'Tanggal selesai wajib diisi.'),
        reason: z
          .string()
          .trim()
          .min(3, 'Alasan minimal 3 karakter.')
          .max(1000, 'Alasan maksimal 1000 karakter.'),
      })
      .refine((form) => form.endDate >= form.startDate, {
        message: 'Tanggal selesai tidak boleh sebelum tanggal mulai.',
        path: ['endDate'],
      }),
  ),
  initialValues: { leaveTypeId: '', startDate: '', endDate: '', reason: '' },
})

watch(open, (isOpen) => {
  if (!isOpen) resetForm()
})

const tableColumns = createMyLeaveColumns((id: string) => {
  void leaveService.withdraw(id)
})

const employeeTypes = computed(() =>
  types.value.filter((t) => t.appliesTo === 'EMPLOYEE'),
)

const selectedType = computed(() =>
  types.value.find((t) => t.id === values.leaveTypeId),
)

const submit = handleSubmit(async (form) => {
  const submitted = await leaveService.submit(form)
  if (submitted) open.value = false
})

onMounted(() => {
  void leaveService.fetchTypes()
  void leaveService.fetchMine()
})
</script>

<template>
  <div class="px-4 pb-4 pt-1 sm:px-6 sm:pb-6 sm:pt-2">
    <Card
      gap="none"
      class="overflow-visible rounded-none border-0 bg-transparent shadow-none ring-0"
    >
      <CardHeader plain>
        <CardTitle size="lg"> Izin & Cuti Saya </CardTitle>
        <Button @click="open = true">
          <Plus class="h-4 w-4" />
          Ajukan
        </Button>
      </CardHeader>

      <CardContent class="space-y-6 p-0 sm:px-0">
        <div
          v-if="balances.length > 0"
          class="grid gap-4 sm:grid-cols-3"
        >
          <div
            v-for="balance in balances"
            :key="balance.leaveTypeId"
            class="flex flex-col justify-between rounded-xl border bg-card p-4 shadow-sm space-y-3"
          >
            <div class="flex items-center justify-between gap-2">
              <span class="text-foreground font-semibold text-sm">
                {{ balance.name }}
              </span>
              <span
                class="rounded-md bg-muted px-2.5 py-0.5 text-xs font-medium text-muted-foreground shrink-0"
              >
                Tahun {{ balance.year }}
              </span>
            </div>

            <div>
              <p class="text-2xl font-semibold tracking-tight text-foreground">
                {{ balance.remaining }}
                <span class="text-xs font-normal text-muted-foreground">
                  sisa hari
                </span>
              </p>
            </div>

            <div
              class="flex items-center justify-between border-t pt-2.5 text-xs text-muted-foreground"
            >
              <span>
                Total Kuota:
                <strong class="font-semibold text-foreground">
                  {{ balance.quota }} hari
                </strong>
              </span>
              <span>
                Terpakai:
                <strong class="font-semibold text-foreground">
                  {{ balance.used }} hari
                </strong>
              </span>
            </div>
          </div>
        </div>

        <DataTable
          :columns="tableColumns"
          :data="myRequests"
          :is-loading="loading"
          item-label="pengajuan izin/cuti"
        />

        <Dialog v-model:open="open">
          <DialogContent
            class="sm:max-w-lg flex flex-col gap-0 p-0 overflow-hidden"
          >
            <DialogHeader standard>
              <DialogTitle>Ajukan Izin / Cuti</DialogTitle>
              <DialogDescription />
            </DialogHeader>

            <DialogBody>
              <form
                id="leave-request-form"
                class="space-y-4"
                @submit.prevent="submit"
              >
                <FloatingField
                  v-slot="{ value, handleChange }"
                  name="leaveTypeId"
                  label="Jenis"
                  required
                >
                  <div>
                    <Select
                      :model-value="value"
                      @update:model-value="handleChange"
                    >
                      <FormControl>
                        <SelectTrigger class="w-full">
                          <SelectValue placeholder="Pilih jenis izin / cuti…" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        <SelectItem
                          v-for="type in employeeTypes"
                          :key="type.id"
                          :value="type.id"
                        >
                          {{ type.name }}
                        </SelectItem>
                      </SelectContent>
                    </Select>
                    <p
                      v-if="selectedType?.requiresDocument"
                      class="pt-1 text-xs font-medium text-warning"
                    >
                      Jenis ini memerlukan surat pendukung.
                    </p>
                  </div>
                </FloatingField>

                <div class="grid grid-cols-2 gap-4">
                  <FloatingField
                    v-slot="{ value, handleChange }"
                    name="startDate"
                    label="Mulai"
                    required
                  >
                    <div class="content-start">
                      <FormControl>
                        <DatePicker
                          :model-value="value ?? ''"
                          allow-future-dates
                          @update:model-value="handleChange"
                        />
                      </FormControl>
                    </div>
                  </FloatingField>
                  <FloatingField
                    v-slot="{ value, handleChange }"
                    name="endDate"
                    label="Sampai"
                    required
                  >
                    <div class="content-start">
                      <FormControl>
                        <DatePicker
                          :model-value="value ?? ''"
                          allow-future-dates
                          @update:model-value="handleChange"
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
                        rows="3"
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
                form="leave-request-form"
                :disabled="isSubmitting"
              >
                Kirim
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </CardContent>
    </Card>
  </div>
</template>
