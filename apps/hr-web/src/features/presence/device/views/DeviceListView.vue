<script setup lang="ts">
import { DataTable } from '@mts241alikhlash/ui'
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
import { Input } from '@mts241alikhlash/ui/input'
import {
  FloatingField,
  FormControl,
  toTypedSchema,
} from '@mts241alikhlash/ui/form'
import { AlertTriangle, Check, Copy, Plus } from '@lucide/vue'
import { computed, onMounted, ref, watch } from 'vue'
import { toast } from 'vue-sonner'
import { useForm } from 'vee-validate'
import * as z from 'zod'
import { createDeviceColumns } from '../components/deviceColumns'
import {
  deviceService,
  devices,
  lastIssued,
  loading,
} from '../services/deviceService'
import type { GateDevice } from '../types'

const showForm = ref(false)
const copied = ref(false)

const { handleSubmit, resetForm, isSubmitting } = useForm({
  validationSchema: toTypedSchema(
    z.object({
      name: z
        .string()
        .trim()
        .min(2, 'Nama gerbang minimal 2 karakter.')
        .max(100, 'Nama gerbang maksimal 100 karakter.'),
      location: z
        .string()
        .trim()
        .max(150, 'Lokasi maksimal 150 karakter.')
        .optional(),
    }),
  ),
  initialValues: { name: '', location: '' },
})

watch(showForm, (open) => {
  if (!open) resetForm()
})

const submit = handleSubmit(async (values) => {
  const registered = await deviceService.register({
    name: values.name,
    location: values.location || undefined,
  })
  if (registered) showForm.value = false
})

async function copyToken() {
  if (!lastIssued.value) return
  await navigator.clipboard.writeText(lastIssued.value.token)
  copied.value = true
  toast.success('Token disalin ke clipboard.')
}

function clearIssuedToken() {
  deviceService.clearIssued()
  copied.value = false
}

async function handleRotateToken(device: GateDevice) {
  const confirmed = window.confirm(
    `Terbitkan token baru untuk gerbang "${device.name}"?`,
  )
  if (confirmed) {
    await deviceService.rotate(device.id)
  }
}

const tableColumns = computed(() =>
  createDeviceColumns((device) => void handleRotateToken(device)),
)

onMounted(() => void deviceService.fetch())
</script>

<template>
  <div class="px-4 pb-4 pt-1 sm:px-6 sm:pb-6 sm:pt-2">
    <Card
      gap="none"
      class="overflow-visible rounded-none border-0 bg-transparent shadow-none ring-0"
    >
      <CardHeader plain>
        <CardTitle size="lg"> Perangkat Gerbang </CardTitle>
        <Button @click="showForm = true">
          <Plus class="h-4 w-4" />
          Daftarkan Gerbang
        </Button>
      </CardHeader>

      <CardContent class="space-y-6 p-0 sm:px-0">
        <div
          v-if="lastIssued"
          class="space-y-3 rounded-lg border border-warning/30 bg-warning/10 p-4 text-warning"
        >
          <div class="flex items-start gap-2 text-xs md:text-sm font-medium">
            <AlertTriangle class="mt-0.5 h-4 w-4 shrink-0" />
            <p>
              Token untuk
              <strong class="font-semibold">{{
                lastIssued.device.name
              }}</strong>
              hanya ditampilkan sekali. Masukkan ke kiosk sekarang. Jika hilang,
              terbitkan token baru.
            </p>
          </div>
          <div class="flex gap-2">
            <Input
              :model-value="lastIssued.token"
              readonly
            />
            <Button
              variant="outline"
              type="button"
              @click="copyToken"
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
            <Button
              variant="outline"
              @click="clearIssuedToken"
            >
              Selesai
            </Button>
          </div>
        </div>

        <DataTable
          :columns="tableColumns"
          :data="devices"
          :is-loading="loading"
          item-label="perangkat gerbang"
        />
      </CardContent>
    </Card>
  </div>

  <Dialog v-model:open="showForm">
    <DialogContent class="sm:max-w-md flex flex-col gap-0 p-0 overflow-hidden">
      <DialogHeader standard>
        <DialogTitle>Daftarkan Perangkat Gerbang</DialogTitle>
        <DialogDescription />
      </DialogHeader>

      <DialogBody>
        <form
          id="device-form"
          class="space-y-4"
          @submit.prevent="submit"
        >
          <FloatingField
            v-slot="{ componentField }"
            name="name"
            label="Nama Gerbang"
            required
          >
            <FormControl>
              <Input v-bind="componentField" />
            </FormControl>
          </FloatingField>

          <FloatingField
            v-slot="{ componentField }"
            name="location"
            label="Lokasi"
          >
            <FormControl>
              <Input v-bind="componentField" />
            </FormControl>
          </FloatingField>
        </form>
      </DialogBody>

      <DialogFooter standard>
        <Button
          variant="outline"
          @click="showForm = false"
        >
          Batal
        </Button>
        <Button
          type="submit"
          form="device-form"
          :disabled="isSubmitting"
        >
          Simpan
        </Button>
      </DialogFooter>
    </DialogContent>
  </Dialog>
</template>
