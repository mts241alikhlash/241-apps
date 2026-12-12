<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { toTypedSchema } from '@mts241alikhlash/ui/form'
import { useForm } from 'vee-validate'
import * as z from 'zod'
import { AlertTriangle, CheckCircle2, Loader2, Send } from '@lucide/vue'
import { DataTable } from '@mts241alikhlash/ui'
import { Alert, AlertDescription } from '@mts241alikhlash/ui/alert'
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
import { FloatingField, FormControl } from '@mts241alikhlash/ui/form'
import { Input } from '@mts241alikhlash/ui/input'
import { rdmApi } from '../api/rdmApi'
import { formatRdmDate } from '../rdm-dates'
import { RDM_PUSH_STEP_LABELS, RDM_RESEND_PREFIX } from '../rdm-push-steps'
import { extractRdmErrorMessage } from '../services/rdmService'
import type { RdmAccount, RdmPushResult } from '../types'
import { rdmDifferenceColumns } from './rdm-push-columns'

const props = defineProps<{
  teachingAssignmentId: string
  title: string
}>()
const open = defineModel<boolean>('open', { required: true })

const account = ref<RdmAccount | null>(null)
const busy = ref(false)
const result = ref<RdmPushResult | null>(null)
const resendMessage = ref('')
const error = ref('')

const { handleSubmit, resetForm } = useForm({
  validationSchema: toTypedSchema(
    z.object({
      username: z.string().trim().min(1, 'Username RDM wajib diisi.'),
      password: z.string().min(1, 'Password RDM wajib diisi.'),
    }),
  ),
  initialValues: { username: '', password: '' },
})

const needsAccount = computed(
  () => account.value !== null && !account.value.verifiedAt,
)

watch(open, async (isOpen) => {
  if (!isOpen) return
  result.value = null
  resendMessage.value = ''
  error.value = ''
  account.value = null
  try {
    account.value = (await rdmApi.getAccount()).data.data
    resetForm({
      values: { username: account.value.username ?? '', password: '' },
    })
  } catch (err) {
    error.value = await extractRdmErrorMessage(err, 'Gagal memuat akun RDM.')
  }
})

const saveAccount = handleSubmit(async (values) => {
  busy.value = true
  error.value = ''
  try {
    account.value = (
      await rdmApi.saveAccount({
        username: values.username.trim(),
        password: values.password,
      })
    ).data.data
  } catch (err) {
    error.value = await extractRdmErrorMessage(err, 'Gagal menyimpan akun RDM.')
  } finally {
    busy.value = false
  }
})

async function push(confirmResend: boolean) {
  busy.value = true
  error.value = ''
  resendMessage.value = ''
  try {
    result.value = (
      await rdmApi.push(props.teachingAssignmentId, confirmResend)
    ).data.data
  } catch (err) {
    const message = await extractRdmErrorMessage(
      err,
      'Gagal mengirim nilai ke RDM.',
    )
    if (message.startsWith(RDM_RESEND_PREFIX)) resendMessage.value = message
    else error.value = message
  } finally {
    busy.value = false
  }
}

const stepLabel = (step: string | null) =>
  step ? (RDM_PUSH_STEP_LABELS[step] ?? step) : ''
</script>

<template>
  <Dialog
    :open="open"
    @update:open="(value) => !busy && (open = value)"
  >
    <DialogContent
      size="md"
      @open-auto-focus.prevent
    >
      <DialogHeader standard>
        <DialogTitle>Kirim ke RDM · {{ title }}</DialogTitle>
        <DialogDescription>
          Kirim nilai yang sudah dikirim ke wali kelas ke RDM.
        </DialogDescription>
      </DialogHeader>

      <DialogBody class="space-y-3">
        <form
          v-if="needsAccount"
          id="rdm-account-form"
          class="space-y-4"
          @submit.prevent="saveAccount"
        >
          <p class="text-muted-foreground">
            {{
              account?.username
                ? 'Akun RDM belum terverifikasi. Simpan ulang untuk mengecek login.'
                : 'Simpan akun RDM Anda sekali untuk mengirim nilai.'
            }}
          </p>
          <FloatingField
            v-slot="{ value, handleChange }"
            name="username"
            label="Username RDM"
            required
          >
            <div class="content-start">
              <FormControl>
                <Input
                  :model-value="value"
                  autocomplete="off"
                  @update:model-value="handleChange"
                />
              </FormControl>
            </div>
          </FloatingField>
          <FloatingField
            v-slot="{ value, handleChange }"
            name="password"
            label="Password RDM"
            required
          >
            <div class="content-start">
              <FormControl>
                <Input
                  :model-value="value"
                  type="password"
                  autocomplete="new-password"
                  @update:model-value="handleChange"
                />
              </FormControl>
            </div>
          </FloatingField>
        </form>

        <template v-else-if="account">
          <p
            v-if="account.verifiedAt"
            class="text-muted-foreground"
          >
            Akun RDM {{ account.username }} · terverifikasi
            {{ formatRdmDate(account.verifiedAt) }}
          </p>
          <p v-if="!result && !resendMessage">
            Kirim nilai yang sudah dikirim ke wali kelas ke RDM?
          </p>

          <Alert
            v-if="resendMessage"
            class="border-warning/30 bg-warning/10 text-warning"
          >
            <AlertTriangle class="size-4" />
            <AlertDescription class="text-warning">
              {{ resendMessage }}
            </AlertDescription>
          </Alert>

          <template v-if="result">
            <Alert
              v-if="result.status === 'SUCCESS'"
              class="border-success/30 bg-success/10 text-success"
            >
              <CheckCircle2 class="size-4" />
              <AlertDescription class="text-success">
                Terkirim ke RDM: {{ result.written }} nilai
              </AlertDescription>
            </Alert>
            <Alert
              v-else
              variant="destructive"
            >
              <AlertTriangle class="size-4" />
              <AlertDescription>
                {{ stepLabel(result.step) }}: {{ result.message }}
              </AlertDescription>
            </Alert>
            <Alert
              v-if="result.unsentChanges"
              class="border-warning/30 bg-warning/10 text-warning"
            >
              <AlertTriangle class="size-4" />
              <AlertDescription class="text-warning">
                Ada perubahan nilai yang belum dikirim ke wali kelas; RDM berisi
                nilai yang terakhir dikirim.
              </AlertDescription>
            </Alert>
            <DataTable
              v-if="result.differences.length > 0"
              :columns="rdmDifferenceColumns"
              :data="result.differences"
              hide-pagination
            />
          </template>
        </template>

        <Alert
          v-if="error"
          variant="destructive"
        >
          <AlertTriangle class="size-4" />
          <AlertDescription>{{ error }}</AlertDescription>
        </Alert>
      </DialogBody>

      <DialogFooter
        v-if="result || !account"
        standard
      >
        <Button
          variant="outline"
          @click="open = false"
        >
          Tutup
        </Button>
      </DialogFooter>
      <DialogFooter
        v-else
        standard
        class="justify-between"
      >
        <Button
          variant="outline"
          :disabled="busy"
          @click="open = false"
        >
          Batal
        </Button>
        <Button
          v-if="needsAccount"
          type="submit"
          form="rdm-account-form"
          :disabled="busy"
        >
          <Loader2
            v-if="busy"
            class="animate-spin"
          />
          Simpan & cek
        </Button>
        <Button
          v-else-if="resendMessage"
          :disabled="busy"
          @click="push(true)"
        >
          <Loader2
            v-if="busy"
            class="animate-spin"
          />
          <Send v-else />
          Kirim ulang
        </Button>
        <Button
          v-else
          :disabled="busy"
          @click="push(false)"
        >
          <Loader2
            v-if="busy"
            class="animate-spin"
          />
          <Send v-else />
          Kirim
        </Button>
      </DialogFooter>
    </DialogContent>
  </Dialog>
</template>
